/**
 * Server-side Gemini text-to-speech.
 *
 * The browser never sees the API key: it calls POST /api/tts with plain text and
 * gets WAV audio back. Mounted by the Vite dev/preview server (vite.config.ts)
 * and by the production server (server/index.ts).
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { GoogleGenAI } from '@google/genai';

export type TtsLang = 'en' | 'sa' | 'te';
export type TtsGender = 'female' | 'male';

export interface TtsRequest {
  text: string;
  lang: TtsLang;
  gender?: TtsGender;
  slow?: boolean;
  /** Voice id from /api/tts/voices; empty = automatic Indian voice */
  voice?: string | null;
}

// Read lazily: env files may be loaded after this module is imported
const model = () => process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-lite-tts';
const MAX_TEXT_CHARS = 1500;
// Safety valve against runaway costs (per server process)
const maxRequestsPerMinute = () => Number(process.env.GEMINI_TTS_MAX_RPM || 30);

/** Prebuilt voices used when the Indian voice catalogue is unavailable. */
const FALLBACK_VOICE: Record<TtsGender, string> = { female: 'Vindemiatrix', male: 'Orus' };

/** Language code sent with the request. Sanskrit is not an officially listed
 * language, so we let the model detect it and rely on the style instruction. */
const SPEECH_LANGUAGE: Record<TtsLang, string | undefined> = { en: 'en-IN', te: 'te-IN', sa: undefined };
/** Which catalogue voices suit each language (Sanskrit → Hindi voices). */
const CATALOGUE_LANGUAGE: Record<TtsLang, string> = { en: 'en-IN', te: 'te-IN', sa: 'hi-IN' };

function styleFor(req: TtsRequest): string {
  const pace = req.slow ? ' Speak slowly.' : '';
  const depth = req.gender === 'male' ? ' Deep, resonant and steady.' : ' Soft, warm and gentle.';
  if (req.lang === 'sa') {
    return (
      'Recite this Sanskrit verse as a traditional devotional chant with correct classical Sanskrit pronunciation: ' +
      'pronounce every syllable fully, keep the inherent final vowel sounds, sound visarga and anusvara clearly, ' +
      'and do not use Hindi pronunciation. Slow, reverent and meditative, with a short pause at each single danda and a longer pause at each double danda.' +
      depth + pace
    );
  }
  if (req.lang === 'te') {
    return (
      'Recite this Sanskrit verse written in Telugu script as a traditional devotional chant, the way it is chanted in Telugu homes and temples, ' +
      'with clear and correct pronunciation of every syllable. Slow, reverent and meditative, pausing at each danda.' +
      depth + pace
    );
  }
  return 'Calm, soothing and affirming, like a gentle meditation guide, unhurried and warm.' + depth + pace;
}

let client: GoogleGenAI | null = null;
function getClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  if (!client) client = new GoogleGenAI({ apiKey: key });
  return client;
}

export function ttsStatus() {
  return { enabled: getClient() !== null, model: model() };
}

// ---------------------------------------------------------------------------
// Indian voice catalogue (cached for the lifetime of the server)
// ---------------------------------------------------------------------------

export interface CloudVoice {
  id: string;
  name: string;
  gender?: string;
  description?: string;
  languageCode?: string;
}

const voiceCache = new Map<string, Promise<CloudVoice[]>>();

export function listVoices(lang: TtsLang): Promise<CloudVoice[]> {
  const ai = getClient();
  if (!ai) return Promise.resolve([]);
  const code = CATALOGUE_LANGUAGE[lang];
  if (!voiceCache.has(code)) {
    const p = (async () => {
      try {
        const res = await ai.voices.list({ language_code: [code], page_size: 50 } as never);
        return (res.voices || [])
          .filter(v => v.id)
          .map(v => ({
            id: v.id!,
            name: v.display_name || v.id!,
            gender: v.gender,
            description: v.description,
            languageCode: v.language_code,
          }));
      } catch (err) {
        console.warn(`[tts] voice catalogue unavailable for ${code}:`, (err as Error).message);
        voiceCache.delete(code); // retry next time
        return [];
      }
    })();
    voiceCache.set(code, p);
  }
  return voiceCache.get(code)!;
}

async function pickVoice(req: TtsRequest): Promise<string> {
  if (req.voice) return req.voice;
  const gender = req.gender || 'female';
  const voices = await listVoices(req.lang);
  const match = voices.find(v => v.gender?.toLowerCase() === gender) || voices[0];
  return match?.id || FALLBACK_VOICE[gender];
}

// ---------------------------------------------------------------------------
// Synthesis
// ---------------------------------------------------------------------------

export class TtsError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

const recentRequests: number[] = [];

export async function synthesize(req: TtsRequest): Promise<Buffer> {
  const ai = getClient();
  if (!ai) throw new TtsError('Gemini API key is not configured on the server', 503);
  const text = (req.text || '').trim();
  if (!text) throw new TtsError('Empty text', 400);
  if (text.length > MAX_TEXT_CHARS) throw new TtsError('Text too long', 413);
  if (!['en', 'sa', 'te'].includes(req.lang)) throw new TtsError('Unsupported language', 400);

  const now = Date.now();
  while (recentRequests.length && now - recentRequests[0] > 60_000) recentRequests.shift();
  if (recentRequests.length >= maxRequestsPerMinute()) throw new TtsError('Too many voice requests, please wait a moment', 429);
  recentRequests.push(now);

  const voice = await pickVoice(req);
  const language = SPEECH_LANGUAGE[req.lang];

  try {
    const interaction = await ai.interactions.create({
      model: model(),
      input: [
        {
          type: 'user_input',
          content: [{ type: 'text', text, annotations: [{ type: 'speech_metadata', style: styleFor(req) }] }],
        },
      ],
      response_format: { type: 'audio', mime_type: 'audio/wav' },
      generation_config: { speech_config: [{ voice, ...(language ? { language } : {}) }] },
    } as never);
    const data = (interaction as { output_audio?: { data?: string } }).output_audio?.data;
    if (!data) throw new TtsError('Gemini returned no audio', 502);
    return Buffer.from(data, 'base64');
  } catch (err) {
    if (err instanceof TtsError) throw err;
    const status = (err as { status?: number }).status;
    const message = (err as Error).message || 'Gemini TTS failed';
    // Quota / rate limit from Google → tell the client so it can fall back
    if (status === 429 || /quota|rate limit|resource.?exhausted/i.test(message)) throw new TtsError(message, 429);
    throw new TtsError(message, status && status >= 400 && status < 600 ? status : 502);
  }
}

// ---------------------------------------------------------------------------
// Connect-style middleware (works with Vite's dev server and Express)
// ---------------------------------------------------------------------------

function readJson(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 20_000) reject(new TtsError('Request too large', 413));
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new TtsError('Invalid JSON', 400));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}

export function ttsMiddleware() {
  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = new URL(req.url || '/', 'http://localhost');
    if (!url.pathname.startsWith('/api/tts')) return next();
    try {
      if (url.pathname === '/api/tts/status' && req.method === 'GET') {
        return sendJson(res, 200, ttsStatus());
      }
      if (url.pathname === '/api/tts/voices' && req.method === 'GET') {
        const lang = (url.searchParams.get('lang') || 'en') as TtsLang;
        return sendJson(res, 200, { voices: await listVoices(lang) });
      }
      if (url.pathname === '/api/tts' && req.method === 'POST') {
        const body = (await readJson(req)) as TtsRequest;
        const wav = await synthesize(body);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'audio/wav');
        res.setHeader('Cache-Control', 'no-store');
        return res.end(wav);
      }
      return sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      const status = err instanceof TtsError ? err.status : 500;
      if (status >= 500) console.error('[tts]', (err as Error).message);
      return sendJson(res, status, { error: (err as Error).message });
    }
  };
}
