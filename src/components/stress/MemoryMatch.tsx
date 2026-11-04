import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { fxAudio } from '../../services/fxAudio';

const SYMBOLS = ['🪷', '🌙', '🕊️', '🌿', '🔔', '☀️', '🌊', '🍃', '⭐', '🦋', '🌸', '🪔'];
/** A gentle rising scale, one note per pair found */
const NOTES = [256, 288, 320, 341.3, 384, 426.7, 480, 512];

interface Card {
  key: number;
  symbol: string;
  matched: boolean;
}

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

let dealCount = 0;

function newDeck(pairs: number): Card[] {
  const symbols = shuffle(SYMBOLS).slice(0, pairs);
  // Fresh keys every deal so cards never animate from an old face to a new one
  const base = ++dealCount * 100;
  return shuffle([...symbols, ...symbols]).map((symbol, i) => ({ key: base + i, symbol, matched: false }));
}

/** Unhurried card-pair game: no timer, no score to beat, just gentle focus. */
export const MemoryMatch: React.FC = () => {
  const [pairs, setPairs] = useState(6);
  const [deck, setDeck] = useState<Card[]>(() => newDeck(6));
  const [open, setOpen] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const flipBackTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (flipBackTimer.current) window.clearTimeout(flipBackTimer.current);
  }, []);

  const restart = (n = pairs) => {
    if (flipBackTimer.current) window.clearTimeout(flipBackTimer.current);
    setPairs(n);
    setDeck(newDeck(n));
    setOpen([]);
    setMoves(0);
  };

  const found = deck.filter(c => c.matched).length / 2;
  const done = found === pairs;

  const flip = (idx: number) => {
    const card = deck[idx];
    if (card.matched || open.includes(idx) || open.length === 2) return;
    fxAudio.playPop(1.2);
    const nextOpen = [...open, idx];
    setOpen(nextOpen);
    if (nextOpen.length < 2) return;

    setMoves(m => m + 1);
    const [a, b] = nextOpen;
    if (deck[a].symbol === deck[b].symbol) {
      fxAudio.playBowl(NOTES[found % NOTES.length], 2.5);
      setDeck(d => d.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c)));
      setOpen([]);
    } else {
      // Leave them visible long enough to remember, then turn them back
      flipBackTimer.current = window.setTimeout(() => setOpen([]), 1100);
    }
  };

  return (
    <div className="p-6 sm:p-8 rounded-3xl glass-card border border-stone-200/80 dark:border-stone-800/80 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
            <span>🃏 Calm Memory Match</span>
            <span className="text-xs font-sans px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-800">
              Gentle Focus
            </span>
          </h2>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
            Turn over two cards at a time and find the matching pairs. No timer — each pair you find rings a softer note.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {[
            { n: 6, label: 'Easy' },
            { n: 8, label: 'Calm' },
            { n: 12, label: 'Deep' },
          ].map(({ n, label }) => (
            <button
              key={n}
              onClick={() => restart(n)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xl border cursor-pointer ${
                pairs === n
                  ? 'btn-sunrise text-white border-transparent'
                  : 'bg-white/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700'
              }`}
            >
              {label}
            </button>
          ))}
          <button
            onClick={() => restart()}
            aria-label="Shuffle and restart"
            className="p-2 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-center gap-4 text-xs text-stone-600 dark:text-stone-400">
        <span>Pairs found: <strong className="text-orange-600 dark:text-amber-400">{found} / {pairs}</strong></span>
        <span>Turns: <strong>{moves}</strong></span>
      </div>

      {done ? (
        <div className="max-w-md mx-auto text-center p-8 rounded-2xl bg-gradient-to-br from-amber-50 via-rose-50 to-violet-50 dark:from-stone-900 dark:to-stone-900 border border-orange-200/60 dark:border-stone-700 space-y-3 sr-pop-in">
          <div className="text-4xl">🪷</div>
          <div className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100">All pairs found</div>
          <p className="text-xs text-stone-600 dark:text-stone-400">
            {moves} turns. Take one slow breath before you play again.
          </p>
          <button onClick={() => restart()} className="px-4 py-2 text-xs font-semibold rounded-xl btn-sunrise text-white cursor-pointer">
            Play again
          </button>
        </div>
      ) : (
        <div
          className={`grid gap-2 sm:gap-3 mx-auto ${
            pairs === 12 ? 'grid-cols-4 sm:grid-cols-6 max-w-2xl' : 'grid-cols-4 max-w-md'
          }`}
        >
          {deck.map((card, idx) => {
            const faceUp = card.matched || open.includes(idx);
            return (
              <button
                key={card.key}
                onClick={() => flip(idx)}
                aria-label={faceUp ? card.symbol : 'Hidden card'}
                className="aspect-[3/4] cursor-pointer"
                style={{ perspective: '600px' }}
              >
                <div
                  className="relative w-full h-full transition-transform duration-500"
                  style={{ transformStyle: 'preserve-3d', transform: faceUp ? 'rotateY(180deg)' : 'none' }}
                >
                  <div
                    className="absolute inset-0 rounded-xl bg-gradient-to-br from-amber-300 via-orange-300 to-rose-300 dark:from-stone-700 dark:to-stone-800 border-2 border-white/80 dark:border-stone-600 shadow-md flex items-center justify-center"
                    style={{ backfaceVisibility: 'hidden' }}
                  >
                    <span className="text-white/80 text-xl">ॐ</span>
                  </div>
                  <div
                    className={`absolute inset-0 rounded-xl border-2 shadow-md flex items-center justify-center text-3xl sm:text-4xl ${
                      card.matched
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700'
                        : 'bg-white dark:bg-stone-900 border-orange-200 dark:border-stone-600'
                    }`}
                    style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                  >
                    {card.symbol}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
