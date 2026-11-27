import React, { useEffect, useRef, useState } from 'react';
import { 
  Play, 
  Pause, 
  Heart, 
  RotateCcw, 
  Bell, 
  Headphones, 
  Sparkles,
  Crown,
  Flame,
  Shield,
  Sun,
  Coins,
  BookOpen,
  BookOpenText,
  ChevronDown,
} from 'lucide-react';
import { Stotram, StotramVerse, ScriptLanguage } from '../types';
import { soundEngine } from '../services/soundEngine';
import { StotramRecordingCard } from './StotramRecordingCard';
import { VerseText } from './VerseText';
import { StotramSidebar } from './StotramSidebar';
import { VerseReader } from './VerseReader';

/** Verses shown inline before "Show all"; the verse reader shows every verse. */
const INLINE_VERSES = 3;

interface StotrasViewProps {
  stotras: Stotram[];
  currentTrackId: string | null;
  isPlaying: boolean;
  isPaused: boolean;
  activeVerseIndex: number | null;
  onPlayStotram: (item: Stotram, verseIndex?: number) => void;
  onToggleFavorite: (id: string) => void;
  currentRepetition: number;
  targetRepetitions: number;
  onIncrementRepetition: () => void;
  onSetTargetRepetitions: (count: number) => void;
  onResetMala: () => void;
  /** Tells the app which stotram is on screen, so an idle player bar can follow it */
  onBrowse?: (item: Stotram) => void;
}

export const StotrasView: React.FC<StotrasViewProps> = ({
  stotras,
  currentTrackId,
  isPlaying,
  isPaused,
  activeVerseIndex,
  onPlayStotram,
  onToggleFavorite,
  currentRepetition,
  targetRepetitions,
  onIncrementRepetition,
  onSetTargetRepetitions,
  onResetMala,
  onBrowse,
}) => {
  const [selectedStotramId, setSelectedStotramId] = useState<string>(stotras[0]?.id || '');
  const [scriptLang, setScriptLang] = useState<ScriptLanguage>('english');
  const [showAllVerses, setShowAllVerses] = useState(false);
  /** Verse index the reader opens at; null = reader closed */
  const [readerStart, setReaderStart] = useState<number | null>(null);
  const mainRef = useRef<HTMLElement>(null);

  const activeStotram = stotras.find(s => s.id === selectedStotramId) || stotras[0];
  useEffect(() => {
    if (activeStotram) onBrowse?.(activeStotram);
  }, [activeStotram?.id]);
  const isSelectedActive = currentTrackId === activeStotram?.id && (isPlaying || isPaused);
  const isSelectedPlaying = isSelectedActive && isPlaying;

  const selectStotram = (id: string) => {
    if (id === selectedStotramId) return;
    setSelectedStotramId(id);
    setShowAllVerses(false);
    // Bring the newly chosen stotram into view (matters on phones where the menu is a top strip)
    requestAnimationFrame(() => {
      const top = mainRef.current?.getBoundingClientRect().top ?? 0;
      if (top < 0 || top > window.innerHeight * 0.6) mainRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const playingId = isPlaying || isPaused ? currentTrackId : null;
  const totalVerses = activeStotram?.verses.length ?? 0;
  // While this stotram is being chanted, show every verse so the highlight can follow along
  const versesExpanded = showAllVerses || isSelectedActive || totalVerses <= INLINE_VERSES + 1;

  const progressPercent = Math.min(100, Math.round((currentRepetition / targetRepetitions) * 100));

  // Keep the verse being chanted in view so the listener can read along
  useEffect(() => {
    if (!isPlaying || activeVerseIndex === null || readerStart !== null) return;
    document.querySelector('article[aria-current="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeVerseIndex, isPlaying, readerStart]);

  const getCategoryBadge = (cat: Stotram['category']) => {
    switch (cat) {
      case 'abundance':
        return { label: 'Wealth & Gold', icon: <Coins className="w-3.5 h-3.5" /> };
      case 'protection':
        return { label: 'Protection', icon: <Shield className="w-3.5 h-3.5" /> };
      case 'beauty':
        return { label: 'Beauty & Grace', icon: <Sparkles className="w-3.5 h-3.5" /> };
      case 'vitality':
        return { label: 'Vitality & Courage', icon: <Sun className="w-3.5 h-3.5" /> };
      case 'peace':
        return { label: 'Peace & Devotion', icon: <Crown className="w-3.5 h-3.5" /> };
      default:
        return { label: 'Sacred Hymn', icon: <Crown className="w-3.5 h-3.5" /> };
    }
  };

  return (
    <div className="space-y-6 pb-28">
      {/* Header Banner: Auspicious Vedic Stotram Sanctuary */}
      <section className="relative overflow-hidden rounded-3xl border border-stone-200/90 dark:border-stone-800/80 glass-card shadow-xs transition-colors">
        <div className="p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-stone-600 dark:text-stone-400 tracking-wider uppercase">
                <Crown className="w-4 h-4 text-amber-500" />
                <span>Maha Stotras, Kavachas &amp; Hymns</span>
              </div>
              <h1 className="mt-2 text-3xl sm:text-4xl font-serif font-medium tracking-tight text-stone-900 dark:text-stone-50 text-balance leading-tight">
                Grand Sacred Stotrams for Abundance, Beauty &amp; Protection
              </h1>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed max-w-2xl">
                Choose a stotram from the menu, chant along, or open the verse reader to read one verse at a time.
              </p>
            </div>

            {/* Script Language Switcher: English | Telugu | Sanskrit */}
            <div className="flex flex-col sm:items-end gap-2 shrink-0">
              <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Select Display Script
              </span>
              <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-100 dark:bg-stone-800 rounded-xl">
                <button
                  onClick={() => setScriptLang('english')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    scriptLang === 'english'
                      ? 'btn-sunrise shadow-xs text-white'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                  }`}
                >
                  English
                </button>
                <button
                  onClick={() => setScriptLang('telugu')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    scriptLang === 'telugu'
                      ? 'btn-sunrise shadow-xs text-white'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                  }`}
                >
                  తెలుగు (Telugu)
                </button>
                <button
                  onClick={() => setScriptLang('sanskrit')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    scriptLang === 'sanskrit'
                      ? 'btn-sunrise shadow-xs text-white'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                  }`}
                >
                  संस्कृतम्
                </button>
              </div>
            </div>
          </div>

        </div>
      </section>

      <div className="lg:grid lg:grid-cols-[290px_minmax(0,1fr)] lg:gap-6 space-y-6 lg:space-y-0">
      <StotramSidebar
        stotras={stotras}
        selectedId={activeStotram?.id ?? ''}
        onSelect={selectStotram}
        scriptLang={scriptLang}
        playingId={playingId}
      />

      {/* Main Focus: Active Stotram Sanctuary Section */}
      {activeStotram && (
        <section ref={mainRef} className="scroll-mt-44 lg:scroll-mt-24 glass-card border border-stone-200/90 dark:border-stone-800/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-8 transition-all min-w-0">
          {/* Header Row */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-stone-200/80 dark:border-stone-800/80 pb-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border border-stone-200 dark:border-stone-700 inline-flex items-center gap-1.5">
                  {getCategoryBadge(activeStotram.category).icon}
                  <span>{getCategoryBadge(activeStotram.category).label}</span>
                </span>
                <span className="text-xs text-stone-500">
                  {activeStotram.verses.length} Verses
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-serif font-medium text-stone-900 dark:text-stone-50">
                {scriptLang === 'telugu' ? activeStotram.teluguTitle : activeStotram.title}
              </h2>
              <div className="text-xs text-stone-600 dark:text-stone-400">
                Composed by <strong>{activeStotram.author}</strong> · Dedicated to <strong>{activeStotram.deity}</strong>
              </div>
            </div>

            {/* Top Action Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => onPlayStotram(activeStotram)}
                className={`inline-flex items-center gap-2 px-6 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                  isSelectedPlaying
                    ? 'btn-sunrise shadow-sm text-white'
                    : 'btn-sunrise shadow-xs text-white'
                }`}
              >
                {isSelectedPlaying ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>Pause Chanting</span>
                  </>
                ) : isSelectedActive ? (
                  <>
                    <Play className="w-4 h-4" />
                    <span>Resume Chanting</span>
                  </>
                ) : (
                  <>
                    <Headphones className="w-4 h-4" />
                    <span>Chant Full Stotram Aloud</span>
                  </>
                )}
              </button>

              <button
                onClick={() => soundEngine.ringBell()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-stone-700 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 border border-stone-200 dark:border-stone-700 rounded-xl transition-colors cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5 text-stone-500" />
                <span>Ring Bell</span>
              </button>

              <button
                onClick={() => onToggleFavorite(activeStotram.id)}
                title={activeStotram.isFavorite ? 'Remove from favourites' : 'Save to favourites'}
                className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                  activeStotram.isFavorite
                    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-900 text-rose-600 dark:text-rose-400'
                    : 'bg-white dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-500 hover:text-stone-900 dark:hover:text-stone-200'
                }`}
              >
                <Heart className={`w-4 h-4 ${activeStotram.isFavorite ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>

          {/* Spiritual Significance & Phalashruti (Fruit of recitation) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-50 to-violet-50 dark:from-stone-800/50 dark:to-stone-800/50 border border-violet-200/70 dark:border-stone-700/60 space-y-1">
              <div className="text-xs font-semibold text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-stone-500" />
                <span>Divine Context &amp; Sacred Origin</span>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                {activeStotram.significance}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-rose-50 dark:from-stone-800/50 dark:to-stone-800/50 border border-amber-200/70 dark:border-stone-700/60 space-y-1">
              <div className="text-xs font-semibold text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-stone-500" />
                <span>Phalashruti (Manifestation Blessings)</span>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                {activeStotram.benefit}
              </p>
            </div>
          </div>

          {/* Sung full-length recording (YouTube) + links to music apps */}
          <StotramRecordingCard key={activeStotram.id} stotramId={activeStotram.id} title={activeStotram.title} />

          {/* Recitation Counter & Presets */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-stone-50/80 dark:bg-stone-850 border border-stone-200 dark:border-stone-700/80">
            <div className="flex items-center gap-3">
              <div className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                Recitation Count:
              </div>
              <button
                onClick={onIncrementRepetition}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-stone-900 dark:text-stone-100 bg-white dark:bg-stone-900 rounded-lg border border-stone-300 dark:border-stone-700 shadow-xs cursor-pointer"
              >
                <span className="font-mono tabular-nums">{currentRepetition}</span>
                <span className="text-stone-400">/</span>
                <span className="font-mono tabular-nums">{targetRepetitions}</span>
              </button>
              <span className="text-xs text-stone-500">
                ({progressPercent}% complete)
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="text-xs text-stone-500">Presets:</div>
              {[1, 3, 11, 21].map(cnt => (
                <button
                  key={cnt}
                  onClick={() => onSetTargetRepetitions(cnt)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    targetRepetitions === cnt
                      ? 'btn-sunrise border-transparent shadow-xs text-white'
                      : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                  }`}
                >
                  {cnt}x
                </button>
              ))}

              <button
                onClick={onResetMala}
                className="p-1.5 text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 rounded cursor-pointer"
                title="Reset counter"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Verses Container */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 uppercase tracking-wider">
                  Full Hymn Verses ({totalVerses})
                </h3>
                <span className="text-xs text-stone-500">Tap a verse number to open it in the reader</span>
              </div>
              <button
                onClick={() => setReaderStart(isSelectedActive && activeVerseIndex !== null ? activeVerseIndex : 0)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl btn-sunrise text-white text-xs font-semibold shadow-sm cursor-pointer"
              >
                <BookOpenText className="w-4 h-4" />
                <span>Read verse by verse</span>
              </button>
            </div>

            <div className="space-y-4">
              {(versesExpanded ? activeStotram.verses : activeStotram.verses.slice(0, INLINE_VERSES)).map((verse, vIdx) => {
                const isVerseActive = isSelectedActive && activeVerseIndex === vIdx;
                return (
                <article
                  key={verse.verseNumber}
                  aria-current={isVerseActive ? 'true' : undefined}
                  className={`p-6 rounded-2xl border space-y-3 transition-all ${
                    isVerseActive
                      ? 'bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 dark:from-stone-800 dark:to-stone-800 border-orange-300 dark:border-amber-500/60 ring-2 ring-orange-200/80 dark:ring-amber-500/30 shadow-md'
                      : 'bg-white/60 dark:bg-stone-800/40 border-stone-200/80 dark:border-stone-700/70 hover:border-orange-200 dark:hover:border-stone-600'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-stone-500 pb-2 border-b border-stone-200/60 dark:border-stone-700/60">
                    <button
                      onClick={() => setReaderStart(vIdx)}
                      title="Open in verse reader"
                      className={`font-semibold font-mono hover:underline cursor-pointer ${isVerseActive ? 'text-orange-700 dark:text-amber-300' : 'text-stone-700 dark:text-stone-300'}`}
                    >
                      {isVerseActive && isPlaying ? '▶ ' : ''}Verse {verse.verseNumber}
                    </button>

                    <button
                      onClick={() => onPlayStotram(activeStotram, vIdx)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                        isVerseActive
                          ? 'btn-sunrise text-white border-transparent'
                          : 'text-orange-800 dark:text-stone-300 bg-orange-50 dark:bg-stone-800 border-orange-200 dark:border-stone-700 hover:bg-orange-100 dark:hover:bg-stone-700'
                      }`}
                    >
                      {isVerseActive && isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      <span>{isVerseActive ? (isPlaying ? 'Pause' : 'Resume') : 'Chant Verse'}</span>
                    </button>
                  </div>

                  {/* Sacred Verse Text based on Script */}
                  {scriptLang === 'telugu' ? (
                    <VerseText text={verse.telugu} script="telugu" />
                  ) : scriptLang === 'english' ? (
                    <VerseText text={verse.transliteration} script="latin" />
                  ) : (
                    <VerseText text={verse.devanagari} script="devanagari" />
                  )}

                  {/* Secondary Script view */}
                  {scriptLang === 'english' && (
                    <VerseText text={verse.telugu} script="telugu" size="sm" muted className="pt-1" />
                  )}

                  {scriptLang === 'telugu' && (
                    <VerseText text={verse.transliteration} script="latin" size="sm" muted className="pt-1" />
                  )}

                  {/* English Translation */}
                  <div className="pt-2 border-t border-stone-200/60 dark:border-stone-700/60 space-y-1">
                    <div className="text-[10px] font-semibold text-stone-500 uppercase tracking-wider">
                      English Translation:
                    </div>
                    <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                      {verse.englishMeaning}
                    </p>
                  </div>
                </article>
                );
              })}
            </div>

            {!versesExpanded && (
              <button
                onClick={() => setShowAllVerses(true)}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl border border-dashed border-orange-300 dark:border-stone-700 text-sm font-semibold text-orange-800 dark:text-amber-200 bg-orange-50/60 dark:bg-stone-800/40 hover:bg-orange-50 cursor-pointer"
              >
                <ChevronDown className="w-4 h-4" />
                Show all {totalVerses} verses
              </button>
            )}
          </div>
        </section>
      )}
      </div>

      {readerStart !== null && activeStotram && (
        <VerseReader
          stotram={activeStotram}
          startIndex={readerStart}
          scriptLang={scriptLang}
          setScriptLang={setScriptLang}
          activeVerseIndex={isSelectedActive ? activeVerseIndex : null}
          isPlaying={isSelectedPlaying}
          onPlayVerse={i => onPlayStotram(activeStotram, i)}
          onClose={() => setReaderStart(null)}
        />
      )}

    </div>
  );
};
