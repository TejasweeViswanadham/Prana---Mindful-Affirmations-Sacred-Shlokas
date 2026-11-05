import React, { useEffect, useRef } from 'react';
import { Sun, Moon, Lock, Unlock, Wind, Smartphone } from 'lucide-react';

type Tab = 'affirmations' | 'shlokas' | 'stotras' | 'stress-relief' | 'dashboard' | 'favorites';

interface NavigationProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  isVaultLocked: boolean;
  onOpenSecurity: () => void;
  onOpenBreathing: () => void;
  onOpenMobileModal: () => void;
}

/** `short` is used on phones and narrower laptops, `full` on wide screens. */
const TABS: Array<{ id: Tab; full: string; short: string; dot?: boolean }> = [
  { id: 'affirmations', full: 'Affirmations & Glow', short: 'Affirmations' },
  { id: 'shlokas', full: 'Sacred Shlokas', short: 'Shlokas' },
  { id: 'stotras', full: 'Grand Stotras', short: 'Stotras' },
  { id: 'stress-relief', full: 'Relieve Stress', short: 'Relieve Stress', dot: true },
  { id: 'dashboard', full: 'Emotional Journey', short: 'Journey' },
  { id: 'favorites', full: 'My Practice', short: 'My Practice' },
];

const iconBtn =
  'p-2 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800/60 rounded-xl transition-colors cursor-pointer';

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  setActiveTab,
  darkMode,
  setDarkMode,
  isVaultLocked,
  onOpenSecurity,
  onOpenBreathing,
  onOpenMobileModal,
}) => {
  // On phones the tab strip scrolls sideways; keep the current tab in view
  const mobileStrip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = mobileStrip.current?.querySelector<HTMLElement>(`[data-tab="${activeTab}"]`);
    el?.scrollIntoView?.({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [activeTab]);

  return (
    <header className="sticky top-0 z-40 bg-white/55 dark:bg-stone-950/70 backdrop-blur-xl border-b border-white/60 dark:border-stone-800/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-6">
        {/* Brand */}
        <button
          onClick={() => setActiveTab('affirmations')}
          className="text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 rounded-sm shrink-0"
        >
          <span className="text-xl font-serif font-bold tracking-tight text-stone-900 dark:text-stone-50 whitespace-nowrap flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-gradient-to-br from-amber-400 to-rose-400 inline-block" />
            <span>Prana Sanctuary</span>
          </span>
        </button>

        {/* Tabs (tablet & desktop) */}
        <nav aria-label="Sections" className="hidden md:flex items-center gap-4 lg:gap-6 text-sm font-medium min-w-0">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              aria-current={activeTab === tab.id ? 'page' : undefined}
              className={`whitespace-nowrap transition-colors pb-1 border-b-2 cursor-pointer flex items-center gap-1.5 ${
                activeTab === tab.id
                  ? 'text-orange-700 dark:text-amber-200 border-orange-400 dark:border-amber-300 font-semibold'
                  : 'text-stone-600 dark:text-stone-400 border-transparent hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              <span className="xl:hidden">{tab.short}</span>
              <span className="hidden xl:inline">{tab.full}</span>
              {tab.dot && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />}
            </button>
          ))}
        </nav>

        {/* Utilities */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Breathing is available on every screen size (icon only on phones) */}
          <button
            onClick={onOpenBreathing}
            title="Guided breathing"
            aria-label="Guided breathing"
            className="inline-flex items-center gap-1.5 p-2 sm:px-3 sm:py-1.5 text-xs font-semibold text-white btn-sunrise rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Wind className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            <span className="hidden sm:inline">Breathe</span>
          </button>

          <button onClick={onOpenMobileModal} title="Install Prana / open on your phone" aria-label="Install Prana" className={iconBtn}>
            <Smartphone className="w-4 h-4" />
          </button>

          <button
            onClick={onOpenSecurity}
            title={isVaultLocked ? 'Journal locked' : 'Privacy & backups'}
            aria-label="Privacy and backups"
            className={iconBtn}
          >
            {isVaultLocked ? (
              <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            ) : (
              <Unlock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            )}
          </button>

          <button
            onClick={() => setDarkMode(!darkMode)}
            title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle theme"
            className={iconBtn}
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Tabs (phones): scrolls sideways, current tab kept in view */}
      <nav
        ref={mobileStrip}
        aria-label="Sections"
        className="md:hidden flex items-center gap-1 border-t border-stone-200/80 dark:border-stone-800/80 px-2 py-2 bg-white/40 dark:bg-stone-900/70 overflow-x-auto no-scrollbar"
      >
        {TABS.map(tab => (
          <button
            key={tab.id}
            data-tab={tab.id}
            onClick={() => setActiveTab(tab.id)}
            aria-current={activeTab === tab.id ? 'page' : undefined}
            className={`shrink-0 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? 'bg-gradient-to-r from-amber-200 to-rose-200 dark:from-stone-800 dark:to-stone-800 text-stone-900 dark:text-stone-100 font-semibold'
                : 'text-stone-600 dark:text-stone-400'
            }`}
          >
            {tab.short}
          </button>
        ))}
      </nav>
    </header>
  );
};
