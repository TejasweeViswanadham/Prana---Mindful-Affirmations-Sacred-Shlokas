import React, { useEffect, useRef, useState } from 'react';
import { Moon } from 'lucide-react';
import { useDialog } from '../hooks/useDialog';
import { formatRemaining } from './SleepTimer';

interface SleepScreenProps {
  /** null once the timer has ended (or was cancelled) */
  remainingMs: number | null;
  /** What is playing, shown very faintly */
  nowPlaying: string | null;
  /** Tap anywhere: stop playback, cancel the timer, close */
  onStop: () => void;
  /** Close without stopping (Escape), or after "Sleep well" */
  onClose: () => void;
}

type WakeLockSentinelLike = { release: () => Promise<void>; readonly released?: boolean };

/**
 * Near-black bedside screen: a large, faint countdown that slowly drifts (so
 * phone screens don't get a burned-in image), keeps the screen awake so audio
 * isn't cut off when the phone locks, and stops everything on a single tap.
 */
export const SleepScreen: React.FC<SleepScreenProps> = ({ remainingMs, nowPlaying, onStop, onClose }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [hintVisible, setHintVisible] = useState(true);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const ended = remainingMs === null;

  useDialog(ref, true, onClose); // Escape closes without stopping

  // Keep the screen on while open: some phones stop speech once they lock
  useEffect(() => {
    let lock: WakeLockSentinelLike | null = null;
    let cancelled = false;
    const request = async () => {
      try {
        const wl = (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<WakeLockSentinelLike> } }).wakeLock;
        if (!wl || document.visibilityState !== 'visible') return;
        const l = await wl.request('screen');
        if (cancelled) l.release().catch(() => undefined);
        else lock = l;
      } catch {
        /* not supported or not allowed: the screen may lock as usual */
      }
    };
    request();
    // The lock is dropped when the tab is hidden; take it again on return
    const onVisible = () => document.visibilityState === 'visible' && (!lock || lock.released) && request();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      lock?.release().catch(() => undefined);
    };
  }, []);

  // Full screen hides the browser bars (best effort; needs the opening tap)
  useEffect(() => {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen().catch(() => undefined);
    return () => {
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => undefined);
    };
  }, []);

  // Hide the hint after a few seconds; drift the text a little every minute
  useEffect(() => {
    const hint = window.setTimeout(() => setHintVisible(false), 6000);
    const drift = window.setInterval(() => {
      setOffset({ x: Math.round((Math.random() - 0.5) * 80), y: Math.round((Math.random() - 0.5) * 120) });
    }, 60_000);
    return () => {
      window.clearTimeout(hint);
      window.clearInterval(drift);
    };
  }, []);

  // Timer finished: say goodnight, then close so the phone can sleep
  useEffect(() => {
    if (!ended) return;
    const t = window.setTimeout(onClose, 6000);
    return () => window.clearTimeout(t);
  }, [ended, onClose]);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label="Sleep screen. Tap anywhere to stop."
      onClick={ended ? onClose : onStop}
      className="fixed inset-0 z-[70] bg-black text-white select-none cursor-pointer flex items-center justify-center"
      style={{ touchAction: 'manipulation' }}
    >
      <div
        className="text-center transition-transform duration-[3000ms] ease-in-out"
        style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
      >
        {ended ? (
          // Dimming sits on the outer layer so the fade-in animation can't brighten it
          <div style={{ opacity: 0.35 }}>
            <div className="space-y-3 sr-fade-in">
              <Moon className="w-8 h-8 mx-auto" />
              <div className="text-2xl font-serif">Sleep well</div>
            </div>
          </div>
        ) : (
          <div className="space-y-4" style={{ opacity: 0.32 }}>
            <Moon className="w-6 h-6 mx-auto" aria-hidden="true" />
            <div className="text-[11px] uppercase tracking-[0.3em]">Stopping in</div>
            <div className="font-light tabular-nums leading-none text-[22vw] sm:text-[9rem]" aria-live="off">
              {formatRemaining(remainingMs!)}
            </div>
            {nowPlaying && <div className="text-sm max-w-[80vw] mx-auto truncate">{nowPlaying}</div>}
          </div>
        )}
      </div>

      {!ended && (
        <div
          className="absolute bottom-10 left-0 right-0 text-center text-xs tracking-wide transition-opacity duration-1000"
          style={{ opacity: hintVisible ? 0.4 : 0 }}
        >
          Tap anywhere to stop
        </div>
      )}
    </div>
  );
};
