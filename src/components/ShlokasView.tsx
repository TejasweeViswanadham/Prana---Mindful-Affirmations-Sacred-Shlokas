import React, { useState } from 'react';
import { 
  Play, 
  Pause, 
  Heart, 
  RotateCcw, 
  Bell, 
  Headphones, 
  Sparkles,
  Sun,
  Flame
} from 'lucide-react';
import { Shloka, ScriptLanguage } from '../types';
import { soundEngine } from '../services/soundEngine';

interface ShlokasViewProps {
  shlokas: Shloka[];
  currentTrackId: string | null;
  isPlaying: boolean;
  isPaused: boolean;
  onPlayShloka: (item: Shloka) => void;
  onToggleFavorite: (id: string) => void;
  currentRepetition: number;
  targetRepetitions: number;
  onIncrementRepetition: () => void;
  onSetTargetRepetitions: (count: number) => void;
  onResetMala: () => void;
}

export const ShlokasView: React.FC<ShlokasViewProps> = ({
  shlokas,
  currentTrackId,
  isPlaying,
  isPaused,
  onPlayShloka,
  onToggleFavorite,
  currentRepetition,
  targetRepetitions,
  onIncrementRepetition,
  onSetTargetRepetitions,
  onResetMala,
}) => {
  const [selectedShlokaId, setSelectedShlokaId] = useState<string>(shlokas[0]?.id || '');
  const [scriptLang, setScriptLang] = useState<ScriptLanguage>('english');

  const activeShloka = shlokas.find(s => s.id === selectedShlokaId) || shlokas[0];
  const isSelectedActive = currentTrackId === activeShloka?.id && (isPlaying || isPaused);
  const isSelectedPlaying = isSelectedActive && isPlaying;

  const progressPercent = Math.min(100, Math.round((currentRepetition / targetRepetitions) * 100));

  return (
    <div className="space-y-10 pb-28">
      {/* Header Banner with Auspicious Tranquil Resonance */}
      <section className="relative overflow-hidden rounded-3xl border border-stone-200/90 dark:border-stone-800/80 glass-card shadow-xs transition-colors">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[360px]">
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-stone-600 dark:text-stone-400 tracking-wider uppercase">
                <Sun className="w-4 h-4 text-amber-500 animate-spin" style={{ animationDuration: '16s' }} />
                <span>Sacred Vedic Chants, Prosperity &amp; Auspicious Peace</span>
              </div>
              <h1 className="mt-3 text-3xl sm:text-4xl font-serif font-medium tracking-tight text-stone-900 dark:text-stone-50 text-balance leading-tight">
                Ancient Mantras for Karmic Harmony, Beauty &amp; Wealth
              </h1>
              <p className="mt-4 text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed max-w-xl">
                Experience authentic Vedic vibrations in Sanskrit script, English transliteration, and spiritual essence. Includes the morning dawn Karadarshanam, Mahalakshmi abundance invocation, and healing Maha Mrityunjaya mantra.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                onClick={() => onPlayShloka(activeShloka)}
                className="inline-flex items-center gap-2 px-6 py-3 text-xs font-semibold btn-sunrise rounded-xl shadow-sm transition-all cursor-pointer text-white"
              >
                {isSelectedPlaying ? <Pause className="w-4 h-4" /> : <Headphones className="w-4 h-4" />}
                <span>{isSelectedPlaying ? 'Pause Chanting' : isSelectedActive ? 'Resume Chanting' : 'Chant Selected Shloka'}</span>
              </button>

              <button
                onClick={() => soundEngine.ringBell()}
                className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold text-stone-800 dark:text-stone-200 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 border border-stone-200 dark:border-stone-700 rounded-xl transition-all cursor-pointer shadow-xs"
              >
                <Bell className="w-3.5 h-3.5 text-stone-500" />
                <span>Ring Temple Bell</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full">
            <img
              src="/images/sacred_shloka_lotus_1793604263024.jpg"
              alt="Sacred golden lotus mandala engraved in limestone"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover rounded-b-3xl lg:rounded-b-none lg:rounded-r-3xl"
            />
          </div>
        </div>
      </section>

      {/* Main Focus: Active Shloka Recitation & Japa Mala Sanctuary */}
      {activeShloka && (
        <section className="glass-card border border-stone-200/90 dark:border-stone-800/80 rounded-3xl p-6 sm:p-10 shadow-sm transition-all">
          <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-start justify-between">
            {/* Left: Devanagari / Telugu / English Script & Translation */}
            <div className="flex-1 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-serif font-medium text-stone-900 dark:text-stone-50">
                    {scriptLang === 'telugu' ? (activeShloka.teluguTitle || activeShloka.title) : activeShloka.title}
                  </h2>
                  <div className="text-xs font-semibold text-stone-600 dark:text-stone-400 mt-1">
                    {activeShloka.tradition}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Script Switcher: English | Telugu | Sanskrit */}
                  <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-stone-800 rounded-xl shrink-0">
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
                      తెలుగు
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

                  <button
                    onClick={() => onToggleFavorite(activeShloka.id)}
                    title={activeShloka.isFavorite ? 'Saved offline' : 'Save for offline practice'}
                    className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                      activeShloka.isFavorite
                        ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-900 text-rose-600 dark:text-rose-400'
                        : 'bg-white dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-500 hover:text-stone-900 dark:hover:text-stone-200'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${activeShloka.isFavorite ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Primary Sacred Script Canvas (Switches based on English / Telugu / Sanskrit) */}
              <div className="p-7 rounded-2xl bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 dark:from-stone-800/70 dark:to-stone-800/40 border border-amber-200/70 dark:border-stone-700 text-center shadow-xs">
                {scriptLang === 'telugu' ? (
                  <div className="font-telugu text-xl sm:text-2xl text-stone-900 dark:text-stone-100 leading-relaxed font-semibold">
                    {activeShloka.telugu}
                  </div>
                ) : scriptLang === 'english' ? (
                  <div className="font-serif text-lg sm:text-xl text-stone-900 dark:text-stone-100 leading-relaxed font-medium italic">
                    "{activeShloka.transliteration}"
                  </div>
                ) : (
                  <div className="font-devanagari text-xl sm:text-2xl text-stone-900 dark:text-stone-100 leading-relaxed font-semibold">
                    {activeShloka.devanagari}
                  </div>
                )}
              </div>

              {/* English Transliteration (When viewing Telugu or Sanskrit) */}
              {scriptLang !== 'english' && (
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider">
                    English Phonetic Chant
                  </div>
                  <div className="text-sm font-serif italic text-stone-800 dark:text-stone-200 leading-relaxed">
                    {activeShloka.transliteration}
                  </div>
                </div>
              )}

              {/* Telugu Script (When viewing English) */}
              {scriptLang === 'english' && (
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider">
                    Telugu Script (తెలుగు లిపి)
                  </div>
                  <div className="text-sm font-telugu text-stone-800 dark:text-stone-200 leading-relaxed">
                    {activeShloka.telugu}
                  </div>
                </div>
              )}

              {/* English Meaning */}
              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider">
                  English Translation &amp; Significance
                </div>
                <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                  {activeShloka.englishMeaning}
                </p>
              </div>

              {/* Spiritual Essence */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-teal-50 to-emerald-50 dark:from-stone-800/50 dark:to-stone-800/50 border border-teal-200/70 dark:border-stone-700/60">
                <div className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                  Inner Essence &amp; Energy Alignment:
                </div>
                <p className="text-xs text-stone-600 dark:text-stone-400 mt-1 leading-relaxed">
                  {activeShloka.spiritualEssence}
                </p>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => onPlayShloka(activeShloka)}
                  className={`inline-flex items-center gap-2 px-6 py-2.5 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                    isSelectedActive
                      ? 'btn-sunrise shadow-sm text-white'
                      : 'bg-stone-100 dark:bg-stone-800 text-stone-900 dark:text-stone-100 hover:bg-stone-200 dark:hover:bg-stone-700 border border-stone-200 dark:border-stone-700'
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
                      <Play className="w-4 h-4" />
                      <span>Start Spoken Recitation</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Right: Interactive Japa Mala Counter */}
            <div className="w-full lg:w-80 p-6 rounded-3xl bg-gradient-to-b from-rose-50 via-orange-50 to-amber-50 dark:from-stone-850 dark:to-stone-850 border border-rose-200/70 dark:border-stone-700/80 flex flex-col items-center justify-between space-y-6 shadow-xs">
              <div className="text-center">
                <div className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
                  Japa Mala Counter
                </div>
                <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                  Tap for each bead cycle or chant
                </p>
              </div>

              {/* Circular Progress & Bead Count */}
              <div className="relative w-44 h-44 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <defs>
                    <linearGradient id="malaProgressGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#F59E0B" />
                      <stop offset="100%" stopColor="#EC6A9C" />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="88"
                    cy="88"
                    r="72"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="transparent"
                    className="text-stone-200 dark:text-stone-800"
                  />
                  <circle
                    cx="88"
                    cy="88"
                    r="72"
                    stroke="url(#malaProgressGrad)"
                    strokeWidth="8"
                    fill="transparent"
                    strokeDasharray={452.38}
                    strokeDashoffset={452.38 - (452.38 * progressPercent) / 100}
                    strokeLinecap="round"
                    className="transition-all duration-300"
                  />
                </svg>

                <div className="absolute flex flex-col items-center justify-center text-center">
                  <span className="text-3xl font-serif font-bold text-stone-900 dark:text-stone-100 font-mono tabular-nums">
                    {currentRepetition}
                  </span>
                  <span className="text-xs text-stone-600 dark:text-stone-400 mt-0.5 font-medium">
                    of {targetRepetitions} beads
                  </span>
                  <span className="text-[10px] text-stone-600 dark:text-stone-400 mt-1 font-semibold">
                    {progressPercent}% Complete
                  </span>
                </div>
              </div>

              {/* Bead Increment Tap Action */}
              <button
                onClick={onIncrementRepetition}
                className="w-full py-3.5 px-4 rounded-2xl btn-sunrise font-semibold text-sm shadow-xs active:scale-98 transition-all cursor-pointer text-white"
              >
                Tap Bead (+1 Japa)
              </button>

              {/* Mala Count Presets (9x, 21x, 108x) */}
              <div className="w-full space-y-2">
                <div className="flex items-center justify-between text-xs text-stone-600 dark:text-stone-400">
                  <span className="font-semibold text-stone-700 dark:text-stone-300">Target Beads:</span>
                  <button
                    onClick={onResetMala}
                    className="flex items-center gap-1 text-[11px] text-stone-600 dark:text-stone-400 hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[9, 21, 108].map((count) => (
                    <button
                      key={count}
                      onClick={() => onSetTargetRepetitions(count)}
                      className={`py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                        targetRepetitions === count
                          ? 'btn-sunrise border-transparent shadow-xs text-white'
                          : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-50'
                      }`}
                    >
                      {count} Recitations
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* All Shlokas Selection List */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Vedic Chants Directory</span>
          </div>
          <div className="text-xs text-stone-700 dark:text-stone-300">
            {shlokas.length} Sacred Verses
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {shlokas.map((s) => {
            const isCurrent = s.id === selectedShlokaId;
            return (
              <button
                key={s.id}
                onClick={() => setSelectedShlokaId(s.id)}
                className={`text-left p-5 rounded-2xl border transition-all cursor-pointer ${
                  isCurrent
                    ? 'bg-amber-50/90 dark:bg-stone-800/90 border-amber-300 dark:border-stone-500 shadow-md ring-2 ring-amber-300/60'
                    : 'glass-card border-stone-200/90 dark:border-stone-800/90 hover:border-stone-300 dark:hover:border-stone-700'
                }`}
              >
                <div className="font-serif font-semibold text-stone-900 dark:text-stone-100 text-base">
                  {scriptLang === 'telugu' ? (s.teluguTitle || s.title) : s.title}
                </div>
                <div className="text-stone-700 dark:text-stone-300 text-sm mt-1 truncate">
                  {scriptLang === 'telugu' ? s.telugu : scriptLang === 'english' ? s.transliteration : s.devanagari}
                </div>
                <div className="text-xs text-stone-600 dark:text-stone-400 mt-2 truncate">
                  {s.tradition}
                </div>
                <div className="mt-4 pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between text-xs text-stone-600 dark:text-stone-400">
                  <span className="font-medium">Recite {s.recommendedCount}x</span>
                  <span>{s.playCount} chants</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
