import React, { useEffect, useRef, useState } from 'react';
import { fxAudio } from '../../services/fxAudio';

interface Lantern {
  id: number;
  text: string;
  /** Horizontal start, % of the sky */
  left: number;
  /** Sideways drift in px while rising */
  drift: number;
  hue: string;
}

const HUES = [
  'from-amber-200 via-orange-300 to-rose-400',
  'from-yellow-200 via-amber-300 to-orange-400',
  'from-rose-200 via-orange-300 to-amber-400',
];

const RISE_MS = 9000;

const STARS = Array.from({ length: 40 }, (_, i) => ({
  left: (i * 37) % 100,
  top: (i * 53) % 70,
  size: i % 5 === 0 ? 2 : 1,
}));

/** Write a worry, release it, and watch it drift up into the night sky. Nothing is saved. */
export const WorryLanterns: React.FC = () => {
  const [text, setText] = useState('');
  const [lanterns, setLanterns] = useState<Lantern[]>([]);
  const [released, setReleased] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(t => window.clearTimeout(t)), []);

  const release = (e?: React.FormEvent) => {
    e?.preventDefault();
    const worry = text.trim();
    if (!worry) return;
    const id = Date.now() + Math.random();
    setLanterns(l => [
      ...l,
      {
        id,
        text: worry,
        left: 15 + Math.random() * 70,
        drift: (Math.random() - 0.5) * 120,
        hue: HUES[Math.floor(Math.random() * HUES.length)],
      },
    ]);
    setText('');
    setReleased(n => n + 1);
    fxAudio.playBowl(341.3, 4);
    timers.current.push(window.setTimeout(() => setLanterns(l => l.filter(x => x.id !== id)), RISE_MS + 200));
  };

  return (
    <div className="p-6 sm:p-8 rounded-3xl glass-card border border-stone-200/80 dark:border-stone-800/80 space-y-6">
      <div>
        <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
          <span>🏮 Worry Lanterns</span>
          <span className="text-xs font-sans px-2.5 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950/60 text-orange-800 dark:text-orange-200 border border-orange-200 dark:border-orange-800">
            Let It Float Away
          </span>
        </h2>
        <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
          Write down what is weighing on you, release it, and watch the lantern carry it away. Nothing you write is saved or sent anywhere.
        </p>
      </div>

      {/* Night sky */}
      <div className="relative h-80 sm:h-96 rounded-2xl overflow-hidden bg-gradient-to-b from-indigo-950 via-violet-900 to-orange-300 dark:to-orange-900 border border-indigo-900/40 shadow-inner">
        {STARS.map((s, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-white/80 animate-pulse"
            style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, animationDelay: `${(i % 7) * 0.4}s` }}
          />
        ))}
        {/* Distant hills */}
        <div className="absolute bottom-0 inset-x-0 h-14 bg-indigo-950/80 rounded-t-[50%]" />

        {lanterns.map(l => (
          <div
            key={l.id}
            className="absolute bottom-6 sr-lantern-rise pointer-events-none"
            style={{ left: `${l.left}%`, ['--drift' as string]: `${l.drift}px`, animationDuration: `${RISE_MS}ms` }}
          >
            <div className="-translate-x-1/2 flex flex-col items-center">
              <div
                className={`w-20 sm:w-24 min-h-24 px-2 py-3 rounded-t-[45%] rounded-b-xl bg-gradient-to-b ${l.hue} shadow-[0_0_30px_10px_rgba(251,146,60,0.45)] flex items-center justify-center text-center`}
              >
                <span className="text-[10px] leading-tight font-semibold text-orange-950/80 break-words line-clamp-5">{l.text}</span>
              </div>
              <div className="w-3 h-2 bg-amber-200 rounded-b-sm shadow-[0_0_12px_4px_rgba(253,224,71,0.8)]" />
            </div>
          </div>
        ))}

        {lanterns.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-indigo-100/80 italic px-6 text-center">
            The sky is quiet. Write a worry below to send up a lantern.
          </div>
        )}
      </div>

      <form onSubmit={release} className="flex flex-col sm:flex-row gap-2 max-w-2xl mx-auto">
        <label htmlFor="worry-text" className="sr-only">Your worry</label>
        <input
          id="worry-text"
          value={text}
          onChange={e => setText(e.target.value)}
          maxLength={120}
          placeholder="e.g. the presentation tomorrow…"
          autoComplete="off"
          className="flex-1 text-sm rounded-xl border border-stone-200 dark:border-stone-700 bg-white/90 dark:bg-stone-900 px-3 py-2.5 text-stone-800 dark:text-stone-200"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className="px-5 py-2.5 text-sm font-semibold rounded-xl btn-sunrise text-white disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          Release 🏮
        </button>
      </form>

      {released > 0 && (
        <p className="text-center text-xs text-stone-600 dark:text-stone-400">
          {released === 1 ? 'One worry released.' : `${released} worries released.`} Breathe out slowly as each one rises.
        </p>
      )}
    </div>
  );
};
