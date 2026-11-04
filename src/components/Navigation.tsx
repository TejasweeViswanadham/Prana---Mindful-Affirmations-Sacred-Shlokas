import React from 'react';
import { Sun, Moon, Lock, Unlock, Wind, Smartphone } from 'lucide-react';

interface NavigationProps {
  activeTab: 'affirmations' | 'shlokas' | 'stotras' | 'stress-relief' | 'dashboard' | 'favorites';
  setActiveTab: (tab: 'affirmations' | 'shlokas' | 'stotras' | 'stress-relief' | 'dashboard' | 'favorites') => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  isVaultLocked: boolean;
  onOpenSecurity: () => void;
  onOpenBreathing: () => void;
  onOpenMobileModal: () => void;
}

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
  return (
    <header className="sticky top-0 z-40 bg-white/55 dark:bg-stone-950/70 backdrop-blur-xl border-b border-white/60 dark:border-stone-800/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Wordmark (Serene, elegant typography) */}
        <button
          onClick={() => setActiveTab('affirmations')}
          className="text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 rounded-sm"
        >
          <span className="text-xl font-serif font-bold tracking-tight text-stone-900 dark:text-stone-50 whitespace-nowrap shrink-0 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-gradient-to-br from-amber-400 to-rose-400 inline-block" />
            <span>Prana Sanctuary</span>
          </span>
        </button>

        {/* Zone 2: Clean single-line nav links */}
        <nav className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium">
          <button
            onClick={() => setActiveTab('affirmations')}
            className={`whitespace-nowrap transition-colors pb-1 border-b-2 cursor-pointer ${
              activeTab === 'affirmations'
                ? 'text-orange-700 dark:text-amber-200 border-orange-400 dark:border-amber-300 font-semibold'
                : 'text-stone-600 dark:text-stone-400 border-transparent hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            Affirmations &amp; Glow
          </button>

          <button
            onClick={() => setActiveTab('shlokas')}
            className={`whitespace-nowrap transition-colors pb-1 border-b-2 cursor-pointer ${
              activeTab === 'shlokas'
                ? 'text-orange-700 dark:text-amber-200 border-orange-400 dark:border-amber-300 font-semibold'
                : 'text-stone-600 dark:text-stone-400 border-transparent hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            Sacred Shlokas
          </button>

          <button
            onClick={() => setActiveTab('stotras')}
            className={`whitespace-nowrap transition-colors pb-1 border-b-2 cursor-pointer ${
              activeTab === 'stotras'
                ? 'text-orange-700 dark:text-amber-200 border-orange-400 dark:border-amber-300 font-semibold'
                : 'text-stone-600 dark:text-stone-400 border-transparent hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            Grand Stotras
          </button>

          <button
            onClick={() => setActiveTab('stress-relief')}
            className={`whitespace-nowrap transition-colors pb-1 border-b-2 cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'stress-relief'
                ? 'text-orange-700 dark:text-amber-200 border-orange-400 dark:border-amber-300 font-semibold'
                : 'text-stone-600 dark:text-stone-400 border-transparent hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <span>Relieve Stress</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          </button>

          <button
            onClick={() => setActiveTab('dashboard')}
            className={`whitespace-nowrap transition-colors pb-1 border-b-2 cursor-pointer ${
              activeTab === 'dashboard'
                ? 'text-orange-700 dark:text-amber-200 border-orange-400 dark:border-amber-300 font-semibold'
                : 'text-stone-600 dark:text-stone-400 border-transparent hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            Emotional Journey
          </button>

          <button
            onClick={() => setActiveTab('favorites')}
            className={`whitespace-nowrap transition-colors pb-1 border-b-2 cursor-pointer ${
              activeTab === 'favorites'
                ? 'text-orange-700 dark:text-amber-200 border-orange-400 dark:border-amber-300 font-semibold'
                : 'text-stone-600 dark:text-stone-400 border-transparent hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            Offline Vault
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action + Utility Affordances */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={onOpenMobileModal}
            title="Open on Phone & QR Code"
            aria-label="Open on Mobile"
            className="p-2 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800/60 rounded-xl transition-colors"
          >
            <Smartphone className="w-4 h-4 text-stone-600 dark:text-stone-400" />
          </button>

          <button
            onClick={onOpenBreathing}
            title="Pranayama Breath Meditation"
            aria-label="Guided Breathwork"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-700 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 rounded-xl transition-colors border border-stone-200 dark:border-stone-700"
          >
            <Wind className="w-3.5 h-3.5 text-stone-600 dark:text-stone-400" />
            <span>Breathe</span>
          </button>

          <button
            onClick={onOpenSecurity}
            title={isVaultLocked ? 'Vault Encrypted & Locked' : 'Vault Unlocked (AES-256)'}
            aria-label="Security & Cloud Sync Settings"
            className="p-2 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800/60 rounded-xl transition-colors"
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
            className="p-2 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-amber-50 dark:hover:bg-stone-800/60 rounded-xl transition-colors"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            onClick={onOpenBreathing}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold btn-sunrise rounded-xl shadow-xs transition-all whitespace-nowrap shrink-0 cursor-pointer text-white"
          >
            Mindful Pause
          </button>
        </div>
      </div>

      {/* Mobile Tab Navigation Bar */}
      <div className="md:hidden flex items-center justify-around border-t border-stone-200/80 dark:border-stone-800/80 px-1 py-2 bg-white/40 dark:bg-stone-900/70 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTab('affirmations')}
          className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
            activeTab === 'affirmations'
              ? 'bg-gradient-to-r from-amber-200 to-rose-200 dark:from-stone-800 dark:to-stone-800 text-stone-900 dark:text-stone-100 font-semibold'
              : 'text-stone-600 dark:text-stone-400'
          }`}
        >
          Affirmations
        </button>
        <button
          onClick={() => setActiveTab('shlokas')}
          className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
            activeTab === 'shlokas'
              ? 'bg-gradient-to-r from-amber-200 to-rose-200 dark:from-stone-800 dark:to-stone-800 text-stone-900 dark:text-stone-100 font-semibold'
              : 'text-stone-600 dark:text-stone-400'
          }`}
        >
          Shlokas
        </button>
        <button
          onClick={() => setActiveTab('stotras')}
          className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
            activeTab === 'stotras'
              ? 'bg-gradient-to-r from-amber-200 to-rose-200 dark:from-stone-800 dark:to-stone-800 text-stone-900 dark:text-stone-100 font-semibold'
              : 'text-stone-600 dark:text-stone-400'
          }`}
        >
          Stotras
        </button>
        <button
          onClick={() => setActiveTab('stress-relief')}
          className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
            activeTab === 'stress-relief'
              ? 'bg-gradient-to-r from-amber-200 to-rose-200 dark:from-stone-800 dark:to-stone-800 text-stone-900 dark:text-stone-100 font-semibold'
              : 'text-stone-600 dark:text-stone-400'
          }`}
        >
          Relieve Stress
        </button>
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
            activeTab === 'dashboard'
              ? 'bg-gradient-to-r from-amber-200 to-rose-200 dark:from-stone-800 dark:to-stone-800 text-stone-900 dark:text-stone-100 font-semibold'
              : 'text-stone-600 dark:text-stone-400'
          }`}
        >
          Journey
        </button>
        <button
          onClick={() => setActiveTab('favorites')}
          className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
            activeTab === 'favorites'
              ? 'bg-gradient-to-r from-amber-200 to-rose-200 dark:from-stone-800 dark:to-stone-800 text-stone-900 dark:text-stone-100 font-semibold'
              : 'text-stone-600 dark:text-stone-400'
          }`}
        >
          Vault
        </button>
      </div>
    </header>
  );
};
