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
  /** 'hindi': Devanagari text in Hindi/Awadhi (e.g. Hanuman Chalisa), not Sanskrit */
  form?: 'hindi';
}

// Read lazily: env files may be loaded after this module is imported
const model = () => process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-lite-tts';
const MAX_TEXT_CHARS = 1500;
const MAX_BODY_BYTES = 8_000;
// Safety valves against runaway costs (per server process)
/** A limit from the environment; anything that isn't a whole number above 0 falls back to the default. */
export function envLimit(name: string, fallback: number): number {
  const n = Number(String(process.env[name] ?? '').trim().replace(/^"|"$/g, ''));
  if (Number.isInteger(n) && n > 0) return n;
  if (process.env[name]?.trim() && !warned.has(name)) {
    warned.add(name);
    console.warn(`[tts] ${name}="${process.env[name]}" is not a positive whole number; using ${fallback}`);
  }
  return fallback;
}
const warned = new Set<string>();
const maxRequestsPerMinute = () => envLimit('GEMINI_TTS_MAX_RPM', 30);
const maxRequestsPerDay = () => envLimit('GEMINI_TTS_MAX_PER_DAY', 2000);
/** One visitor cannot use up everyone's share */
const maxRequestsPerClientPerMinute = () => envLimit('GEMINI_TTS_MAX_RPM_PER_CLIENT', 12);

const LANGS: readonly TtsLang[] = ['en', 'sa', 'te'];
const VOICE_ID = /^[A-Za-z0-9_.-]{1,64}$/;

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
  if (req.form === 'hindi') {
    return (
      'Recite this devotional verse in Hindi (Awadhi), as it is sung in temples and homes across India, ' +
      'with natural Hindi pronunciation: do not add the Sanskrit final vowel to words like "hanumān" or "rām". ' +
      'Reverent and melodious, with a short pause at each single danda and a longer pause at each double danda.' +
      depth + pace
    );
  }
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
  const enabled = getClient() !== null;
  if (enabled) (['en', 'sa', 'te'] as TtsLang[]).forEach(lang => void listVoices(lang));
  return { enabled, model: model() };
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
/** After a failed catalogue request, wait this long before asking Google again */
const VOICE_RETRY_MS = 5 * 60_000;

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
        // Retry later, not on every status request (each one would call Google again)
        setTimeout(() => voiceCache.delete(code), VOICE_RETRY_MS).unref?.();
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
const perClient = new Map<string, number[]>();
let day = { start: Date.now(), count: 0 };

/** Accept only the exact shape the app sends; anything else is rejected, not passed on to Google. */
function validate(input: unknown): TtsRequest {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TtsError('Invalid request', 400);
  const r = input as Record<string, unknown>;
  if (typeof r.text !== 'string') throw new TtsError('Invalid request', 400);
  const text = r.text.trim();
  if (!text) throw new TtsError('Empty text', 400);
  if (text.length > MAX_TEXT_CHARS) throw new TtsError('Text too long', 413);
  if (!LANGS.includes(r.lang as TtsLang)) throw new TtsError('Unsupported language', 400);
  if (r.gender !== undefined && r.gender !== 'female' && r.gender !== 'male') throw new TtsError('Invalid request', 400);
  if (r.slow !== undefined && typeof r.slow !== 'boolean') throw new TtsError('Invalid request', 400);
  if (r.voice !== undefined && r.voice !== null && (typeof r.voice !== 'string' || !VOICE_ID.test(r.voice))) {
    throw new TtsError('Invalid voice', 400);
  }
  if (r.form !== undefined && r.form !== 'hindi') throw new TtsError('Invalid request', 400);
  if (r.form === 'hindi' && r.lang !== 'sa') throw new TtsError('Invalid request', 400);
  return {
    text,
    lang: r.lang as TtsLang,
    gender: r.gender as TtsGender | undefined,
    slow: r.slow as boolean | undefined,
    voice: (r.voice as string | null | undefined) || null,
    form: r.form === 'hindi' ? 'hindi' : undefined,
  };
}

/** Per-visitor, per-minute and per-day caps; throws 429 when any is exceeded. */
function takeQuota(client: string) {
  const now = Date.now();
  if (now - day.start > 86_400_000) day = { start: now, count: 0 };
  if (day.count >= maxRequestsPerDay()) throw new TtsError('Daily voice limit reached', 429);

  while (recentRequests.length && now - recentRequests[0] > 60_000) recentRequests.shift();
  if (recentRequests.length >= maxRequestsPerMinute()) throw new TtsError('Too many voice requests, please wait a moment', 429);

  const mine = (perClient.get(client) || []).filter(t => now - t < 60_000);
  if (mine.length >= maxRequestsPerClientPerMinute()) throw new TtsError('Too many voice requests, please wait a moment', 429);

  mine.push(now);
  perClient.set(client, mine);
  recentRequests.push(now);
  day.count++;
  // Forget idle visitors so the map cannot grow without bound
  if (perClient.size > 5000) {
    for (const [key, times] of perClient) if (!times.some(t => now - t < 60_000)) perClient.delete(key);
  }
}

/** Validates the request, applies the caps and builds the Gemini request body. */
async function prepare(input: unknown, client: string, mime: 'audio/wav' | 'audio/l16') {
  const req = validate(input);
  const ai = getClient();
  if (!ai) throw new TtsError('Gemini API key is not configured on the server', 503);
  const text = req.text;
  takeQuota(client);

  const voice = await pickVoice(req);
  const language = req.form === 'hindi' ? 'hi-IN' : SPEECH_LANGUAGE[req.lang];
  const body = {
    model: model(),
    input: [
      {
        type: 'user_input',
        content: [{ type: 'text', text, annotations: [{ type: 'speech_metadata', style: styleFor(req) }] }],
      },
    ],
    response_format: { type: 'audio', mime_type: mime, ...(mime === 'audio/l16' ? { sample_rate: SAMPLE_RATE } : {}) },
    generation_config: { speech_config: [{ voice, ...(language ? { language } : {}) }] },
  };
  return { ai, body, voice, text, lang: req.lang };
}

/** Upstream details stay in the server log; the browser only gets a short, generic reason. */
function toTtsError(err: unknown): TtsError {
  if (err instanceof TtsError) return err;
  const status = (err as { status?: number }).status;
  const message = (err as Error).message || 'Gemini TTS failed';
  console.error('[tts] upstream error:', status ?? '', message);
  // Quota / rate limit from Google → tell the client so it can fall back
  if (status === 429 || /quota|rate limit|resource.?exhausted/i.test(message)) return new TtsError('Voice limit reached', 429);
  return new TtsError('Voice service unavailable', 502);
}

export const SAMPLE_RATE = 24000;

/** Whole clip at once (WAV). Used for short previews and as a fallback. */
export async function synthesize(input: unknown, client: string): Promise<Buffer> {
  const { ai, body, voice, text, lang } = await prepare(input, client, 'audio/wav');
  const t0 = Date.now();
  try {
    const interaction = await ai.interactions.create(body as never);
    const data = (interaction as { output_audio?: { data?: string } }).output_audio?.data;
    if (!data) throw new TtsError('Gemini returned no audio', 502);
    console.log(`[tts] ${lang} ${text.length} chars voice=${voice} total=${Date.now() - t0}ms`);
    return Buffer.from(data, 'base64');
  } catch (err) {
    throw toTtsError(err);
  }
}

/**
 * Streams raw 16-bit PCM (24 kHz mono) as Gemini generates it, so playback can
 * start within a second or two instead of waiting for the whole verse.
 */
export async function* synthesizeStream(input: unknown, client: string): AsyncGenerator<Buffer> {
  const { ai, body, voice, text, lang } = await prepare(input, client, 'audio/l16');
  const t0 = Date.now();
  let first = 0;
  let bytes = 0;
  try {
    const stream = (await ai.interactions.create({ ...body, stream: true } as never)) as unknown as AsyncIterable<{
      event_type?: string;
      delta?: { type?: string; data?: string };
      error?: { message?: string; code?: number };
    }>;
    for await (const ev of stream) {
      if (ev.event_type === 'error') throw new TtsError(ev.error?.message || 'Gemini stream error', ev.error?.code === 429 ? 429 : 502);
      if (ev.event_type === 'step.delta' && ev.delta?.type === 'audio' && ev.delta.data) {
        const chunk = Buffer.from(ev.delta.data, 'base64');
        if (!first) first = Date.now() - t0;
        bytes += chunk.length;
        yield chunk;
      }
    }
  } catch (err) {
    throw toTtsError(err);
  }
  if (!bytes) throw new TtsError('Gemini returned no audio', 502);
  const seconds = (bytes / 2 / SAMPLE_RATE).toFixed(1);
  console.log(`[tts] ${lang} ${text.length} chars voice=${voice} first-audio=${first}ms total=${Date.now() - t0}ms audio=${seconds}s`);
}

// ---------------------------------------------------------------------------
// Connect-style middleware (works with Vite's dev server and Express)
// ---------------------------------------------------------------------------

function readJson(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) {
      reject(new TtsError('Expected JSON', 415));
      return;
    }
    if (Number(req.headers['content-length'] || 0) > MAX_BODY_BYTES) {
      reject(new TtsError('Request too large', 413));
      return;
    }
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new TtsError('Request too large', 413));
        req.destroy(); // stop reading instead of buffering an endless body
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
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
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

/** Who is calling, for the per-visitor limit. Proxy headers are trusted only when TRUST_PROXY=1. */
function clientId(req: IncomingMessage): string {
  if (process.env.TRUST_PROXY === '1') {
    // Proxies (Cloud Run, nginx) append the real client address at the end; earlier
    // entries come from the caller and can be faked to dodge the per-visitor limit.
    const fwd = String(req.headers['x-forwarded-for'] || '').split(',').pop()?.trim();
    if (fwd) return fwd;
  }
  return req.socket.remoteAddress || 'unknown';
}

/**
 * Browsers label every request with where it came from. Refuse voice requests
 * that another website tries to make on a visitor's behalf.
 */
function isCrossSite(req: IncomingMessage): boolean {
  const site = req.headers['sec-fetch-site'];
  // The browser itself vouches for same-origin requests; other sites cannot fake this
  // header. Trust it, so proxies that rewrite the Host header can't cause false refusals.
  if (site === 'same-origin') return false;
  if (site && site !== 'none') return true;
  const origin = req.headers.origin;
  if (origin) {
    try {
      return new URL(origin).host !== req.headers.host;
    } catch {
      return true;
    }
  }
  return false;
}

export function ttsMiddleware() {
  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = new URL(req.url || '/', 'http://localhost');
    if (!url.pathname.startsWith('/api/tts')) return next();
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (isCrossSite(req)) return sendJson(res, 403, { error: 'Forbidden' });
    try {
      if (url.pathname === '/api/tts/status' && req.method === 'GET') {
        return sendJson(res, 200, ttsStatus());
      }
      if (url.pathname === '/api/tts/voices' && req.method === 'GET') {
        const lang = (url.searchParams.get('lang') || 'en') as TtsLang;
        if (!LANGS.includes(lang)) return sendJson(res, 400, { error: 'Unsupported language' });
        return sendJson(res, 200, { voices: await listVoices(lang) });
      }
      if (url.pathname === '/api/tts/stream' && req.method === 'POST') {
        const chunks = synthesizeStream(await readJson(req), clientId(req));
        // Wait for the first chunk so errors (no key, quota) can still be sent as JSON
        const first = await chunks.next();
        res.statusCode = 200;
        res.setHeader('Content-Type', `audio/L16; rate=${SAMPLE_RATE}; channels=1`);
        res.setHeader('X-Sample-Rate', String(SAMPLE_RATE));
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-Accel-Buffering', 'no'); // don't let proxies buffer the stream
        if (!first.done) res.write(first.value);
        // Visitor left (stopped, closed the tab): stop reading Gemini's stream so the rest
        // isn't generated and paid for. Leaving the loop closes the upstream stream.
        let gone = false;
        res.on('close', () => {
          gone = true;
        });
        try {
          for await (const chunk of chunks) {
            if (gone) break;
            res.write(chunk);
          }
          if (!gone) res.end();
        } catch (err) {
          console.error('[tts] stream interrupted:', (err as Error).message);
          res.destroy(err as Error); // client sees a broken stream and keeps what it got
        }
        return;
      }
      if (url.pathname === '/api/tts' && req.method === 'POST') {
        const wav = await synthesize(await readJson(req), clientId(req));
        res.statusCode = 200;
        res.setHeader('Content-Type', 'audio/wav');
        res.setHeader('Cache-Control', 'no-store');
        return res.end(wav);
      }
      return sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      const status = err instanceof TtsError ? err.status : 500;
      if (status >= 500) console.error('[tts]', (err as Error).message);
      // Only our own short messages go back to the browser, never stack traces or internals
      return sendJson(res, status, { error: err instanceof TtsError ? err.message : 'Server error' });
    }
  };
}
