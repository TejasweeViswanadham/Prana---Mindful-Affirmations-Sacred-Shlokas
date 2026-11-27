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
  /** 'hindi': Devanagari text in Hindi/Awadhi rather than Sanskrit */
  form?: 'hindi';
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
// v2: clips are stored as raw 16-bit PCM at 24 kHz (streamed), not WAV
const CACHE_VERSION = 'v2';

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
  // `form` only joins the key when set, so clips already cached on devices stay valid
  const raw = JSON.stringify([CACHE_VERSION, model, req.lang, req.gender, req.slow, req.voice || '', req.text, ...(req.form ? [req.form] : [])]);
  try {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
    return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return raw; // crypto.subtle needs a secure context; the raw string works as a key too
  }
}

let statusPromise: Promise<CloudStatus> | null = null;
const MODEL_KEY = 'prana_cloud_model_v1';

/** The Gemini model from the last successful status check, so saved clips can be found offline. */
function lastKnownModel(): string | null {
  try {
    return localStorage.getItem(MODEL_KEY);
  } catch {
    return null;
  }
}

/**
 * Whether the server has a Gemini key configured. A good answer is kept for the
 * session; a failed check (offline, server down) is not, so the next call tries again.
 */
export function getCloudStatus(refresh = false): Promise<CloudStatus> {
  if (!statusPromise || refresh) {
    const attempt: Promise<CloudStatus> = fetch('/api/tts/status')
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(`status ${r.status}`))))
      .then((j: CloudStatus) => {
        if (j.enabled && j.model) {
          try {
            localStorage.setItem(MODEL_KEY, j.model);
          } catch {
            /* storage blocked */
          }
        }
        return j;
      })
      .catch(() => {
        if (statusPromise === attempt) statusPromise = null;
        return { enabled: false };
      });
    statusPromise = attempt;
  }
  return statusPromise;
}

/** True once Gemini has worked on this device, so clips saved then may play offline. */
export function hasSavedCloudVoice(): boolean {
  return lastKnownModel() !== null;
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    statusPromise = null;
  });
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

const inFlight = new Map<string, CloudClip>();
/** Abort a Gemini request when no audio has arrived for this long */
const STALL_TIMEOUT_MS = 10000;

/**
 * Audio for one line, filled progressively while Gemini streams it.
 * Samples are 16-bit PCM converted to floats at `sampleRate`.
 */
export class CloudClip {
  sampleRate = 24000;
  length = 0;
  done = false;
  error: CloudVoiceError | null = null;
  private data: Float32Array<ArrayBuffer> = new Float32Array(24000 * 4);
  private listeners = new Set<() => void>();
  private pcmParts: Uint8Array[] = [];
  private carry: number | null = null; // odd byte left over between network chunks

  /** Samples [from, to) as a new array. */
  slice(from: number, to = this.length): Float32Array<ArrayBuffer> {
    return this.data.slice(from, to);
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Resolves once there is audio to play (or the clip failed). */
  whenPlayable(): Promise<void> {
    if (this.length > 0 || this.done) return Promise.resolve();
    return new Promise(resolve => {
      const off = this.subscribe(() => {
        if (this.length > 0 || this.done) {
          off();
          resolve();
        }
      });
    });
  }

  appendPcm(bytes: Uint8Array) {
    if (!bytes.length) return;
    this.pcmParts.push(bytes);
    let buf = bytes;
    if (this.carry !== null) {
      buf = new Uint8Array(bytes.length + 1);
      buf[0] = this.carry;
      buf.set(bytes, 1);
      this.carry = null;
    }
    const n = buf.length >> 1;
    if (buf.length % 2) this.carry = buf[buf.length - 1];
    this.ensure(this.length + n);
    const view = new DataView(buf.buffer, buf.byteOffset, n * 2);
    for (let i = 0; i < n; i++) this.data[this.length + i] = view.getInt16(i * 2, true) / 32768;
    this.length += n;
    this.emit();
  }

  finish(error: CloudVoiceError | null = null) {
    if (this.done) return;
    this.done = true;
    this.error = error;
    this.emit();
  }

  /** The raw PCM received, for the device cache. */
  pcmBytes(): Uint8Array {
    const total = this.pcmParts.reduce((s, p) => s + p.length, 0);
    const out = new Uint8Array(total);
    let o = 0;
    for (const p of this.pcmParts) {
      out.set(p, o);
      o += p.length;
    }
    return out;
  }

  private ensure(size: number) {
    if (size <= this.data.length) return;
    let cap = this.data.length;
    while (cap < size) cap *= 2;
    const next = new Float32Array(cap);
    next.set(this.data.subarray(0, this.length));
    this.data = next;
  }

  private emit() {
    this.listeners.forEach(l => l());
  }
}

async function readError(res: Response): Promise<CloudVoiceError> {
  let message = `Voice request failed (${res.status})`;
  try {
    message = (await res.json()).error || message;
  } catch {
    /* not JSON */
  }
  return new CloudVoiceError(message, res.status);
}

/**
 * Starts loading speech for the request and returns immediately. The clip
 * fills from the device cache, or streams from Gemini and is cached when
 * complete. Check `clip.error` once `clip.done`.
 */
export function openCloudClip(req: CloudSpeechRequest): CloudClip {
  const clip = new CloudClip();
  (async () => {
    const status = await getCloudStatus();
    // Offline or server unreachable: clips saved earlier on this device can still play
    const model = status.enabled ? status.model || '' : lastKnownModel();
    if (model === null) throw new CloudVoiceError('Gemini voice is not configured', 503);
    const key = await cacheKey(req, model);

    const cached = await cacheGet(key);
    if (cached && cached.byteLength > 0) {
      clip.appendPcm(new Uint8Array(cached));
      clip.finish();
      return;
    }
    if (!status.enabled) throw new CloudVoiceError('Gemini voice is not available right now', 503);
    // Same line already streaming (e.g. prefetch): follow that clip instead of paying twice
    const existing = inFlight.get(key);
    if (existing) {
      clip.sampleRate = existing.sampleRate;
      const copy = () => {
        if (existing.length > clip.length) clip.appendPcm(floatToPcm(existing.slice(clip.length)));
        if (existing.done) {
          off();
          clip.finish(existing.error);
        }
      };
      const off = existing.subscribe(copy);
      copy();
      return;
    }
    inFlight.set(key, clip);
    // Abort if the server goes quiet (no response, or the stream stalls), so playback can
    // fall back to the device voice instead of waiting forever
    const controller = new AbortController();
    let stallTimer: ReturnType<typeof setTimeout> | undefined;
    const armStallTimer = () => {
      clearTimeout(stallTimer);
      stallTimer = setTimeout(() => controller.abort(), STALL_TIMEOUT_MS);
    };
    armStallTimer();
    try {
      const res = await fetch('/api/tts/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: controller.signal,
      });
      armStallTimer();
      if (!res.ok) throw await readError(res);
      const rate = Number(res.headers.get('X-Sample-Rate')) || 24000;
      clip.sampleRate = rate;
      if (res.body) {
        const reader = res.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          armStallTimer();
          if (value) clip.appendPcm(value);
        }
      } else {
        clip.appendPcm(new Uint8Array(await res.arrayBuffer()));
      }
      if (clip.length === 0) throw new CloudVoiceError('No audio received', 502);
      clip.finish();
      void cachePut(key, clip.pcmBytes().buffer as ArrayBuffer);
    } catch (err) {
      // Keep whatever audio arrived; report the problem so the engine can fall back for the rest
      const message = controller.signal.aborted ? 'Gemini voice timed out' : (err as Error).message || 'Network error';
      clip.finish(err instanceof CloudVoiceError ? err : new CloudVoiceError(message, 503));
    } finally {
      clearTimeout(stallTimer);
      inFlight.delete(key);
    }
  })().catch(err => clip.finish(err instanceof CloudVoiceError ? err : new CloudVoiceError(String(err), 503)));
  return clip;
}

function floatToPcm(samples: Float32Array): Uint8Array {
  const out = new Uint8Array(samples.length * 2);
  const view = new DataView(out.buffer);
  samples.forEach((s, i) => view.setInt16(i * 2, Math.max(-32768, Math.min(32767, Math.round(s * 32768))), true));
  return out;
}
