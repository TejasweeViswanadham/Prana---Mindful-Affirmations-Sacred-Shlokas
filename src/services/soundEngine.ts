import { SoundscapeType, VoiceStyle } from '../types';
import { CloudClip, CloudVoiceError, openCloudClip } from './cloudVoice';

/**
 * Prana sound engine.
 *
 * - Ambient soundscapes are synthesised live with the Web Audio API.
 * - Speech uses the Web Speech API, but instead of handing the browser one huge
 *   utterance we play a queue of short "segments" (half-verses / sentences).
 *   That gives us real pause & resume on every browser (native
 *   speechSynthesis.pause() is broken on Chrome/Android), avoids Chrome's
 *   ~15 second cut-off on long utterances, lets every segment use the right
 *   language voice (Sanskrit via a Hindi voice, Telugu via a Telugu voice,
 *   English via an Indian-English voice), and lets the UI follow along verse by verse.
 * - The ambient soundscape belongs to the main playback session: it pauses when
 *   speech pauses and fades out when the session finishes or is stopped.
 */

export type SpeechLang = 'en' | 'sa' | 'te';
export type ChantScript = 'sanskrit' | 'telugu';
export type PlaybackOwner = 'main' | 'preview';
export type PlaybackStatus = 'idle' | 'playing' | 'paused';
/** 'device' = the browser's built-in voices (free, offline); 'gemini' = Gemini AI voices via our server */
export type VoiceEngine = 'device' | 'gemini';

export interface SegmentMeta {
  trackId?: string;
  verseIndex?: number;
  /** Set on every segment of a daily routine */
  routineId?: string;
  /** Which step of the routine this segment belongs to (0-based) */
  routineStep?: number;
}

export interface SpeechSegment {
  text: string;
  lang: SpeechLang;
  /** Fallback text (simple romanised Sanskrit) used when no Indic voice is installed */
  fallbackText?: string;
  /** Silence after this segment, before the speech-rate scaling */
  pauseAfterMs?: number;
  meta?: SegmentMeta;
  /** Fires onTrackComplete(meta.trackId) once this segment finishes */
  endsTrack?: boolean;
  /** What the device voice should say if the Gemini voice is unavailable */
  deviceFallback?: { text: string; lang: SpeechLang };
  /** User-written text: always spoken by the device voice, never sent to a server */
  private?: boolean;
  /** Short repeated cues (breathing prompts): device voice, so they never use Gemini quota */
  deviceOnly?: boolean;
  /** Keep pauseAfterMs exactly (breathing rhythm), instead of stretching it with the speaking speed */
  exactPause?: boolean;
  /** Hindi/Awadhi text in Devanagari (e.g. Hanuman Chalisa): Gemini reads it with Hindi pronunciation */
  hindi?: boolean;
}

export interface PlaybackState {
  status: PlaybackStatus;
  owner: PlaybackOwner | null;
  sessionId: number;
  index: number;
  total: number;
  meta: SegmentMeta | null;
  /** Waiting for the Gemini voice to generate the current line */
  loading: boolean;
  /** Short message for the user, e.g. when Gemini falls back to the device voice */
  notice: string | null;
}

export interface VoiceSettings {
  rate: number;
  volume: number;
  style: VoiceStyle;
  /** voiceURI overrides per language; null = automatic choice */
  voiceOverrides: Partial<Record<SpeechLang, string | null>>;
  engine: VoiceEngine;
  /** Gemini voice ids per language; null = automatic Indian voice */
  cloudVoiceOverrides: Partial<Record<SpeechLang, string | null>>;
}

export interface PlayOptions {
  owner?: PlaybackOwner;
  ringBell?: boolean;
  /** Start the configured ambient soundscape with this session */
  withAmbient?: boolean;
  onTrackComplete?: (trackId: string) => void;
  onFinish?: (reason: 'completed' | 'stopped' | 'replaced' | 'error') => void;
}

type Listener = (state: PlaybackState) => void;

/** Give up on a Gemini line (and use the device voice) if no audio has arrived by then */
const CLOUD_START_TIMEOUT_MS = 15000;

const FEMALE_NAMES = [
  'female', 'woman', 'swara', 'neerja', 'shruti', 'heera', 'kalpana', 'lekha', 'veena', 'aditi',
  'raveena', 'kajal', 'ananya', 'aarohi', 'isha', 'sapna', 'zira', 'jenny', 'aria', 'samantha',
  'sonia', 'libby', 'hazel', 'susan', 'karen', 'moira', 'tessa', 'serena', 'victoria', 'ava', 'emma',
];
const MALE_NAMES = [
  'male', 'madhur', 'prabhat', 'mohan', 'hemant', 'ravi', 'rishi', 'kunal', 'aarav', 'david',
  'mark', 'guy', 'ryan', 'daniel', 'george', 'alex', 'fred', 'arthur',
];

const LANG_LABEL: Record<SpeechLang, string> = {
  en: 'English',
  sa: 'Sanskrit',
  te: 'Telugu',
};

/** Convert IAST transliteration into something an English voice reads naturally. */
export function iastToSimple(text: string): string {
  const map: Array<[RegExp, string]> = [
    [/[ṃṁ]/g, 'm'], [/[ṂṀ]/g, 'M'],
    [/ḥ/g, 'h'], [/Ḥ/g, 'H'],
    [/ā/g, 'aa'], [/Ā/g, 'Aa'],
    [/ī/g, 'ee'], [/Ī/g, 'Ee'],
    [/ū/g, 'oo'], [/Ū/g, 'Oo'],
    [/ṝ/g, 'ree'], [/ṛ/g, 'ri'], [/Ṛ/g, 'Ri'],
    [/ḷ/g, 'lri'],
    [/[ṅñṇ]/g, 'n'], [/[ṄÑṆ]/g, 'N'],
    [/ṭ/g, 't'], [/Ṭ/g, 'T'],
    [/ḍ/g, 'd'], [/Ḍ/g, 'D'],
    [/[śṣ]/g, 'sh'], [/[ŚṢ]/g, 'Sh'],
    [/c(?!h)/g, 'ch'], [/C(?!h)/g, 'Ch'],
    [/['’]/g, ''],
    [/-/g, ' '],
  ];
  return map.reduce((acc, [re, rep]) => acc.replace(re, rep), text);
}

/** Split a Devanagari / Telugu verse on danda marks into speakable half-lines. */
export function splitIndicVerse(text: string): Array<{ text: string; strongPause: boolean }> {
  const cleaned = text
    .replace(/॥\s*[\d०-९౦-౯]+\s*॥/g, '॥') // drop verse numbers like ॥ १ ॥
    .replace(/ऽ|ఽ/g, '') // avagraha confuses most TTS engines
    .replace(/\|\|/g, '॥')
    .replace(/\|/g, '।');

  const parts: Array<{ text: string; strongPause: boolean }> = [];
  const re = /([^।॥]+)([।॥]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(cleaned)) !== null) {
    const chunk = m[1].trim();
    if (!chunk) continue;
    const strong = m[2].includes('॥') || m[2].length === 0;
    // Long lines without dandas (e.g. Gayatri) are split every ~6 words
    const words = chunk.split(/\s+/);
    if (words.length > 8) {
      for (let i = 0; i < words.length; i += 6) {
        const isLast = i + 6 >= words.length;
        parts.push({ text: words.slice(i, i + 6).join(' '), strongPause: isLast ? strong : false });
      }
    } else {
      parts.push({ text: chunk, strongPause: strong });
    }
  }
  return parts;
}

/** Split English prose into sentences for natural breathing pauses. */
export function splitSentences(text: string): string[] {
  return (text.match(/[^.!?]+[.!?]*/g) || [text]).map(s => s.trim()).filter(Boolean);
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private ambientGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: Array<{ stop?: () => void; disconnect: () => void }> = [];
  private currentSoundscape: SoundscapeType = 'none';
  private speechSynth: SpeechSynthesis | null = null;

  // Ambient configuration (what the user picked in the mixer)
  private ambientType: SoundscapeType = 'om-drone';
  private ambientVolume = 0.4;
  private ambientStopTimer: ReturnType<typeof setTimeout> | null = null;

  // Voice configuration
  private settings: VoiceSettings = {
    rate: 0.9,
    volume: 1,
    style: 'female-soothing',
    voiceOverrides: {},
    engine: 'device',
    cloudVoiceOverrides: {},
  };
  private voices: SpeechSynthesisVoice[] = [];
  private voiceListeners = new Set<() => void>();

  // Playback session
  private listeners = new Set<Listener>();
  private state: PlaybackState = {
    status: 'idle', owner: null, sessionId: 0, index: 0, total: 0, meta: null, loading: false, notice: null,
  };
  private segments: SpeechSegment[] = [];
  private options: PlayOptions = {};
  private utteranceToken = 0;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private gapTimer: ReturnType<typeof setTimeout> | null = null;
  private watchdogTimer: ReturnType<typeof setTimeout> | null = null;
  private unlocked = false;

  // Gemini (cloud) voice playback
  private speechGain: GainNode | null = null;
  /** Clips for the current session, keyed "session:index"; they fill while Gemini streams */
  private cloudClips = new Map<string, CloudClip>();
  /** The clip currently being played, scheduled piece by piece as audio arrives */
  private cloudPlay: {
    key: string;
    clip: CloudClip;
    /** AudioContext time at which sample 0 of the clip plays */
    t0: number;
    /** Samples already handed to the audio graph */
    scheduled: number;
    sources: AudioBufferSourceNode[];
    off: () => void;
  } | null = null;
  /** Where to continue after a pause */
  private cloudResume: { key: string; sample: number } | null = null;
  /** Set when Gemini fails (quota, offline…) — the rest of the session uses device voices */
  private cloudDisabledForSession: number | null = null;
  /** Sleep timer: start the main recitation again when it ends instead of stopping */
  private repeatMain = false;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.speechSynth = window.speechSynthesis;
      this.refreshVoices();
      this.speechSynth.addEventListener?.('voiceschanged', () => this.refreshVoices());
      // Some browsers populate voices lazily without firing the event
      setTimeout(() => this.refreshVoices(), 500);
      setTimeout(() => this.refreshVoices(), 2000);
    }
    if (typeof document !== 'undefined') {
      // Coming back to the app (after a call, Siri or the screen lock): wake the audio up again
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') this.resumeIfNeeded();
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Subscriptions
  // ---------------------------------------------------------------------------

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  public getState(): PlaybackState {
    return this.state;
  }

  public onVoicesChanged(listener: () => void): () => void {
    this.voiceListeners.add(listener);
    return () => this.voiceListeners.delete(listener);
  }

  private setState(patch: Partial<PlaybackState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach(l => l(this.state));
  }

  private refreshVoices() {
    if (!this.speechSynth) return;
    const list = this.speechSynth.getVoices();
    if (list.length !== this.voices.length) {
      this.voices = list;
      this.voiceListeners.forEach(l => l());
    }
  }

  // ---------------------------------------------------------------------------
  // Configuration (called by the UI whenever settings change; applies live)
  // ---------------------------------------------------------------------------

  public configureVoice(patch: Partial<VoiceSettings>) {
    this.settings = {
      ...this.settings,
      ...patch,
      voiceOverrides: { ...this.settings.voiceOverrides, ...(patch.voiceOverrides || {}) },
      cloudVoiceOverrides: { ...this.settings.cloudVoiceOverrides, ...(patch.cloudVoiceOverrides || {}) },
    };
    if (this.speechGain && this.ctx) this.speechGain.gain.setTargetAtTime(this.settings.volume, this.ctx.currentTime, 0.05);
  }

  public getVoiceEngine(): VoiceEngine {
    return this.settings.engine;
  }

  public configureAmbient(type: SoundscapeType, volume: number) {
    const typeChanged = type !== this.ambientType;
    this.ambientType = type;
    this.ambientVolume = volume;
    const mainActive = this.state.owner === 'main' && this.state.status !== 'idle';
    if (!mainActive) return;
    if (typeChanged) {
      if (this.state.status === 'playing') {
        this.startSoundscape(type, volume);
      } else {
        // Paused: swap silently so resume plays the new choice
        this.stopAmbient();
      }
    } else if (this.state.status === 'playing') {
      this.setAmbientVolume(volume);
    }
  }

  // ---------------------------------------------------------------------------
  // Web Audio basics
  // ---------------------------------------------------------------------------

  private initAudio() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      // The OS can pause our audio (interruptions); pick it back up while a session is on
      this.ctx.addEventListener('statechange', () => {
        if (this.ctx && this.ctx.state !== 'running' && this.ctx.state !== 'closed') this.resumeIfNeeded();
      });
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(1, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.ambientGain.connect(this.masterGain);

      this.speechGain = this.ctx.createGain();
      this.speechGain.gain.setValueAtTime(this.settings.volume, this.ctx.currentTime);
      this.speechGain.connect(this.masterGain);
    }

    this.resumeAudio();
  }

  /**
   * Resume the AudioContext if it is not running. Safari uses 'interrupted' (not
   * 'suspended') after a phone call, Siri or locking the screen, so check for 'running'.
   */
  private resumeAudio(): Promise<void> {
    const ctx = this.ctx;
    if (!ctx || ctx.state === 'running' || ctx.state === 'closed') return Promise.resolve();
    return ctx.resume().catch(() => undefined);
  }

  /** Resume audio only while something should be audible. */
  private resumeIfNeeded() {
    if (this.state.status === 'playing' || this.isAmbientRunning()) void this.resumeAudio();
  }

  public isAmbientRunning(): boolean {
    return this.activeNodes.length > 0 && this.currentSoundscape !== 'none';
  }

  public setAmbientVolume(volume: number, timeConstant = 0.08) {
    if (this.ambientGain && this.ctx) {
      const clamped = Math.max(0, Math.min(1, volume));
      const g = this.ambientGain.gain;
      g.cancelScheduledValues(this.ctx.currentTime);
      g.setValueAtTime(g.value, this.ctx.currentTime);
      g.setTargetAtTime(clamped, this.ctx.currentTime, timeConstant);
    }
  }

  /** Immediately silence and tear down the ambient soundscape. */
  public stopAmbient() {
    if (this.ambientStopTimer) {
      clearTimeout(this.ambientStopTimer);
      this.ambientStopTimer = null;
    }
    this.activeNodes.forEach(node => {
      try { node.stop?.(); } catch { /* already stopped */ }
      try { node.disconnect(); } catch { /* already disconnected */ }
    });
    this.activeNodes = [];
    this.currentSoundscape = 'none';
  }

  /** Gently fade the soundscape out, then stop it. */
  public fadeOutAmbient(seconds = 1.5) {
    if (!this.ctx || !this.ambientGain || this.activeNodes.length === 0) {
      this.stopAmbient();
      return;
    }
    this.setAmbientVolume(0, seconds / 4);
    if (this.ambientStopTimer) clearTimeout(this.ambientStopTimer);
    this.ambientStopTimer = setTimeout(() => {
      this.ambientStopTimer = null;
      // Only stop if nothing restarted it meanwhile
      if (!(this.state.owner === 'main' && this.state.status === 'playing')) {
        this.stopAmbient();
      }
    }, seconds * 1000 + 100);
  }

  public startSoundscape(type: SoundscapeType, volume: number = 0.5) {
    this.initAudio();
    if (!this.ctx || !this.ambientGain) return;
    if (this.ambientStopTimer) {
      clearTimeout(this.ambientStopTimer);
      this.ambientStopTimer = null;
    }

    if (this.currentSoundscape === type && this.activeNodes.length > 0) {
      this.setAmbientVolume(volume, 0.4);
      return;
    }

    this.stopAmbient();
    if (type === 'none') return;
    this.currentSoundscape = type;
    // Fade in from silence instead of starting abruptly
    this.ambientGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.ambientGain.gain.setValueAtTime(0, this.ctx.currentTime);
    this.setAmbientVolume(volume, 0.6);
    this.buildSoundscape(type);
  }

  private buildSoundscape(type: SoundscapeType) {
    if (!this.ctx || !this.ambientGain) return;
    const ctx = this.ctx;
    const dest = this.ambientGain;

    if (type === 'om-drone') {
      // 136.1 Hz Om fundamental + 272.2 Hz octave + warm harmonics with stereo detuning
      const freqs = [68.05, 136.1, 272.2, 408.3];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        const panner = ctx.createStereoPanner();

        osc.type = idx === 0 ? 'sine' : idx === 1 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);

        // Gentle stereo width and subtle detune
        panner.pan.value = (idx % 2 === 0 ? -0.3 : 0.3) * (idx + 1) * 0.25;
        const gainVal = 0.35 / (idx + 1.2);
        oscGain.gain.setValueAtTime(gainVal, ctx.currentTime);

        // Slow LFO for organic breathing modulation
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(0.08 + idx * 0.02, ctx.currentTime);
        lfoGain.gain.setValueAtTime(0.04, ctx.currentTime);
        lfo.connect(lfoGain);
        lfoGain.connect(oscGain.gain);

        osc.connect(panner);
        panner.connect(oscGain);
        oscGain.connect(dest);

        osc.start();
        lfo.start();

        this.activeNodes.push({
          stop: () => {
            osc.stop();
            lfo.stop();
          },
          disconnect: () => {
            osc.disconnect();
            lfo.disconnect();
            oscGain.disconnect();
            panner.disconnect();
          }
        });
      });
    } else if (type === 'binaural-432') {
      // 432 Hz Solfeggio carrier with 6 Hz Theta differential (Left 432 Hz, Right 438 Hz)
      const baseFreq = 432;
      const beatFreq = 6; // Deep meditative theta

      // Left Channel
      const oscL = ctx.createOscillator();
      const pannerL = ctx.createStereoPanner();
      const gainL = ctx.createGain();
      oscL.type = 'sine';
      oscL.frequency.setValueAtTime(baseFreq, ctx.currentTime);
      pannerL.pan.value = -1;
      gainL.gain.setValueAtTime(0.25, ctx.currentTime);
      oscL.connect(pannerL);
      pannerL.connect(gainL);
      gainL.connect(dest);
      oscL.start();

      // Right Channel
      const oscR = ctx.createOscillator();
      const pannerR = ctx.createStereoPanner();
      const gainR = ctx.createGain();
      oscR.type = 'sine';
      oscR.frequency.setValueAtTime(baseFreq + beatFreq, ctx.currentTime);
      pannerR.pan.value = 1;
      gainR.gain.setValueAtTime(0.25, ctx.currentTime);
      oscR.connect(pannerR);
      pannerR.connect(gainR);
      gainR.connect(dest);
      oscR.start();

      // Warm ground octave (108 Hz)
      const oscSub = ctx.createOscillator();
      const gainSub = ctx.createGain();
      oscSub.type = 'triangle';
      oscSub.frequency.setValueAtTime(108, ctx.currentTime);
      gainSub.gain.setValueAtTime(0.18, ctx.currentTime);
      oscSub.connect(gainSub);
      gainSub.connect(dest);
      oscSub.start();

      this.activeNodes.push({
        stop: () => {
          oscL.stop();
          oscR.stop();
          oscSub.stop();
        },
        disconnect: () => {
          oscL.disconnect();
          oscR.disconnect();
          oscSub.disconnect();
          gainL.disconnect();
          gainR.disconnect();
          gainSub.disconnect();
        }
      });
    } else if (type === 'singing-bowl') {
      // Singing bowl harmonic resonance with slow shimmering envelope
      const bowlHarmonics = [
        { freq: 216, gain: 0.35, pan: -0.2 },
        { freq: 540, gain: 0.22, pan: 0.25 },
        { freq: 864, gain: 0.12, pan: -0.15 },
        { freq: 1296, gain: 0.06, pan: 0.1 }
      ];

      bowlHarmonics.forEach(h => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const panner = ctx.createStereoPanner();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(h.freq, ctx.currentTime);
        panner.pan.setValueAtTime(h.pan, ctx.currentTime);
        gain.gain.setValueAtTime(h.gain, ctx.currentTime);

        // Gentle amplitude vibrato/shimmer
        lfo.frequency.setValueAtTime(1.8, ctx.currentTime);
        lfoGain.gain.setValueAtTime(h.gain * 0.15, ctx.currentTime);
        lfo.connect(lfoGain);
        lfoGain.connect(gain.gain);

        osc.connect(panner);
        panner.connect(gain);
        gain.connect(dest);

        osc.start();
        lfo.start();

        this.activeNodes.push({
          stop: () => {
            osc.stop();
            lfo.stop();
          },
          disconnect: () => {
            osc.disconnect();
            lfo.disconnect();
            gain.disconnect();
            panner.disconnect();
          }
        });
      });
    } else if (type === 'rainfall') {
      // Generated Pink Noise with lowpass filter
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
        b6 = white * 0.115926;
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(750, ctx.currentTime);
      filter.Q.setValueAtTime(1.2, ctx.currentTime);

      const rainGain = ctx.createGain();
      rainGain.gain.setValueAtTime(0.4, ctx.currentTime);

      whiteNoise.connect(filter);
      filter.connect(rainGain);
      rainGain.connect(dest);
      whiteNoise.start();

      this.activeNodes.push({
        stop: () => whiteNoise.stop(),
        disconnect: () => {
          whiteNoise.disconnect();
          filter.disconnect();
          rainGain.disconnect();
        }
      });
    } else if (type === 'stream') {
      // Gentle bubbling mountain stream simulation
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * 0.08;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(620, ctx.currentTime);
      filter.Q.setValueAtTime(2.5, ctx.currentTime);

      // Random modulation on filter frequency for trickling water
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(1.4, ctx.currentTime);
      lfoGain.gain.setValueAtTime(180, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const streamGain = ctx.createGain();
      streamGain.gain.setValueAtTime(0.4, ctx.currentTime);

      noise.connect(filter);
      filter.connect(streamGain);
      streamGain.connect(dest);

      noise.start();
      lfo.start();

      this.activeNodes.push({
        stop: () => {
          noise.stop();
          lfo.stop();
        },
        disconnect: () => {
          noise.disconnect();
          filter.disconnect();
          lfo.disconnect();
          streamGain.disconnect();
        }
      });
    } else if (type === 'deep-pad') {
      // Ethereal meditative pad chord (F, A, C, E)
      const chord = [174.61, 220.00, 261.63, 329.63];
      chord.forEach((note, idx) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        const panner = ctx.createStereoPanner();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(note, ctx.currentTime);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(450, ctx.currentTime);
        filter.Q.setValueAtTime(1.5, ctx.currentTime);

        panner.pan.setValueAtTime((idx % 2 === 0 ? -0.4 : 0.4), ctx.currentTime);
        gain.gain.setValueAtTime(0.12, ctx.currentTime);

        osc.connect(filter);
        filter.connect(panner);
        panner.connect(gain);
        gain.connect(dest);

        osc.start();

        this.activeNodes.push({
          stop: () => osc.stop(),
          disconnect: () => {
            osc.disconnect();
            filter.disconnect();
            panner.disconnect();
            gain.disconnect();
          }
        });
      });
    }
  }

  /** Short stone-hall echo for the bell, built once from decaying noise. */
  private bellHall: ConvolverNode | null = null;
  private getBellHall(ctx: AudioContext): ConvolverNode {
    if (this.bellHall && this.bellHall.context === ctx) return this.bellHall;
    const seconds = 2.8;
    const len = Math.floor(ctx.sampleRate * seconds);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    const hall = ctx.createConvolver();
    hall.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    hall.connect(wet);
    wet.connect(this.masterGain!);
    this.bellHall = hall;
    return hall;
  }

  /**
   * Brass temple bell (ghanta): a metallic strike, a low hum, and bright
   * inharmonic partials that ring for several seconds. Each partial is a pair of
   * slightly detuned tones, which gives the slow "wah-wah" shimmer of a real bell.
   */
  public ringBell() {
    this.initAudio();
    if (!this.ctx || !this.masterGain) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const bus = ctx.createGain();
    bus.gain.value = 0.9;
    bus.connect(this.masterGain);
    bus.connect(this.getBellHall(ctx));

    const base = 620; // strike note of a mid-sized brass temple bell
    // ratio to base, level, ring time (s), beat rate between the pair (Hz)
    const partials = [
      { ratio: 0.5, gain: 0.05, decay: 9, beat: 0.6 }, // hum
      { ratio: 1, gain: 0.12, decay: 8, beat: 1.3 }, // strike note
      { ratio: 1.19, gain: 0.035, decay: 5, beat: 2.1 },
      { ratio: 2.32, gain: 0.07, decay: 5.5, beat: 2.7 },
      { ratio: 2.98, gain: 0.03, decay: 3.5, beat: 3.4 },
      { ratio: 4.25, gain: 0.035, decay: 3, beat: 4.2 },
      { ratio: 5.4, gain: 0.015, decay: 2, beat: 5.1 },
      { ratio: 6.63, gain: 0.018, decay: 1.6, beat: 6 },
      { ratio: 9.38, gain: 0.008, decay: 0.9, beat: 7.5 },
    ];
    let end = now;
    partials.forEach(p => {
      const f = base * p.ratio;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(p.gain, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
      gain.connect(bus);
      for (const offset of [-p.beat / 2, p.beat / 2]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f + offset, now);
        osc.connect(gain);
        osc.start(now);
        osc.stop(now + p.decay + 0.1);
      }
      end = Math.max(end, now + p.decay + 0.1);
    });

    // The clapper hitting brass: a very short, bright burst of noise
    const strikeLen = Math.floor(ctx.sampleRate * 0.05);
    const strikeBuf = ctx.createBuffer(1, strikeLen, ctx.sampleRate);
    const s = strikeBuf.getChannelData(0);
    for (let i = 0; i < strikeLen; i++) s[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / strikeLen, 4);
    const strike = ctx.createBufferSource();
    strike.buffer = strikeBuf;
    const strikeFilter = ctx.createBiquadFilter();
    strikeFilter.type = 'bandpass';
    strikeFilter.frequency.value = 3800;
    strikeFilter.Q.value = 1.2;
    const strikeGain = ctx.createGain();
    strikeGain.gain.value = 0.25;
    strike.connect(strikeFilter);
    strikeFilter.connect(strikeGain);
    strikeGain.connect(bus);
    strike.start(now);

    // Free the nodes once the bell (and its echo) has faded
    setTimeout(() => bus.disconnect(), (end - now + 3) * 1000);
  }

  // ---------------------------------------------------------------------------
  // Voice selection
  // ---------------------------------------------------------------------------

  public getVoices(): SpeechSynthesisVoice[] {
    if (this.voices.length === 0) this.refreshVoices();
    return this.voices;
  }

  private isPremium(v: SpeechSynthesisVoice) {
    return /natural|online|neural|premium|enhanced|wavenet/i.test(v.name);
  }

  private genderOf(v: SpeechSynthesisVoice): 'female' | 'male' | 'unknown' {
    const n = v.name.toLowerCase();
    if (MALE_NAMES.some(x => new RegExp(`\\b${x}\\b`).test(n))) return 'male';
    if (FEMALE_NAMES.some(x => n.includes(x))) return 'female';
    return 'unknown';
  }

  /** Score how suitable a voice is for a language; null = unsuitable. */
  private scoreVoice(v: SpeechSynthesisVoice, lang: SpeechLang): number | null {
    const code = v.lang.toLowerCase().replace('_', '-');
    let score = 0;
    if (lang === 'en') {
      if (code === 'en-in') score += 60;
      else if (code.startsWith('en')) score += code === 'en-gb' ? 8 : 5;
      else if (code.startsWith('hi') && this.isPremium(v)) score += 30; // multilingual neural Hindi voices read English with an Indian accent
      else return null;
    } else if (lang === 'sa') {
      if (code.startsWith('sa')) score += 70;
      else if (code.startsWith('hi')) score += 60;
      else if (code.startsWith('mr') || code.startsWith('ne')) score += 40;
      else return null;
    } else {
      if (code.startsWith('te')) score += 70;
      else return null;
    }
    if (this.isPremium(v)) score += 25;
    else if (/google/i.test(v.name)) score += 12;
    const wanted = this.settings.style === 'vedic-chant' ? 'male' : 'female';
    const g = this.genderOf(v);
    if (g === wanted) score += 10;
    else if (g !== 'unknown') score -= 6;
    return score;
  }

  public getVoiceOptions(lang: SpeechLang): Array<{ uri: string; label: string; indian: boolean }> {
    return this.getVoices()
      .map(v => ({ v, s: this.scoreVoice(v, lang) }))
      .filter((x): x is { v: SpeechSynthesisVoice; s: number } => x.s !== null)
      .sort((a, b) => b.s - a.s)
      .map(({ v }) => ({
        uri: v.voiceURI,
        label: `${v.name.replace(/^Microsoft /, '').replace(/ - .*$/, '')} (${v.lang})`,
        indian: /-IN$/i.test(v.lang) || /^(hi|te|sa|mr)/i.test(v.lang),
      }));
  }

  public pickVoice(lang: SpeechLang): SpeechSynthesisVoice | null {
    const voices = this.getVoices();
    const override = this.settings.voiceOverrides[lang];
    if (override) {
      const match = voices.find(v => v.voiceURI === override);
      if (match) return match;
    }
    let best: SpeechSynthesisVoice | null = null;
    let bestScore = -Infinity;
    for (const v of voices) {
      const s = this.scoreVoice(v, lang);
      if (s !== null && s > bestScore) {
        best = v;
        bestScore = s;
      }
    }
    return best;
  }

  /** True when a voice that can genuinely pronounce this language is installed. */
  public hasVoiceFor(lang: SpeechLang): boolean {
    return this.pickVoice(lang) !== null;
  }

  /** True when the English voice is an Indian-accented one. */
  public hasIndianEnglishVoice(): boolean {
    const v = this.pickVoice('en');
    return !!v && (/-IN$/i.test(v.lang) || /^hi/i.test(v.lang));
  }

  public describeVoice(lang: SpeechLang): string {
    const v = this.pickVoice(lang);
    if (!v) return `No ${LANG_LABEL[lang]} voice installed`;
    return `${v.name.replace(/^Microsoft /, '').replace(/ - .*$/, '')} (${v.lang})`;
  }

  // ---------------------------------------------------------------------------
  // Playback session
  // ---------------------------------------------------------------------------

  public play(segments: SpeechSegment[], options: PlayOptions = {}): boolean {
    if (segments.length === 0) return false;
    // No built-in speech (some in-app browsers): only the Gemini voice can play
    if (!this.speechSynth && this.settings.engine !== 'gemini') return false;

    const owner = options.owner ?? 'main';
    if (this.state.status !== 'idle') {
      this.finish('replaced', owner === 'main' && !!options.withAmbient);
    }

    this.unlockSpeech();
    this.segments = segments;
    this.options = { ...options, owner };
    this.setState({
      status: 'playing',
      owner,
      sessionId: this.state.sessionId + 1,
      index: 0,
      total: segments.length,
      meta: segments[0].meta ?? null,
      loading: false,
      notice: null,
    });
    if (this.settings.engine === 'gemini') {
      // Start generating straight away so the opening bell covers the wait
      this.initAudio();
      const session = this.state.sessionId;
      const first = this.getCloudClip(session, 0);
      if (first && !(first.length > 0 || first.done)) {
        this.setState({ loading: true });
        first.whenPlayable().then(() => {
          if (this.state.sessionId === session && this.state.index === 0 && !this.cloudPlay && this.state.loading) {
            this.setState({ loading: false });
          }
        });
      }
      this.prefetchCloud(session, 1);
    }

    if (owner === 'main') {
      if (options.withAmbient && this.ambientType !== 'none') {
        this.startSoundscape(this.ambientType, this.ambientVolume);
      } else {
        this.fadeOutAmbient(0.8);
      }
    }

    if (options.ringBell) this.ringBell();
    this.scheduleSpeak(options.ringBell ? 900 : 80);
    return true;
  }

  public pause() {
    if (this.state.status !== 'playing') return;
    this.utteranceToken++;
    this.clearTimers();
    this.speechSynth?.cancel();
    if (this.cloudPlay && this.ctx) {
      const p = this.cloudPlay;
      const sample = Math.round((this.ctx.currentTime - p.t0) * p.clip.sampleRate);
      this.cloudResume = { key: p.key, sample: Math.max(0, Math.min(sample, p.scheduled)) };
      this.stopCloudPlayback();
    }
    if (this.state.owner === 'main') this.setAmbientVolume(0, 0.12);
    this.setState({ status: 'paused', loading: false });
  }

  public resume() {
    if (this.state.status !== 'paused') return;
    this.setState({ status: 'playing' });
    if (this.state.owner === 'main' && this.options.withAmbient && this.ambientType !== 'none') {
      this.startSoundscape(this.ambientType, this.ambientVolume);
    }
    this.scheduleSpeak(250);
  }

  public togglePause() {
    if (this.state.status === 'playing') this.pause();
    else if (this.state.status === 'paused') this.resume();
  }

  /** While on, a main recitation starts over from the top when it finishes. */
  public setRepeat(on: boolean) {
    this.repeatMain = on;
  }

  /** Sleep timer ended: stop the voice and let the soundscape drift away slowly. */
  public sleepStop(fadeSeconds = 10) {
    if (this.state.status !== 'idle') this.finish('stopped', true);
    else this.speechSynth?.cancel();
    this.fadeOutAmbient(fadeSeconds);
  }

  /** Stop everything: speech and the background soundscape. */
  public stop() {
    if (this.state.status !== 'idle') {
      this.finish('stopped');
    } else {
      this.speechSynth?.cancel();
      this.fadeOutAmbient(0.6);
    }
  }

  /** Jump to the segment that starts a given verse (stotram follow-along). */
  public seekToMeta(predicate: (meta: SegmentMeta | undefined) => boolean): boolean {
    if (this.state.status === 'idle') return false;
    const idx = this.segments.findIndex(s => predicate(s.meta));
    if (idx < 0) return false;
    this.utteranceToken++;
    this.clearTimers();
    this.speechSynth?.cancel();
    this.resetCloudClip();
    this.setState({ index: idx, meta: this.segments[idx].meta ?? null });
    if (this.state.status === 'playing') this.scheduleSpeak(150);
    return true;
  }

  private unlockSpeech() {
    // iOS Safari only allows speech that starts inside a user gesture. Speaking
    // a silent utterance synchronously unlocks it for the delayed segments.
    if (this.unlocked || !this.speechSynth) return;
    try {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      this.speechSynth.speak(u);
      this.unlocked = true;
    } catch {
      /* ignore */
    }
  }

  private clearTimers() {
    if (this.gapTimer) clearTimeout(this.gapTimer);
    if (this.watchdogTimer) clearTimeout(this.watchdogTimer);
    this.gapTimer = null;
    this.watchdogTimer = null;
  }

  private scheduleSpeak(delayMs: number) {
    if (this.gapTimer) clearTimeout(this.gapTimer);
    const session = this.state.sessionId;
    this.gapTimer = setTimeout(() => {
      this.gapTimer = null;
      if (this.state.sessionId === session && this.state.status === 'playing') this.speakCurrent();
    }, delayMs);
  }

  private speakCurrent() {
    if (!this.speechSynth) return;
    const seg = this.segments[this.state.index];
    if (!seg) {
      this.finish('completed');
      return;
    }

    const useCloud =
      this.settings.engine === 'gemini' && !seg.private && !seg.deviceOnly && this.cloudDisabledForSession !== this.state.sessionId;
    if (useCloud) {
      this.speakCloud(seg);
      return;
    }
    this.speakDevice(seg.deviceFallback ? { ...seg, ...seg.deviceFallback } : seg);
  }

  private speakDevice(seg: SpeechSegment) {
    const token = ++this.utteranceToken;
    if (!this.speechSynth) {
      // Nothing can say this line here; move on rather than leaving the session stuck
      setTimeout(() => {
        if (token === this.utteranceToken && this.state.status === 'playing') this.onSegmentDone();
      }, 0);
      return;
    }
    const voice = this.pickVoice(seg.lang);
    const u = new SpeechSynthesisUtterance(seg.text);
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang;
    } else {
      u.lang = seg.lang === 'te' ? 'te-IN' : seg.lang === 'sa' ? 'hi-IN' : 'en-IN';
    }
    const chantFactor = seg.lang === 'en' ? 1 : this.settings.style === 'vedic-chant' ? 0.85 : 0.92;
    u.rate = Math.max(0.5, Math.min(1.5, this.settings.rate * chantFactor));
    u.pitch = this.settings.style === 'vedic-chant' ? 0.94 : 1;
    u.volume = this.settings.volume;

    u.onend = () => {
      if (token === this.utteranceToken) this.onSegmentDone();
    };
    u.onerror = (e: SpeechSynthesisErrorEvent) => {
      if (token !== this.utteranceToken) return;
      if (e.error === 'interrupted' || e.error === 'canceled') return;
      if (e.error === 'not-allowed') {
        this.finish('error');
        return;
      }
      this.onSegmentDone(); // skip a segment the voice cannot handle rather than getting stuck
    };

    this.currentUtterance = u;
    this.speechSynth.speak(u);
    this.armWatchdog(token, seg.text.length, u.rate);
  }

  /** Some engines occasionally never fire onend; don't let the session hang. */
  private armWatchdog(token: number, chars: number, rate: number) {
    if (this.watchdogTimer) clearTimeout(this.watchdogTimer);
    const estimateMs = (chars / (11 * rate)) * 1000 * 2.5 + 6000;
    const check = () => {
      if (token !== this.utteranceToken || this.state.status !== 'playing') return;
      if (this.speechSynth?.speaking) {
        this.watchdogTimer = setTimeout(check, 3000);
      } else {
        this.onSegmentDone();
      }
    };
    this.watchdogTimer = setTimeout(check, estimateMs);
  }

  private onSegmentDone() {
    if (this.watchdogTimer) clearTimeout(this.watchdogTimer);
    this.watchdogTimer = null;
    this.utteranceToken++;
    this.currentUtterance = null;
    this.resetCloudClip();
    if (this.state.loading) this.setState({ loading: false });

    const seg = this.segments[this.state.index];
    if (seg?.endsTrack && seg.meta?.trackId) this.options.onTrackComplete?.(seg.meta.trackId);

    const next = this.state.index + 1;
    if (next >= this.segments.length) {
      if (this.repeatMain && this.state.owner === 'main') {
        // Sleep timer running: begin again after a short, bell-marked rest
        this.ringBell();
        this.setState({ index: 0, meta: this.segments[0].meta ?? null });
        this.scheduleSpeak(2500);
        return;
      }
      this.finish('completed');
      return;
    }
    const gap = seg?.exactPause ? seg.pauseAfterMs ?? 0 : (seg?.pauseAfterMs ?? 450) / Math.max(0.6, this.settings.rate);
    this.setState({ index: next, meta: this.segments[next].meta ?? null });
    this.scheduleSpeak(gap);
  }

  private finish(reason: 'completed' | 'stopped' | 'replaced' | 'error', keepAmbient = false) {
    this.utteranceToken++;
    this.clearTimers();
    this.speechSynth?.cancel();
    this.currentUtterance = null;
    this.resetCloudClip();
    this.cloudClips.clear();
    const wasMain = this.state.owner === 'main';
    const opts = this.options;
    this.segments = [];
    this.options = {};
    this.setState({ status: 'idle', owner: null, index: 0, total: 0, meta: null, loading: false });
    if (wasMain && !keepAmbient) {
      if (reason === 'completed') this.ringBell();
      this.fadeOutAmbient(reason === 'completed' ? 3 : 1);
    }
    opts.onFinish?.(reason);
  }

  // ---------------------------------------------------------------------------
  // Gemini voice playback
  // ---------------------------------------------------------------------------

  private cloudKey(session: number, index: number) {
    return `${session}:${index}`;
  }

  /** Starts (or reuses) streaming of a line. Null once Gemini is disabled for the session. */
  private getCloudClip(session: number, index: number): CloudClip | null {
    const key = this.cloudKey(session, index);
    const existing = this.cloudClips.get(key);
    if (existing) return existing;
    if (this.cloudDisabledForSession === session) return null;
    const seg = this.segments[index];
    if (!seg || seg.private || seg.deviceOnly) return null;
    const clip = openCloudClip({
      text: seg.text,
      lang: seg.lang,
      gender: this.settings.style === 'vedic-chant' ? 'male' : 'female',
      slow: this.settings.rate < 0.85,
      voice: this.settings.cloudVoiceOverrides[seg.lang] ?? null,
      ...(seg.hindi ? { form: 'hindi' as const } : {}),
    });
    // Out of quota or unreachable: stop asking for the rest of this session
    const off = clip.subscribe(() => {
      if (!clip.done) return;
      off();
      if (clip.error) this.disableCloud(session, clip.error);
    });
    this.cloudClips.set(key, clip);
    return clip;
  }

  private prefetchCloud(session: number, from: number) {
    for (let i = from; i < Math.min(from + 2, this.segments.length); i++) this.getCloudClip(session, i);
  }

  private async speakCloud(seg: SpeechSegment) {
    const session = this.state.sessionId;
    const index = this.state.index;
    const token = ++this.utteranceToken;
    const key = this.cloudKey(session, index);
    const fallback = () => this.speakDevice(seg.deviceFallback ? { ...seg, ...seg.deviceFallback } : seg);

    const clip = this.getCloudClip(session, index);
    if (!clip) {
      fallback();
      return;
    }
    const startSample = this.cloudResume?.key === key ? this.cloudResume.sample : 0;
    this.cloudResume = null;

    if (!(clip.length > 0 || clip.done)) this.setState({ loading: true });
    // The clip aborts itself when the network stalls; this is a last safety net
    await Promise.race([clip.whenPlayable(), new Promise<void>(r => setTimeout(r, CLOUD_START_TIMEOUT_MS))]);
    if (token !== this.utteranceToken || session !== this.state.sessionId || this.state.status !== 'playing') return;
    if (clip.length === 0) {
      // Nothing arrived: use the device voice for this line
      this.disableCloud(session, clip.error);
      this.setState({ loading: false });
      fallback();
      return;
    }

    this.initAudio();
    const ctx = this.ctx!;
    await this.resumeAudio();
    if (token !== this.utteranceToken || this.state.status !== 'playing') return;

    this.startCloudPlayback(key, clip, startSample, token);
    if (this.state.loading) this.setState({ loading: false });
    this.prefetchCloud(session, index + 1);
  }

  /** Plays a clip from `startSample`, scheduling new audio seamlessly as it streams in. */
  private startCloudPlayback(key: string, clip: CloudClip, startSample: number, token: number) {
    this.stopCloudPlayback();
    const ctx = this.ctx!;
    const rate = clip.sampleRate;
    const play = {
      key,
      clip,
      t0: ctx.currentTime + 0.06 - startSample / rate,
      scheduled: startSample,
      sources: [] as AudioBufferSourceNode[],
      off: () => {},
    };
    const isCurrent = () => token === this.utteranceToken && this.cloudPlay === play;

    const finishIfDone = () => {
      if (!isCurrent()) return;
      const end = play.t0 + play.scheduled / rate;
      if (clip.done && play.scheduled >= clip.length && play.sources.length === 0 && ctx.currentTime >= end - 0.05) {
        this.stopCloudPlayback();
        this.cloudClips.delete(key); // free memory; replays come from the device cache
        this.onSegmentDone();
      }
    };

    const pump = () => {
      if (!isCurrent()) return;
      if (clip.length > play.scheduled) {
        const data = clip.slice(play.scheduled);
        let when = play.t0 + play.scheduled / rate;
        if (when < ctx.currentTime + 0.03) {
          // Network fell behind playback: leave a tiny gap rather than clipping
          play.t0 += ctx.currentTime + 0.08 - when;
          when = play.t0 + play.scheduled / rate;
        }
        const buffer = ctx.createBuffer(1, data.length, rate);
        buffer.copyToChannel(data, 0);
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(this.speechGain!);
        src.onended = () => {
          play.sources = play.sources.filter(x => x !== src);
          finishIfDone();
        };
        src.start(when);
        play.sources.push(src);
        play.scheduled = clip.length;
      } else {
        finishIfDone();
      }
    };

    this.cloudPlay = play;
    play.off = clip.subscribe(pump);
    pump();
  }

  private stopCloudPlayback() {
    const play = this.cloudPlay;
    if (!play) return;
    this.cloudPlay = null;
    play.off();
    for (const src of play.sources) {
      src.onended = null;
      try { src.stop(); } catch { /* not started */ }
      try { src.disconnect(); } catch { /* already disconnected */ }
    }
  }

  private disableCloud(session: number, err: unknown) {
    if (this.cloudDisabledForSession === session || session !== this.state.sessionId) return;
    this.cloudDisabledForSession = session;
    const quota = err instanceof CloudVoiceError && err.isQuota;
    console.warn('[voice] Gemini voice unavailable, using device voice:', (err as Error | null)?.message);
    this.setState({
      notice: quota
        ? 'Gemini voice limit reached for now — continuing with this device’s voice.'
        : 'Gemini voice is unavailable — continuing with this device’s voice.',
    });
  }

  private resetCloudClip() {
    this.stopCloudPlayback();
    this.cloudResume = null;
  }

  /** Remove the fallback message once the user has seen it. */
  public clearNotice() {
    if (this.state.notice) this.setState({ notice: null });
  }

  // ---------------------------------------------------------------------------
  // Convenience: short previews (journal prompts, custom affirmation test)
  // ---------------------------------------------------------------------------

  public speak(
    text: string,
    options: { onEnd?: () => void; onError?: (err: unknown) => void } = {}
  ): boolean {
    return this.play(
      splitSentences(text).map(s => ({ text: s, lang: 'en' as const, pauseAfterMs: 350 })),
      {
        owner: 'preview',
        onFinish: reason => {
          if (reason === 'error') options.onError?.(reason);
          else options.onEnd?.();
        },
      }
    );
  }

  public stopSpeech() {
    this.stop();
  }

  public isSpeechActive(): boolean {
    return this.state.status !== 'idle';
  }

  /**
   * Say a short cue ("Breathe in") with the device's English voice, outside any
   * session. Used by the Breathe dialog. Does nothing while a recitation is
   * actually speaking, so it never talks over or interrupts one.
   */
  public speakCue(text: string) {
    if (!this.speechSynth || this.state.status === 'playing') return;
    try {
      this.speechSynth.cancel(); // drop a cue that is still queued, so cues stay on the beat
      const u = new SpeechSynthesisUtterance(text);
      const voice = this.pickVoice('en');
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang;
      } else {
        u.lang = 'en-IN';
      }
      u.rate = 0.9;
      u.pitch = this.settings.style === 'vedic-chant' ? 0.94 : 1;
      u.volume = this.settings.volume;
      this.speechSynth.speak(u);
    } catch {
      /* speech unavailable */
    }
  }

  public cancelCue() {
    if (this.state.status === 'idle') this.speechSynth?.cancel();
  }
}

export const soundEngine = new SoundEngine();

// Exposed in development only, for debugging audio from the browser console
if (import.meta.env?.DEV && typeof window !== 'undefined') {
  (window as unknown as { __pranaSound: SoundEngine }).__pranaSound = soundEngine;
}
