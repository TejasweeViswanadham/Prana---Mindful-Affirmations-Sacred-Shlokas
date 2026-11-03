import React, { useEffect, useState } from 'react';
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
  BookOpen
} from 'lucide-react';
import { Stotram, StotramVerse, ScriptLanguage } from '../types';
import { soundEngine } from '../services/soundEngine';
import { StotramRecordingCard } from './StotramRecordingCard';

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
}) => {
  const [selectedStotramId, setSelectedStotramId] = useState<string>(stotras[0]?.id || '');
  const [scriptLang, setScriptLang] = useState<ScriptLanguage>('english');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'abundance' | 'protection' | 'beauty' | 'vitality'>('all');
  const [selectedVerseNumber, setSelectedVerseNumber] = useState<number>(1);

  const activeStotram = stotras.find(s => s.id === selectedStotramId) || stotras[0];
  const isSelectedActive = currentTrackId === activeStotram?.id && (isPlaying || isPaused);
  const isSelectedPlaying = isSelectedActive && isPlaying;

  const filteredStotras = categoryFilter === 'all' 
    ? stotras 
    : stotras.filter(s => s.category === categoryFilter);

  const progressPercent = Math.min(100, Math.round((currentRepetition / targetRepetitions) * 100));

  // Keep the verse being chanted in view so the listener can read along
  useEffect(() => {
    if (!isPlaying || activeVerseIndex === null) return;
    document.querySelector('article[aria-current="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeVerseIndex, isPlaying]);

  const getCategoryBadge = (cat: Stotram['category']) => {
    switch (cat) {
      case 'abundance':
        return { label: 'Wealth & Gold', icon: <Coins className="w-3.5 h-3.5" /> };
      case 'protection':
        return { label: 'Tantric Shield', icon: <Shield className="w-3.5 h-3.5" /> };
      case 'beauty':
        return { label: 'Beauty & Grace', icon: <Sparkles className="w-3.5 h-3.5" /> };
      case 'vitality':
        return { label: 'Vitality & Courage', icon: <Sun className="w-3.5 h-3.5" /> };
      default:
        return { label: 'Sacred Hymn', icon: <Crown className="w-3.5 h-3.5" /> };
    }
  };

  return (
    <div className="space-y-10 pb-28">
      {/* Header Banner: Auspicious Vedic Stotram Sanctuary */}
      <section className="relative overflow-hidden rounded-3xl border border-stone-200/90 dark:border-stone-800/80 glass-card shadow-xs transition-colors">
        <div className="p-6 sm:p-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-stone-600 dark:text-stone-400 tracking-wider uppercase">
                <Crown className="w-4 h-4 text-amber-500" />
                <span>Maha Stotras, Kavachas &amp; Hymns</span>
              </div>
              <h1 className="mt-2 text-3xl sm:text-4xl font-serif font-medium tracking-tight text-stone-900 dark:text-stone-50 text-balance leading-tight">
                Grand Sacred Stotrams for Abundance, Beauty &amp; Protection
              </h1>
              <p className="mt-3 text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed max-w-3xl">
                Recite the grand hymns of Indian spiritual tradition: Siddha Kunjika Stotram for ultimate protection, Kanakadhara Stotram for golden showers of wealth, Sri Lalitha Sahasranama for divine beauty and radiant glow, and Aditya Hridaya for solar health.
              </p>
            </div>

            {/* Script Language Switcher: English | Telugu | Sanskrit */}
            <div className="flex flex-col sm:items-end gap-2 shrink-0">
              <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Select Display Script
              </span>
              <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-stone-800 rounded-xl">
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

          {/* Stotra Category Filters */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-2 border-t border-stone-100 dark:border-stone-800">
            {[
              { id: 'all', label: 'All Grand Stotras' },
              { id: 'abundance', label: 'Wealth & Gold (Kanakadhara)' },
              { id: 'protection', label: 'Protection & Power (Siddha Kunjika)' },
              { id: 'beauty', label: 'Beauty & Radiant Aura (Lalitha Sahasranama)' },
              { id: 'vitality', label: 'Vitality & Cosmic Triumph (Aditya Hridaya, Shiva Tandava)' }
            ].map(cat => (
              <button
                key={cat.id}
                onClick={() => {
                  setCategoryFilter(cat.id as typeof categoryFilter);
                  // Show a stotram from the chosen category instead of leaving an unrelated one open
                  const inCategory = cat.id === 'all' ? stotras : stotras.filter(s => s.category === cat.id);
                  if (inCategory.length && !inCategory.some(s => s.id === selectedStotramId)) {
                    setSelectedStotramId(inCategory[0].id);
                  }
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl whitespace-nowrap transition-colors cursor-pointer ${
                  categoryFilter === cat.id
                    ? 'btn-sunrise shadow-xs text-white'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-200 dark:hover:bg-stone-700'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Focus: Active Stotram Sanctuary Section */}
      {activeStotram && (
        <section className="glass-card border border-stone-200/90 dark:border-stone-800/80 rounded-3xl p-6 sm:p-10 shadow-sm space-y-8 transition-all">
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
                title={activeStotram.isFavorite ? 'Saved in vault' : 'Save for offline chanting'}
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

            <div className="flex items-center gap-2">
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
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 uppercase tracking-wider">
                Full Hymn Verses ({activeStotram.verses.length})
              </h3>
              <span className="text-xs text-stone-500">
                Click any verse to recite individually
              </span>
            </div>

            <div className="space-y-4">
              {activeStotram.verses.map((verse, vIdx) => {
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
                    <span className={`font-semibold font-mono ${isVerseActive ? 'text-orange-700 dark:text-amber-300' : 'text-stone-700 dark:text-stone-300'}`}>
                      {isVerseActive && isPlaying ? '▶ ' : ''}Verse {verse.verseNumber}
                    </span>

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
                    <div className="font-telugu text-lg sm:text-xl text-stone-900 dark:text-stone-100 leading-relaxed font-semibold">
                      {verse.telugu}
                    </div>
                  ) : scriptLang === 'english' ? (
                    <div className="font-serif text-base sm:text-lg text-stone-900 dark:text-stone-100 leading-relaxed font-medium italic">
                      "{verse.transliteration}"
                    </div>
                  ) : (
                    <div className="font-devanagari text-lg sm:text-xl text-stone-900 dark:text-stone-100 leading-relaxed font-semibold">
                      {verse.devanagari}
                    </div>
                  )}

                  {/* Secondary Script view */}
                  {scriptLang === 'english' && (
                    <div className="pt-1 text-xs font-telugu text-stone-600 dark:text-stone-400 leading-relaxed">
                      {verse.telugu}
                    </div>
                  )}

                  {scriptLang === 'telugu' && (
                    <div className="pt-1 text-xs font-serif italic text-stone-600 dark:text-stone-400 leading-relaxed">
                      {verse.transliteration}
                    </div>
                  )}

                  {/* English Translation */}
                  <div className="pt-2 border-t border-stone-200/60 dark:border-stone-700/60 space-y-1">
                    <div className="text-[10px] font-semibold text-stone-500 uppercase tracking-wider">
                      English Translation:
                    </div>
                    <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                      {verse.englishMeaning}
                    </p>
                  </div>
                </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Directory of All Available Stotras */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider flex items-center gap-1.5">
            <Crown className="w-3.5 h-3.5 text-stone-500" />
            <span>Grand Stotras Library ({filteredStotras.length})</span>
          </div>
          <div className="text-xs text-stone-500">
            Select to view full verses &amp; chant
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStotras.map((s) => {
            const isCurrent = s.id === selectedStotramId;
            return (
              <button
                key={s.id}
                onClick={() => setSelectedStotramId(s.id)}
                className={`text-left p-5 rounded-2xl border transition-all cursor-pointer ${
                  isCurrent
                    ? 'bg-amber-50/90 dark:bg-stone-800/90 border-amber-300 dark:border-stone-500 shadow-md ring-2 ring-amber-300/60'
                    : 'glass-card border-stone-200/90 dark:border-stone-800/90 hover:border-stone-300 dark:hover:border-stone-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold text-stone-500 uppercase">
                    {s.deity}
                  </span>
                  <span className="text-[10px] text-stone-500">
                    {s.verses.length} verses
                  </span>
                </div>

                <div className="font-serif font-semibold text-stone-900 dark:text-stone-100 text-base mt-1">
                  {scriptLang === 'telugu' ? s.teluguTitle : s.title}
                </div>

                <div className="text-xs text-stone-600 dark:text-stone-400 mt-1 line-clamp-2">
                  {s.benefit}
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between text-xs text-stone-600 dark:text-stone-400">
                  <span className="font-medium">By {s.author}</span>
                  <span>{s.playCount} recitations</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
