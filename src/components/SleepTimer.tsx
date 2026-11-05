import React, { useEffect, useRef, useState } from 'react';
import { Moon, X, Plus, Repeat, MonitorDot } from 'lucide-react';

interface SleepTimerProps {
  /** null when no timer is running */
  remainingMs: number | null;
  lastMinutes: number;
  repeat: boolean;
  setRepeat: (on: boolean) => void;
  onStart: (minutes: number) => void;
  onExtend: (minutes: number) => void;
  onCancel: () => void;
  /** Open the dark bedside screen */
  onOpenSleepScreen: () => void;
  /** Open the sleep screen automatically when a timer starts */
  dimOnStart: boolean;
  setDimOnStart: (on: boolean) => void;
}

const PRESETS = [5, 10, 15, 20, 30, 45, 60, 90];

export function formatRemaining(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** Moon button in the player bar: choose how long to listen, then everything stops by itself. */
export const SleepTimer: React.FC<SleepTimerProps> = ({
  remainingMs,
  lastMinutes,
  repeat,
  setRepeat,
  onStart,
  onExtend,
  onCancel,
  onOpenSleepScreen,
  dimOnStart,
  setDimOnStart,
}) => {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState<string>(String(lastMinutes));
  const rootRef = useRef<HTMLDivElement>(null);
  const active = remainingMs !== null;

  // Close when clicking elsewhere or pressing Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const start = (minutes: number) => {
    onStart(minutes);
    setOpen(false);
    if (dimOnStart) onOpenSleepScreen();
  };

  const customMinutes = parseInt(custom, 10);
  const customValid = Number.isFinite(customMinutes) && customMinutes >= 1 && customMinutes <= 600;

  return (
    <div ref={rootRef} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={active ? `Sleep timer: ${formatRemaining(remainingMs!)} left` : 'Set sleep timer'}
        title={active ? 'Sleep timer running' : 'Sleep timer: stop playing after a while'}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
          active
            ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-200 border-indigo-300 dark:border-indigo-700'
            : 'text-stone-700 dark:text-stone-300 bg-white/70 dark:bg-stone-800/60 hover:bg-white dark:hover:bg-stone-700/60 border-orange-200/60 dark:border-stone-700'
        }`}
      >
        <Moon className={`w-3.5 h-3.5 ${active ? 'fill-current' : 'text-indigo-500 dark:text-indigo-300'}`} />
        {active ? (
          <span className="font-mono tabular-nums">{formatRemaining(remainingMs!)}</span>
        ) : (
          <span className="hidden md:inline">Sleep</span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Sleep timer"
          className="absolute bottom-full right-0 mb-3 w-72 max-w-[calc(100vw-2rem)] p-4 rounded-2xl border border-white/80 dark:border-stone-700 bg-white/95 dark:bg-stone-900/95 backdrop-blur-xl shadow-xl space-y-3 z-40"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                <Moon className="w-4 h-4 text-indigo-500" /> Sleep timer
              </div>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                Voice and music fade out by themselves when time is up.
              </p>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {active && (
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
              <div>
                <div className="text-[10px] uppercase tracking-wider font-semibold text-indigo-700 dark:text-indigo-300">Stops in</div>
                <div className="font-mono tabular-nums text-lg font-semibold text-indigo-900 dark:text-indigo-100">
                  {formatRemaining(remainingMs!)}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    setOpen(false);
                    onOpenSleepScreen();
                  }}
                  title="Dark bedside screen"
                  className="flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <MonitorDot className="w-3 h-3" />
                  Dim
                </button>
                <button
                  onClick={() => onExtend(5)}
                  className="flex items-center gap-0.5 px-2 py-1 text-[11px] font-semibold rounded-lg bg-white dark:bg-stone-800 border border-indigo-200 dark:border-indigo-700 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />5 min
                </button>
                <button
                  onClick={() => {
                    onCancel();
                    setOpen(false);
                  }}
                  className="px-2 py-1 text-[11px] font-semibold rounded-lg text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                >
                  Turn off
                </button>
              </div>
            </div>
          )}

          <div>
            <div className="text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
              {active ? 'Restart with' : 'Listen for'}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {PRESETS.map(m => (
                <button
                  key={m}
                  onClick={() => start(m)}
                  className="py-1.5 text-xs rounded-lg border border-stone-200 dark:border-stone-700 bg-white/70 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:border-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer"
                >
                  {m < 60 ? `${m}m` : m === 60 ? '1h' : '1½h'}
                </button>
              ))}
            </div>
          </div>

          <form
            className="flex items-center gap-2"
            onSubmit={e => {
              e.preventDefault();
              if (customValid) start(customMinutes);
            }}
          >
            <label htmlFor="sleep-custom" className="text-xs text-stone-600 dark:text-stone-400 shrink-0">
              Custom
            </label>
            <input
              id="sleep-custom"
              type="number"
              inputMode="numeric"
              min={1}
              max={600}
              value={custom}
              onChange={e => setCustom(e.target.value)}
              className="w-16 text-xs rounded-lg border border-stone-200 dark:border-stone-700 bg-white/80 dark:bg-stone-900 px-2 py-1.5 text-stone-800 dark:text-stone-200"
            />
            <span className="text-xs text-stone-500">min</span>
            <button
              type="submit"
              disabled={!customValid}
              className="ml-auto px-3 py-1.5 text-xs font-semibold rounded-lg btn-sunrise text-white disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Start
            </button>
          </form>

          <label className="flex items-start gap-2 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={repeat}
              onChange={e => setRepeat(e.target.checked)}
              className="mt-0.5 accent-indigo-500"
            />
            <span className="text-[11px] leading-snug text-stone-600 dark:text-stone-400">
              <span className="font-semibold text-stone-700 dark:text-stone-300 inline-flex items-center gap-1">
                <Repeat className="w-3 h-3" /> Keep repeating until the timer ends
              </span>
              <br />
              Otherwise playback may finish earlier on its own.
            </span>
          </label>

          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={dimOnStart}
              onChange={e => setDimOnStart(e.target.checked)}
              className="mt-0.5 accent-indigo-500"
            />
            <span className="text-[11px] leading-snug text-stone-600 dark:text-stone-400">
              <span className="font-semibold text-stone-700 dark:text-stone-300 inline-flex items-center gap-1">
                <MonitorDot className="w-3 h-3" /> Dim the screen when the timer starts
              </span>
              <br />
              A dark bedside screen with a big countdown. Tap anywhere to stop.
            </span>
          </label>
        </div>
      )}
    </div>
  );
};
