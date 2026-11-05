import React, { useState } from 'react';
import { Crown, Coins, Shield, Sparkles, Sun, ListMusic } from 'lucide-react';
import { Stotram, ScriptLanguage } from '../types';

type CategoryFilter = 'all' | 'abundance' | 'protection' | 'beauty' | 'vitality' | 'peace';

const FILTERS: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'abundance', label: 'Wealth' },
  { id: 'protection', label: 'Protection' },
  { id: 'beauty', label: 'Beauty' },
  { id: 'vitality', label: 'Vitality' },
  { id: 'peace', label: 'Peace' },
];

const CATEGORY_STYLE: Record<Stotram['category'], { icon: React.ReactNode; tint: string }> = {
  abundance: { icon: <Coins className="w-4 h-4" />, tint: 'from-amber-200 to-yellow-100 text-amber-800' },
  protection: { icon: <Shield className="w-4 h-4" />, tint: 'from-rose-200 to-orange-100 text-rose-800' },
  beauty: { icon: <Sparkles className="w-4 h-4" />, tint: 'from-pink-200 to-fuchsia-100 text-pink-800' },
  vitality: { icon: <Sun className="w-4 h-4" />, tint: 'from-orange-200 to-amber-100 text-orange-800' },
  peace: { icon: <Crown className="w-4 h-4" />, tint: 'from-teal-200 to-emerald-100 text-teal-800' },
};

interface StotramSidebarProps {
  stotras: Stotram[];
  selectedId: string;
  onSelect: (id: string) => void;
  scriptLang: ScriptLanguage;
  /** Id of the stotram currently being chanted, if any */
  playingId: string | null;
}

function Equalizer() {
  return (
    <span className="inline-flex items-end gap-[2px] h-3" aria-label="Now chanting">
      {[0, 1, 2].map(i => (
        <span
          key={i}
          className="w-[3px] rounded-sm bg-orange-500 animate-pulse"
          style={{ height: `${[60, 100, 40][i]}%`, animationDelay: `${i * 150}ms` }}
        />
      ))}
    </span>
  );
}

/**
 * Stotram menu: a sticky side list on large screens and a swipeable strip on
 * phones, so switching stotras never needs scrolling to the bottom of the page.
 */
export const StotramSidebar: React.FC<StotramSidebarProps> = ({ stotras, selectedId, onSelect, scriptLang, playingId }) => {
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const list = filter === 'all' ? stotras : stotras.filter(s => s.category === filter);
  const name = (s: Stotram) =>
    scriptLang === 'telugu' ? s.teluguTitle : scriptLang === 'sanskrit' ? s.sanskritTitle : s.title.replace(/\s*\(.*\)$/, '');
  const nameFont = scriptLang === 'telugu' ? 'font-telugu' : scriptLang === 'sanskrit' ? 'font-devanagari' : 'font-serif';

  const filterChips = (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter stotras">
      {FILTERS.map(f => (
        <button
          key={f.id}
          onClick={() => setFilter(f.id)}
          aria-pressed={filter === f.id}
          className={`px-2.5 py-1 text-[11px] font-semibold rounded-full whitespace-nowrap cursor-pointer transition-colors ${
            filter === f.id
              ? 'btn-sunrise text-white'
              : 'bg-white/70 dark:bg-stone-800 text-stone-600 dark:text-stone-400 hover:bg-white'
          }`}
        >
          {f.label}
        </button>
      ))}
    </div>
  );

  return (
    <>
      {/* Desktop / tablet: sticky side menu */}
      <aside
        aria-label="Stotras"
        className="hidden lg:block sticky top-20 self-start max-h-[calc(100vh-10rem)] overflow-y-auto rounded-3xl glass-card border border-white/70 dark:border-stone-800 p-4 space-y-3 shadow-sm"
      >
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-700 dark:text-stone-300">
          <ListMusic className="w-4 h-4 text-orange-500" />
          Stotras ({stotras.length})
        </div>
        {filterChips}
        <nav className="space-y-1.5">
          {list.map(s => {
            const active = s.id === selectedId;
            const style = CATEGORY_STYLE[s.category];
            return (
              <button
                key={s.id}
                onClick={() => onSelect(s.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full text-left flex items-center gap-3 p-2.5 rounded-2xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-amber-50 to-rose-50 dark:from-stone-800 dark:to-stone-800 border-orange-300 dark:border-amber-500/50 shadow-sm'
                    : 'border-transparent hover:bg-white/70 dark:hover:bg-stone-800/60'
                }`}
              >
                <span className={`w-9 h-9 shrink-0 rounded-xl bg-gradient-to-br ${style.tint} flex items-center justify-center`}>
                  {style.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm font-semibold text-stone-900 dark:text-stone-100 truncate ${nameFont}`}>{name(s)}</span>
                  <span className="flex items-center gap-1.5 text-[11px] text-stone-500 dark:text-stone-400">
                    <span className="truncate">{s.deity}</span>
                    <span aria-hidden="true">·</span>
                    <span className="shrink-0">{s.verses.length} verses</span>
                  </span>
                </span>
                {playingId === s.id && <Equalizer />}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Phones: swipeable strip that stays at the top while scrolling */}
      <div className="lg:hidden sticky top-[104px] md:top-16 z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 py-2 bg-white/60 dark:bg-stone-950/70 backdrop-blur-xl border-b border-white/60 dark:border-stone-800 space-y-2">
        {filterChips}
        <nav aria-label="Stotras" className="flex gap-2 overflow-x-auto no-scrollbar snap-x">
          {list.map(s => {
            const active = s.id === selectedId;
            const style = CATEGORY_STYLE[s.category];
            return (
              <button
                key={s.id}
                onClick={() => onSelect(s.id)}
                aria-current={active ? 'page' : undefined}
                className={`snap-start shrink-0 flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-2xl border cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-amber-50 to-rose-50 dark:from-stone-800 dark:to-stone-800 border-orange-300 shadow-sm'
                    : 'bg-white/70 dark:bg-stone-900 border-white/80 dark:border-stone-800'
                }`}
              >
                <span className={`w-7 h-7 rounded-lg bg-gradient-to-br ${style.tint} flex items-center justify-center`}>{style.icon}</span>
                <span className={`text-xs font-semibold text-stone-900 dark:text-stone-100 whitespace-nowrap ${nameFont}`}>{name(s)}</span>
                {playingId === s.id && <Equalizer />}
              </button>
            );
          })}
        </nav>
      </div>
    </>
  );
};
