import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X, Play, Pause, Check, Radio } from 'lucide-react';
import { Stotram, ScriptLanguage } from '../types';
import { VerseText } from './VerseText';

interface VerseReaderProps {
  stotram: Stotram;
  startIndex: number;
  scriptLang: ScriptLanguage;
  setScriptLang: (s: ScriptLanguage) => void;
  /** Verse being chanted right now (only when this stotram is the active track) */
  activeVerseIndex: number | null;
  isPlaying: boolean;
  onPlayVerse: (index: number) => void;
  onClose: () => void;
}

const SWIPE_THRESHOLD = 60;

/**
 * Full-screen, one-verse-at-a-time reader. Swipe (or use the arrows / keyboard)
 * to move between verses; going past the last verse closes it. While the
 * stotram is being chanted it follows along until the reader swipes away.
 */
export const VerseReader: React.FC<VerseReaderProps> = ({
  stotram,
  startIndex,
  scriptLang,
  setScriptLang,
  activeVerseIndex,
  isPlaying,
  onPlayVerse,
  onClose,
}) => {
  const total = stotram.verses.length;
  const [index, setIndex] = useState(Math.min(Math.max(0, startIndex), total - 1));
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  // Follow the chant only if the reader opened on the verse being chanted (or nothing is
  // chanting yet); opening another verse on purpose shouldn't jump away from it
  const [follow, setFollow] = useState(activeVerseIndex === null || activeVerseIndex === startIndex);
  const drag = useRef<{ x: number; y: number; id: number; horizontal: boolean | null } | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const isLast = index === total - 1;
  const chanting = activeVerseIndex !== null;

  const go = useCallback(
    (next: number) => {
      if (next >= total) {
        onClose(); // swiping past the final verse finishes the reading
        return;
      }
      setIndex(Math.max(0, next));
      setFollow(false);
    },
    [total, onClose]
  );

  // Follow the chant
  useEffect(() => {
    if (follow && activeVerseIndex !== null && activeVerseIndex < total) setIndex(activeVerseIndex);
  }, [activeVerseIndex, follow, total]);

  // Keyboard, scroll lock and focus
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(index + 1);
      else if (e.key === 'ArrowLeft') go(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, index, onClose]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Swipe handling (pointer events cover touch, pen and mouse)
  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, a, input')) return;
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId, horizontal: null };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (d.horizontal === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      d.horizontal = Math.abs(dx) > Math.abs(dy); // vertical moves scroll the verse instead
      if (d.horizontal) {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        setDragging(true);
      }
    }
    if (d.horizontal) {
      // Resist at the first verse
      setDragX(index === 0 && dx > 0 ? dx / 3 : dx);
    }
  };
  const endDrag = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.horizontal) return;
    setDragging(false);
    if (dragX < -SWIPE_THRESHOLD) go(index + 1);
    else if (dragX > SWIPE_THRESHOLD && index > 0) go(index - 1);
    setDragX(0);
  };

  const isThisChanting = activeVerseIndex === index;
  const title = scriptLang === 'telugu' ? stotram.teluguTitle : scriptLang === 'sanskrit' ? stotram.sanskritTitle : stotram.title;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${stotram.title} verse reader`}
      tabIndex={-1}
      className="fixed inset-0 z-50 flex flex-col bg-gradient-to-br from-amber-50 via-rose-50 to-violet-50 dark:from-stone-950 dark:via-stone-900 dark:to-stone-950 outline-none"
    >
      {/* Header */}
      <header className="shrink-0 px-4 sm:px-6 pt-4 pb-3 border-b border-white/70 dark:border-stone-800">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className={`text-base sm:text-lg font-semibold text-stone-900 dark:text-stone-50 truncate ${scriptLang === 'telugu' ? 'font-telugu' : scriptLang === 'sanskrit' ? 'font-devanagari' : 'font-serif'}`}>
              {title}
            </div>
            <div className="text-xs text-stone-600 dark:text-stone-400">
              Verse <span className="font-semibold tabular-nums">{index + 1}</span> of <span className="tabular-nums">{total}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1 p-1 bg-white/70 dark:bg-stone-800 rounded-xl" role="group" aria-label="Script">
              {([
                ['english', 'English'],
                ['telugu', 'తెలుగు'],
                ['sanskrit', 'संस्कृतम्'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setScriptLang(id)}
                  aria-pressed={scriptLang === id}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg cursor-pointer ${
                    scriptLang === id ? 'btn-sunrise text-white' : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              onClick={onClose}
              aria-label="Close verse reader"
              className="p-2 rounded-full bg-white/70 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:bg-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        {/* Mobile script switcher */}
        <div className="sm:hidden mt-3 flex items-center gap-1 p-1 bg-white/70 dark:bg-stone-800 rounded-xl w-fit" role="group" aria-label="Script">
          {([
            ['english', 'English'],
            ['telugu', 'తెలుగు'],
            ['sanskrit', 'संस्कृतम्'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setScriptLang(id)}
              aria-pressed={scriptLang === id}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg cursor-pointer ${
                scriptLang === id ? 'btn-sunrise text-white' : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {/* Progress */}
        <div className="max-w-3xl mx-auto mt-3 h-1 rounded-full bg-white/80 dark:bg-stone-800 overflow-hidden" aria-hidden="true">
          <div
            className="h-full bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 transition-[width] duration-300"
            style={{ width: `${((index + 1) / total) * 100}%` }}
          />
        </div>
      </header>

      {/* Swipeable verse track */}
      <div
        className="relative flex-1 min-h-0 overflow-hidden touch-pan-y select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div
          className={`flex h-full ${dragging ? '' : 'transition-transform duration-300 ease-out'}`}
          style={{ transform: `translateX(calc(${-index * 100}% + ${dragX}px))` }}
        >
          {stotram.verses.map((v, i) => (
            <section
              key={v.verseNumber}
              aria-hidden={i !== index}
              className="w-full shrink-0 h-full overflow-y-auto px-4 sm:px-6 py-6"
            >
              {Math.abs(i - index) <= 1 && (
                <div className="max-w-3xl mx-auto space-y-5">
                  <div className={`p-6 sm:p-8 rounded-3xl glass-card border shadow-sm ${activeVerseIndex === i ? 'border-orange-300 ring-2 ring-orange-200/80 dark:border-amber-500/60' : 'border-white/80 dark:border-stone-800'}`}>
                    {scriptLang === 'telugu' ? (
                      <VerseText text={v.telugu} script="telugu" size="lg" />
                    ) : scriptLang === 'sanskrit' ? (
                      <VerseText text={v.devanagari} script="devanagari" size="lg" />
                    ) : (
                      <VerseText text={v.transliteration} script="latin" size="lg" />
                    )}
                    {scriptLang !== 'english' && (
                      <VerseText text={v.transliteration} script="latin" size="sm" muted className="mt-4" />
                    )}
                  </div>
                  <div className="px-1">
                    <div className="text-[11px] font-semibold text-orange-700 dark:text-amber-300 uppercase tracking-wider mb-1">Meaning</div>
                    <p className="text-[15px] leading-relaxed text-stone-700 dark:text-stone-300">{v.englishMeaning}</p>
                  </div>
                </div>
              )}
            </section>
          ))}
        </div>
      </div>

      {/* Footer controls */}
      <footer className="shrink-0 px-4 sm:px-6 py-3 border-t border-white/70 dark:border-stone-800 bg-white/40 dark:bg-stone-900/60 backdrop-blur">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <button
            onClick={() => go(index - 1)}
            disabled={index === 0}
            aria-label="Previous verse"
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-sm font-medium text-stone-700 dark:text-stone-200 bg-white/80 dark:bg-stone-800 disabled:opacity-40 cursor-pointer disabled:cursor-default"
          >
            <ChevronLeft className="w-4 h-4" /> <span className="hidden sm:inline">Previous</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onPlayVerse(index)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl btn-sunrise text-white text-sm font-semibold cursor-pointer"
            >
              {isThisChanting && isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isThisChanting ? (isPlaying ? 'Pause' : 'Resume') : 'Chant this verse'}</span>
            </button>
            {chanting && !follow && (
              <button
                onClick={() => setFollow(true)}
                title="Jump to the verse being chanted"
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-orange-800 dark:text-amber-200 bg-orange-100 dark:bg-stone-800 cursor-pointer"
              >
                <Radio className="w-3.5 h-3.5" /> Follow chant
              </button>
            )}
          </div>

          <button
            onClick={() => go(index + 1)}
            aria-label={isLast ? 'Finish and close' : 'Next verse'}
            className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
              isLast ? 'btn-sunrise text-white' : 'text-stone-700 dark:text-stone-200 bg-white/80 dark:bg-stone-800'
            }`}
          >
            {isLast ? (
              <>
                <Check className="w-4 h-4" /> <span>Finish</span>
              </>
            ) : (
              <>
                <span className="hidden sm:inline">Next</span> <ChevronRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
        <p className="max-w-3xl mx-auto mt-1.5 text-center text-[11px] text-stone-500 dark:text-stone-400">
          {isLast ? 'Last verse — swipe left or tap Finish to close' : 'Swipe left or right to move between verses'}
        </p>
      </footer>
    </div>
  );
};
