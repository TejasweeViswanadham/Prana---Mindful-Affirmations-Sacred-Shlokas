/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Navigation } from './components/Navigation';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { AffirmationsView } from './components/AffirmationsView';
import { ShlokasView } from './components/ShlokasView';
import { DashboardView } from './components/DashboardView';
import { FavoritesView } from './components/FavoritesView';
import { SecuritySyncModal } from './components/SecuritySyncModal';
import { BreathingModal } from './components/BreathingModal';
import { CustomAffirmationModal } from './components/CustomAffirmationModal';
import { MobileAccessModal } from './components/MobileAccessModal';

import { 
  Affirmation, 
  Shloka, 
  Stotram,
  Category, 
  DailyReflection, 
  GuidedJournalEntry, 
  SoundscapeType, 
  CloudBackupSnapshot,
  VoiceStyle 
} from './types';
import { INITIAL_AFFIRMATIONS, SACRED_SHLOKAS } from './data/library';
import { GRAND_STOTRAS } from './data/stotras';
import { StotrasView } from './components/StotrasView';
import { soundEngine } from './services/soundEngine';
import { cryptoStorage } from './services/cryptoStorage';

const CATEGORY_CANVAS_THEMES: Record<Category, {
  light: string;
  dark: string;
  orb1: string;
  orb2: string;
}> = {
  all: {
    light: 'bg-[#FAF8F5]',
    dark: 'bg-[#151413]',
    orb1: 'bg-amber-100/25',
    orb2: 'bg-stone-200/30',
  },
  beauty: {
    light: 'bg-[#FAF6F6]',
    dark: 'bg-[#161314]',
    orb1: 'bg-rose-100/25',
    orb2: 'bg-stone-200/20',
  },
  abundance: {
    light: 'bg-[#FAF7F2]',
    dark: 'bg-[#161412]',
    orb1: 'bg-amber-100/30',
    orb2: 'bg-stone-200/20',
  },
  peace: {
    light: 'bg-[#F5F8F6]',
    dark: 'bg-[#121614]',
    orb1: 'bg-emerald-100/25',
    orb2: 'bg-stone-200/20',
  },
  'self-love': {
    light: 'bg-[#FAF6F7]',
    dark: 'bg-[#161315]',
    orb1: 'bg-rose-100/25',
    orb2: 'bg-stone-200/20',
  },
  health: {
    light: 'bg-[#F4F7F5]',
    dark: 'bg-[#121614]',
    orb1: 'bg-emerald-100/25',
    orb2: 'bg-stone-200/20',
  },
  morning: {
    light: 'bg-[#FAF7F3]',
    dark: 'bg-[#161412]',
    orb1: 'bg-amber-100/25',
    orb2: 'bg-stone-200/20',
  },
  manifestation: {
    light: 'bg-[#F7F6FA]',
    dark: 'bg-[#141318]',
    orb1: 'bg-purple-100/20',
    orb2: 'bg-stone-200/20',
  },
  gratitude: {
    light: 'bg-[#F7F8F4]',
    dark: 'bg-[#131512]',
    orb1: 'bg-emerald-100/20',
    orb2: 'bg-amber-100/20',
  },
  evening: {
    light: 'bg-[#F5F6F8]',
    dark: 'bg-[#131417]',
    orb1: 'bg-indigo-100/20',
    orb2: 'bg-stone-200/20',
  },
};

export default function App() {
  // Navigation & Tabs
  const [activeTab, setActiveTab] = useState<'affirmations' | 'shlokas' | 'stotras' | 'dashboard' | 'favorites'>('affirmations');
  const [activeCategory, setActiveCategory] = useState<Category>('all');

  // Dark Mode
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('prana_dark_mode_v1');
      if (stored) return stored === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('prana_dark_mode_v1', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  // Data Collections
  const [affirmations, setAffirmations] = useState<Affirmation[]>(INITIAL_AFFIRMATIONS);
  const [shlokas, setShlokas] = useState<Shloka[]>(SACRED_SHLOKAS);
  const [stotras, setStotras] = useState<Stotram[]>(GRAND_STOTRAS);
  const [reflections, setReflections] = useState<DailyReflection[]>([]);
  const [guidedJournals, setGuidedJournals] = useState<GuidedJournalEntry[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [cloudSnapshots, setCloudSnapshots] = useState<CloudBackupSnapshot[]>([]);
  const [isVaultLocked, setIsVaultLocked] = useState<boolean>(false);

  // Audio Playback & Voice Persona State
  const [currentTrack, setCurrentTrack] = useState<(Affirmation | Shloka | Stotram) | null>(null);
  const [trackType, setTrackType] = useState<'affirmation' | 'shloka' | 'stotram'>('affirmation');
  const [voiceStyle, setVoiceStyle] = useState<VoiceStyle>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('prana_voice_style_v1');
      if (saved === 'female-soothing' || saved === 'vedic-chant' || saved === 'indian-authentic') {
        return saved as VoiceStyle;
      }
    }
    return 'female-soothing';
  });

  useEffect(() => {
    localStorage.setItem('prana_voice_style_v1', voiceStyle);
  }, [voiceStyle]);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [ambientVolume, setAmbientVolume] = useState<number>(0.4);
  const [speechVolume, setSpeechVolume] = useState<number>(1.0);
  const [speechRate, setSpeechRate] = useState<number>(0.88);
  const [activeSoundscape, setActiveSoundscape] = useState<SoundscapeType>('om-drone');

  // Japa Mala State (for Chants)
  const [currentRepetition, setCurrentRepetition] = useState<number>(1);
  const [targetRepetitions, setTargetRepetitions] = useState<number>(21);

  // Modals
  const [showSecurityModal, setShowSecurityModal] = useState<boolean>(false);
  const [showBreathingModal, setShowBreathingModal] = useState<boolean>(false);
  const [showCustomModal, setShowCustomModal] = useState<boolean>(false);
  const [showMobileModal, setShowMobileModal] = useState<boolean>(false);

  // Initialize data on mount
  useEffect(() => {
    const loadAllData = async () => {
      // Favorites
      const storedFavorites = cryptoStorage.loadFavorites();
      setFavoriteIds(storedFavorites);

      // Custom affirmations
      const custom = cryptoStorage.loadCustomAffirmations();
      if (custom.length > 0) {
        setAffirmations(prev => [...custom, ...prev]);
      }

      // Reflections
      const loadedReflections = await cryptoStorage.loadReflections();
      setReflections(loadedReflections);

      // Guided Journals
      const loadedJournals = await cryptoStorage.loadGuidedJournals();
      setGuidedJournals(loadedJournals);

      // Cloud backup snapshots
      const snapshots = cryptoStorage.loadCloudBackups();
      setCloudSnapshots(snapshots);

      // Default track
      setCurrentTrack(INITIAL_AFFIRMATIONS[0]);
    };

    loadAllData();
  }, []);

  // Update favorite status on items when favoriteIds change
  useEffect(() => {
    setAffirmations(prev =>
      prev.map(a => ({ ...a, isFavorite: favoriteIds.includes(a.id) }))
    );
    setShlokas(prev =>
      prev.map(s => ({ ...s, isFavorite: favoriteIds.includes(s.id) }))
    );
    setStotras(prev =>
      prev.map(st => ({ ...st, isFavorite: favoriteIds.includes(st.id) }))
    );
  }, [favoriteIds]);

  // Handle Speech & Audio Playback
  const playCurrentTrackAudio = useCallback((track: Affirmation | Shloka | Stotram, type: 'affirmation' | 'shloka' | 'stotram') => {
    // 1. Start Ambient Soundscape if active
    if (activeSoundscape !== 'none') {
      soundEngine.startSoundscape(activeSoundscape, ambientVolume);
    }

    // 2. Play using specialized soundEngine methods
    if (type === 'affirmation') {
      soundEngine.speakManifestation((track as Affirmation).text, {
        rate: speechRate,
        volume: speechVolume,
        voiceStyle,
        onStart: () => setIsPlaying(true),
        onEnd: () => {
          setIsPlaying(false);
          setAffirmations(prev =>
            prev.map(a => a.id === track.id ? { ...a, playCount: a.playCount + 1 } : a)
          );
        },
        onError: () => setIsPlaying(false)
      });
    } else if (type === 'shloka') {
      const sh = track as Shloka;
      soundEngine.chantSacred({
        title: sh.title,
        chantText: sh.transliteration,
        meaningText: sh.englishMeaning,
        includeMeaning: true,
        rate: speechRate,
        volume: speechVolume,
        voiceStyle,
        onStart: () => setIsPlaying(true),
        onEnd: () => {
          setIsPlaying(false);
          setShlokas(prev =>
            prev.map(s => s.id === track.id ? { ...s, playCount: s.playCount + 1 } : s)
          );
        },
        onError: () => setIsPlaying(false)
      });
    } else if (type === 'stotram') {
      const st = track as Stotram;
      const combinedChant = st.verses.map((v, i) => `Verse ${i + 1}. ${v.transliteration}`).join('\n\n');
      soundEngine.chantSacred({
        title: st.title,
        chantText: combinedChant,
        meaningText: st.englishMeaning || st.significance,
        includeMeaning: false,
        rate: speechRate,
        volume: speechVolume,
        voiceStyle,
        onStart: () => setIsPlaying(true),
        onEnd: () => {
          setIsPlaying(false);
          setStotras(prev =>
            prev.map(item => item.id === track.id ? { ...item, playCount: item.playCount + 1 } : item)
          );
        },
        onError: () => setIsPlaying(false)
      });
    }
  }, [activeSoundscape, ambientVolume, speechRate, speechVolume, voiceStyle]);

  const handlePlayAffirmation = useCallback((item: Affirmation) => {
    setCurrentTrack(item);
    setTrackType('affirmation');
    setIsPlaying(true);
    playCurrentTrackAudio(item, 'affirmation');
  }, [playCurrentTrackAudio]);

  const handlePlayShloka = useCallback((item: Shloka) => {
    setCurrentTrack(item);
    setTrackType('shloka');
    setTargetRepetitions(item.recommendedCount);
    setCurrentRepetition(1);
    setIsPlaying(true);
    playCurrentTrackAudio(item, 'shloka');
  }, [playCurrentTrackAudio]);

  const handlePlayStotram = useCallback((item: Stotram, verseIndex?: number) => {
    setCurrentTrack(item);
    setTrackType('stotram');
    setTargetRepetitions(item.recommendedCount || item.recommendedRepetition || 3);
    setCurrentRepetition(1);
    setIsPlaying(true);

    if (activeSoundscape !== 'none') {
      soundEngine.startSoundscape(activeSoundscape, ambientVolume);
    }

    const chantText = typeof verseIndex === 'number' && item.verses[verseIndex]
      ? `${item.title}. Verse ${verseIndex + 1}. ${item.verses[verseIndex].transliteration}. Meaning: ${item.verses[verseIndex].englishMeaning}`
      : `${item.title}. ${item.verses.map((v, i) => `Verse ${i + 1}. ${v.transliteration}`).join('. ')}`;

    soundEngine.chantSacred({
      title: item.title,
      chantText,
      rate: speechRate,
      volume: speechVolume,
      voiceStyle,
      onStart: () => setIsPlaying(true),
      onEnd: () => {
        setIsPlaying(false);
        setStotras(prev =>
          prev.map(st => st.id === item.id ? { ...st, playCount: st.playCount + 1 } : st)
        );
      },
      onError: () => setIsPlaying(false)
    });
  }, [activeSoundscape, ambientVolume, speechRate, speechVolume, voiceStyle]);

  const handleTogglePlay = useCallback(() => {
    if (!currentTrack) {
      if (affirmations[0]) handlePlayAffirmation(affirmations[0]);
      return;
    }

    if (isPlaying) {
      soundEngine.stopSpeech();
      soundEngine.stopAmbient();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      playCurrentTrackAudio(currentTrack, trackType);
    }
  }, [currentTrack, isPlaying, affirmations, handlePlayAffirmation, playCurrentTrackAudio, trackType]);

  const handleNextTrack = useCallback(() => {
    if (trackType === 'affirmation') {
      const idx = affirmations.findIndex(a => a.id === currentTrack?.id);
      const next = affirmations[(idx + 1) % affirmations.length];
      if (next) handlePlayAffirmation(next);
    } else if (trackType === 'shloka') {
      const idx = shlokas.findIndex(s => s.id === currentTrack?.id);
      const next = shlokas[(idx + 1) % shlokas.length];
      if (next) handlePlayShloka(next);
    } else if (trackType === 'stotram') {
      const idx = stotras.findIndex(s => s.id === currentTrack?.id);
      const next = stotras[(idx + 1) % stotras.length];
      if (next) handlePlayStotram(next);
    }
  }, [affirmations, currentTrack, handlePlayAffirmation, handlePlayShloka, handlePlayStotram, shlokas, stotras, trackType]);

  const handlePrevTrack = useCallback(() => {
    if (trackType === 'affirmation') {
      const idx = affirmations.findIndex(a => a.id === currentTrack?.id);
      const prev = affirmations[(idx - 1 + affirmations.length) % affirmations.length];
      if (prev) handlePlayAffirmation(prev);
    } else if (trackType === 'shloka') {
      const idx = shlokas.findIndex(s => s.id === currentTrack?.id);
      const prev = shlokas[(idx - 1 + shlokas.length) % shlokas.length];
      if (prev) handlePlayShloka(prev);
    } else if (trackType === 'stotram') {
      const idx = stotras.findIndex(s => s.id === currentTrack?.id);
      const prev = stotras[(idx - 1 + stotras.length) % stotras.length];
      if (prev) handlePlayStotram(prev);
    }
  }, [affirmations, currentTrack, handlePlayAffirmation, handlePlayShloka, handlePlayStotram, shlokas, stotras, trackType]);

  // Favorites Management
  const handleToggleFavorite = useCallback((id: string) => {
    setFavoriteIds(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      cryptoStorage.saveFavorites(next);
      return next;
    });
  }, []);

  // Japa Mala bead increment
  const handleIncrementRepetition = useCallback(() => {
    soundEngine.ringBell();
    setCurrentRepetition(prev => {
      if (prev >= targetRepetitions) {
        return 1;
      }
      return prev + 1;
    });
  }, [targetRepetitions]);

  const handleSetTargetRepetitions = useCallback((count: number) => {
    setTargetRepetitions(count);
    setCurrentRepetition(1);
  }, []);

  const handleResetMala = useCallback(() => {
    setCurrentRepetition(1);
  }, []);

  // Reflection saving with encryption
  const handleSaveReflection = useCallback(async (entry: DailyReflection) => {
    const updated = [entry, ...reflections];
    setReflections(updated);
    await cryptoStorage.saveReflections(updated);
  }, [reflections]);

  // Guided Journal saving & deletion with AES-GCM encryption
  const handleSaveGuidedJournal = useCallback(async (entry: GuidedJournalEntry) => {
    const updated = [entry, ...guidedJournals.filter(j => j.id !== entry.id)];
    setGuidedJournals(updated);
    await cryptoStorage.saveGuidedJournals(updated);
  }, [guidedJournals]);

  const handleDeleteGuidedJournal = useCallback(async (id: string) => {
    const updated = guidedJournals.filter(j => j.id !== id);
    setGuidedJournals(updated);
    await cryptoStorage.saveGuidedJournals(updated);
  }, [guidedJournals]);

  // Custom affirmation creation
  const handleAddCustomAffirmation = useCallback((item: Affirmation) => {
    const updated = [item, ...affirmations];
    setAffirmations(updated);
    const customList = updated.filter(a => a.isCustom);
    cryptoStorage.saveCustomAffirmations(customList);
    handleToggleFavorite(item.id);
  }, [affirmations, handleToggleFavorite]);

  // Security & Cloud Sync Handlers
  const handleLockVault = useCallback(() => {
    cryptoStorage.lockVault();
    setIsVaultLocked(true);
  }, []);

  const handleUnlockVault = useCallback(async (passphrase: string) => {
    const success = await cryptoStorage.unlockVault(passphrase);
    if (success) {
      setIsVaultLocked(false);
      const decryptedReflections = await cryptoStorage.loadReflections();
      setReflections(decryptedReflections);
      const decryptedJournals = await cryptoStorage.loadGuidedJournals();
      setGuidedJournals(decryptedJournals);
    }
    return success;
  }, []);

  const handleExportBackup = useCallback(async () => {
    await cryptoStorage.exportBackupFile();
  }, []);

  const handleCreateCloudSnapshot = useCallback(async () => {
    const snap = await cryptoStorage.createCloudBackupSnapshot(reflections);
    setCloudSnapshots(prev => [snap, ...prev]);
  }, [reflections]);

  const handleRestoreSnapshot = useCallback(async (snapshot: CloudBackupSnapshot) => {
    try {
      const restored = await cryptoStorage.decryptPayload<DailyReflection[]>(snapshot.encryptedVault);
      setReflections(restored);
      await cryptoStorage.saveReflections(restored);
    } catch {
      alert('Unable to decrypt snapshot with current session key.');
    }
  }, []);

  // Filtered favorite lists
  const favoriteAffirmations = useMemo(() => 
    affirmations.filter(a => favoriteIds.includes(a.id)),
    [affirmations, favoriteIds]
  );
  const favoriteShlokas = useMemo(() => 
    shlokas.filter(s => favoriteIds.includes(s.id)),
    [shlokas, favoriteIds]
  );
  const favoriteStotras = useMemo(() => 
    stotras.filter(st => favoriteIds.includes(st.id)),
    [stotras, favoriteIds]
  );

  const handlePlayAllFavorites = useCallback(() => {
    if (favoriteAffirmations.length > 0) {
      handlePlayAffirmation(favoriteAffirmations[0]);
    } else if (favoriteStotras.length > 0) {
      handlePlayStotram(favoriteStotras[0]);
    } else if (favoriteShlokas.length > 0) {
      handlePlayShloka(favoriteShlokas[0]);
    }
  }, [favoriteAffirmations, favoriteStotras, favoriteShlokas, handlePlayAffirmation, handlePlayStotram, handlePlayShloka]);

  const currentTheme = CATEGORY_CANVAS_THEMES[activeCategory] || CATEGORY_CANVAS_THEMES.all;
  const canvasBgClass = darkMode ? currentTheme.dark : currentTheme.light;

  return (
    <div className={`min-h-screen ${canvasBgClass} text-stone-900 dark:text-stone-100 selection:bg-amber-200 dark:selection:bg-amber-900/60 transition-all duration-700 ease-in-out relative overflow-x-hidden`}>
      {/* Dynamic Ambient Whisper Glow reacting to active affirmation category */}
      <div className={`absolute top-[-80px] right-[-60px] w-[550px] h-[550px] rounded-full ${currentTheme.orb1} blur-3xl opacity-50 pointer-events-none transition-all duration-1000 ease-in-out z-0`} />
      <div className={`absolute top-[35%] left-[-80px] w-[600px] h-[600px] rounded-full ${currentTheme.orb2} blur-3xl opacity-50 pointer-events-none transition-all duration-1000 ease-in-out z-0`} />

      <div className="relative z-10">
        {/* Top Bar Navigation */}
        <Navigation
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          darkMode={darkMode}
          setDarkMode={setDarkMode}
          isVaultLocked={isVaultLocked}
          onOpenSecurity={() => setShowSecurityModal(true)}
          onOpenBreathing={() => setShowBreathingModal(true)}
          onOpenMobileModal={() => setShowMobileModal(true)}
        />

        {/* Main Sanctuary Viewport (1440px baseline with generous breathing room) */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {activeTab === 'affirmations' && (
          <AffirmationsView
            affirmations={affirmations}
            activeCategory={activeCategory}
            setActiveCategory={setActiveCategory}
            currentTrackId={currentTrack?.id || null}
            isPlaying={isPlaying}
            onPlayAffirmation={handlePlayAffirmation}
            onToggleFavorite={handleToggleFavorite}
            onOpenCustomModal={() => setShowCustomModal(true)}
          />
        )}

        {activeTab === 'shlokas' && (
          <ShlokasView
            shlokas={shlokas}
            currentTrackId={currentTrack?.id || null}
            isPlaying={isPlaying}
            onPlayShloka={handlePlayShloka}
            onToggleFavorite={handleToggleFavorite}
            currentRepetition={currentRepetition}
            targetRepetitions={targetRepetitions}
            onIncrementRepetition={handleIncrementRepetition}
            onSetTargetRepetitions={handleSetTargetRepetitions}
            onResetMala={handleResetMala}
          />
        )}

        {activeTab === 'stotras' && (
          <StotrasView
            stotras={stotras}
            currentTrackId={currentTrack?.id || null}
            isPlaying={isPlaying}
            onPlayStotram={handlePlayStotram}
            onToggleFavorite={handleToggleFavorite}
            currentRepetition={currentRepetition}
            targetRepetitions={targetRepetitions}
            onIncrementRepetition={handleIncrementRepetition}
            onSetTargetRepetitions={handleSetTargetRepetitions}
            onResetMala={handleResetMala}
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardView
            reflections={reflections}
            onSaveReflection={handleSaveReflection}
            guidedJournals={guidedJournals}
            onSaveGuidedJournal={handleSaveGuidedJournal}
            onDeleteGuidedJournal={handleDeleteGuidedJournal}
            onOpenSecurity={() => setShowSecurityModal(true)}
            isVaultLocked={isVaultLocked}
          />
        )}

        {activeTab === 'favorites' && (
          <FavoritesView
            favoriteAffirmations={favoriteAffirmations}
            favoriteShlokas={favoriteShlokas}
            favoriteStotras={favoriteStotras}
            currentTrackId={currentTrack?.id || null}
            isPlaying={isPlaying}
            onPlayTrack={(track, type) => {
              if (type === 'affirmation') handlePlayAffirmation(track as Affirmation);
              else if (type === 'shloka') handlePlayShloka(track as Shloka);
              else if (type === 'stotram') handlePlayStotram(track as Stotram);
            }}
            onRemoveFavorite={handleToggleFavorite}
            onPlayAllFavorites={handlePlayAllFavorites}
          />
        )}
      </main>

      {/* Persistent Audio Player Bar */}
      <AudioPlayerBar
        currentTrack={currentTrack}
        trackType={trackType}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        onNext={handleNextTrack}
        onPrev={handlePrevTrack}
        onToggleFavorite={handleToggleFavorite}
        isFavorite={currentTrack ? favoriteIds.includes(currentTrack.id) : false}
        ambientVolume={ambientVolume}
        setAmbientVolume={setAmbientVolume}
        speechVolume={speechVolume}
        setSpeechVolume={setSpeechVolume}
        activeSoundscape={activeSoundscape}
        setActiveSoundscape={setActiveSoundscape}
        speechRate={speechRate}
        setSpeechRate={setSpeechRate}
        voiceStyle={voiceStyle}
        setVoiceStyle={setVoiceStyle}
        currentRepetition={currentRepetition}
        targetRepetitions={targetRepetitions}
        onIncrementRepetition={handleIncrementRepetition}
        onSetTargetRepetitions={handleSetTargetRepetitions}
      />

      {/* Security & Multi-Device Cloud Sync Modal */}
      <SecuritySyncModal
        isOpen={showSecurityModal}
        onClose={() => setShowSecurityModal(false)}
        isVaultLocked={isVaultLocked}
        onLockVault={handleLockVault}
        onUnlockVault={handleUnlockVault}
        onExportBackup={handleExportBackup}
        onCreateCloudSnapshot={handleCreateCloudSnapshot}
        cloudSnapshots={cloudSnapshots}
        onRestoreSnapshot={handleRestoreSnapshot}
      />

      {/* Guided Pranayama Breathing Modal */}
      <BreathingModal
        isOpen={showBreathingModal}
        onClose={() => setShowBreathingModal(false)}
      />

      {/* Custom Personal Affirmation Creator */}
      <CustomAffirmationModal
        isOpen={showCustomModal}
        onClose={() => setShowCustomModal(false)}
        onAddCustomAffirmation={handleAddCustomAffirmation}
      />

      {/* Mobile Share & Install Modal */}
      <MobileAccessModal
        isOpen={showMobileModal}
        onClose={() => setShowMobileModal(false)}
      />
      </div>
    </div>
  );
}
