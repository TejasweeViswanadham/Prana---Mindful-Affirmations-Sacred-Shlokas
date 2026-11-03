/**
 * Browser client for the Gemini voice API (/api/tts on our own server).
 *
 * Every generated clip is stored in IndexedDB, keyed by its text + voice
 * settings, so a verse is only generated (and paid for) once per device and
 * afterwards plays instantly and offline.
 */

export type CloudLang = 'en' | 'sa' | 'te';

export interface CloudSpeechRequest {
  text: string;
  lang: CloudLang;
  gender: 'female' | 'male';
  slow: boolean;
  voice?: string | null;
}

export interface CloudStatus {
  enabled: boolean;
  model?: string;
}

export interface CloudVoiceOption {
  id: string;
  name: string;
  gender?: string;
  description?: string;
}

export class CloudVoiceError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
  get isQuota() {
    return this.status === 429;
  }
}

const DB_NAME = 'prana-voice-cache';
const STORE = 'clips';
const CACHE_VERSION = 'v1';

let dbPromise: Promise<IDBDatabase | null> | null = null;
function openDb(): Promise<IDBDatabase | null> {
  if (!dbPromise) {
    dbPromise = new Promise(resolve => {
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(STORE);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null); // private mode / storage blocked: work without a cache
      }
    });
  }
  return dbPromise;
}

async function cacheGet(key: string): Promise<ArrayBuffer | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise(resolve => {
    try {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
      req.onsuccess = () => resolve((req.result as ArrayBuffer) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function cachePut(key: string, value: ArrayBuffer): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    db.transaction(STORE, 'readwrite').objectStore(STORE).put(value, key);
  } catch {
    /* quota exceeded etc. — the clip still plays, it just isn't cached */
  }
}

async function cacheKey(req: CloudSpeechRequest, model: string): Promise<string> {
  const raw = JSON.stringify([CACHE_VERSION, model, req.lang, req.gender, req.slow, req.voice || '', req.text]);
  try {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
    return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return raw; // crypto.subtle needs a secure context; the raw string works as a key too
  }
}

let statusPromise: Promise<CloudStatus> | null = null;

/** Whether the server has a Gemini key configured. */
export function getCloudStatus(refresh = false): Promise<CloudStatus> {
  if (!statusPromise || refresh) {
    statusPromise = fetch('/api/tts/status')
      .then(r => (r.ok ? r.json() : { enabled: false }))
      .catch(() => ({ enabled: false }));
  }
  return statusPromise;
}

const voiceLists = new Map<CloudLang, Promise<CloudVoiceOption[]>>();
export function getCloudVoices(lang: CloudLang): Promise<CloudVoiceOption[]> {
  if (!voiceLists.has(lang)) {
    voiceLists.set(
      lang,
      fetch(`/api/tts/voices?lang=${lang}`)
        .then(r => (r.ok ? r.json() : { voices: [] }))
        .then(j => (j.voices as CloudVoiceOption[]) || [])
        .catch(() => [])
    );
  }
  return voiceLists.get(lang)!;
}

const inFlight = new Map<string, Promise<ArrayBuffer>>();

/** Returns WAV bytes for the request, from the device cache or freshly generated. */
export async function fetchCloudSpeech(req: CloudSpeechRequest): Promise<ArrayBuffer> {
  const status = await getCloudStatus();
  if (!status.enabled) throw new CloudVoiceError('Gemini voice is not configured', 503);
  const key = await cacheKey(req, status.model || '');

  const cached = await cacheGet(key);
  if (cached) return cached;

  if (!inFlight.has(key)) {
    const p = (async () => {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      if (!res.ok) {
        let message = `Voice request failed (${res.status})`;
        try {
          message = (await res.json()).error || message;
        } catch {
          /* not JSON */
        }
        throw new CloudVoiceError(message, res.status);
      }
      const bytes = await res.arrayBuffer();
      await cachePut(key, bytes.slice(0));
      return bytes;
    })().finally(() => inFlight.delete(key));
    inFlight.set(key, p);
  }
  // decodeAudioData detaches its input, so always hand out a copy
  return (await inFlight.get(key)!).slice(0);
}
