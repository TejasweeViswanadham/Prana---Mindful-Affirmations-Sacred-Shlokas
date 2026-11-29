/**
 * Lock-screen, notification and headset controls for recitations.
 *
 * Phones only show media controls (and keep a page's audio running with the screen
 * off) while an <audio> element is playing. Our speech comes from Web Audio and
 * speechSynthesis, which do not count, so a silent clip loops on a hidden <audio>
 * element for as long as a recitation is playing or paused. The Media Session API
 * then supplies the title and routes play / pause / next / previous / stop back to
 * the app.
 *
 * The silent clip starts from the soundEngine state change, which happens inside
 * the user's tap on Play, so autoplay rules (iOS in particular) allow it.
 */
import { soundEngine, PlaybackState } from './soundEngine';

export interface MediaInfo {
  title: string;
  artist: string;
}

export interface MediaHandlers {
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onNext?: () => void;
  onPrev?: () => void;
}

const hasMediaSession = typeof navigator !== 'undefined' && 'mediaSession' in navigator;

let audio: HTMLAudioElement | null = null;
let silentUrl: string | null = null;
let handlers: MediaHandlers | null = null;

/**
 * 10 seconds of 8-bit silence. Chrome hides media controls for clips under ~5 seconds,
 * so the clip is long enough to count as "real" media; it loops forever.
 */
function silentClipUrl(): string {
  if (silentUrl) return silentUrl;
  const rate = 8000;
  const samples = rate * 10;
  const buf = new ArrayBuffer(44 + samples);
  const v = new DataView(buf);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF');
  v.setUint32(4, 36 + samples, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, rate, true);
  v.setUint32(28, rate, true); // byte rate
  v.setUint16(32, 1, true); // block align
  v.setUint16(34, 8, true); // bits per sample
  str(36, 'data');
  v.setUint32(40, samples, true);
  new Uint8Array(buf, 44).fill(128); // 8-bit PCM silence is the midpoint
  silentUrl = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  return silentUrl;
}

function element(): HTMLAudioElement {
  if (audio) return audio;
  audio = new Audio();
  audio.loop = true;
  audio.preload = 'auto';
  audio.setAttribute('playsinline', '');
  audio.src = silentClipUrl();
  // Paused by the system (headphones unplugged, a phone call, another app's audio):
  // pause the recitation too, so the two stay in step
  // ('pause' fires a moment later: if we paused it ourselves the engine is already paused,
  // and if a new recitation restarted it the element is playing again; both are ignored.)
  audio.addEventListener('pause', () => {
    const s = soundEngine.getState();
    if (audio?.paused && s.status === 'playing' && s.owner === 'main') {
      handlers?.onPause();
    }
  });
  return audio;
}

function startKeepAlive() {
  const el = element();
  if (!el.paused) return;
  el.play().catch(() => {
    /* blocked (no user gesture yet): the recitation still plays, just without lock-screen controls */
  });
}

function pauseKeepAlive() {
  if (audio && !audio.paused) audio.pause();
}

function stopKeepAlive() {
  pauseKeepAlive();
  if (audio) audio.currentTime = 0;
}

function setPlaybackState(state: MediaSessionPlaybackState) {
  if (!hasMediaSession) return;
  try {
    navigator.mediaSession.playbackState = state;
  } catch {
    /* older browsers */
  }
}

function syncWithEngine(s: PlaybackState) {
  // Short previews (voice samples) do not take over the lock screen
  if (s.owner !== 'main' || s.status === 'idle') {
    stopKeepAlive();
    setPlaybackState('none');
    if (hasMediaSession && s.status === 'idle') navigator.mediaSession.metadata = null;
    return;
  }
  if (s.status === 'playing') {
    startKeepAlive();
    setPlaybackState('playing');
  } else {
    pauseKeepAlive();
    setPlaybackState('paused');
  }
}

if (typeof window !== 'undefined') {
  soundEngine.subscribe(syncWithEngine);
}

function setAction(action: MediaSessionAction, fn: (() => void) | undefined) {
  try {
    navigator.mediaSession.setActionHandler(action, fn ? () => fn() : null);
  } catch {
    /* action not supported by this browser */
  }
}

/** Title shown on the lock screen / notification, and what its buttons do. */
export function updateMediaSession(info: MediaInfo | null, next: MediaHandlers) {
  handlers = next;
  if (!hasMediaSession) return;
  const state = soundEngine.getState();
  if (info && state.owner === 'main' && state.status !== 'idle') {
    const current = navigator.mediaSession.metadata;
    if (!current || current.title !== info.title || current.artist !== info.artist) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: info.title,
        artist: info.artist,
        album: 'Prana Sanctuary',
        artwork: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      });
    }
  }
  setAction('play', next.onPlay);
  setAction('pause', next.onPause);
  setAction('stop', next.onStop);
  setAction('nexttrack', next.onNext);
  setAction('previoustrack', next.onPrev);
}
