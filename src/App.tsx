/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import { Navigation } from './components/Navigation';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PwaNotices } from './components/PwaNotices';
import { WelcomeFlow, WelcomeResult, markWelcomeDone, shouldShowWelcome } from './components/WelcomeFlow';
import { RoutinesSection } from './components/RoutinesSection';
import { SleepScreen } from './components/SleepScreen';
import {
  BUILT_IN_ROUTINES,
  Routine,
  RoutineStep,
  buildRoutineSegments,
  loadCustomRoutines,
  markRoutineDone,
  routinesDoneToday,
  saveCustomRoutines,
  stepLabel,
} from './services/routines';
import { AffirmationsView } from './components/AffirmationsView';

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
import { soundEngine, PlaybackState, ChantScript, SpeechLang, VoiceEngine } from './services/soundEngine';
import { getCloudStatus, hasSavedCloudVoice } from './services/cloudVoice';
import { buildAffirmationSegments, buildShlokaSegments, buildStotramSegments } from './services/chantBuilder';

function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage unavailable (private mode) */
  }
}
import { cryptoStorage, cleanReflections, ImportSummary, VaultLockedError } from './services/cryptoStorage';
import { activityLog } from './services/activityLog';


// Heavier tabs load on first visit, so the app opens faster (the offline worker still saves them)
const DashboardView = lazy(() => import('./components/DashboardView').then(m => ({ default: m.DashboardView })));
const StressReliefView = lazy(() => import('./components/StressReliefView').then(m => ({ default: m.StressReliefView })));
// Screens and pop-ups that are not on the first screen load on demand, so the app opens faster
const loadShlokas = () => import('./components/ShlokasView');
const loadStotras = () => import('./components/StotrasView');
const loadFavorites = () => import('./components/FavoritesView');
const loadSecurity = () => import('./components/SecuritySyncModal');
const loadBreathing = () => import('./components/BreathingModal');
const loadCustom = () => import('./components/CustomAffirmationModal');
const loadMobile = () => import('./components/MobileAccessModal');
const ShlokasView = lazy(() => loadShlokas().then(m => ({ default: m.ShlokasView })));
const StotrasView = lazy(() => loadStotras().then(m => ({ default: m.StotrasView })));
const FavoritesView = lazy(() => loadFavorites().then(m => ({ default: m.FavoritesView })));
const SecuritySyncModal = lazy(() => loadSecurity().then(m => ({ default: m.SecuritySyncModal })));
const BreathingModal = lazy(() => loadBreathing().then(m => ({ default: m.BreathingModal })));
const CustomAffirmationModal = lazy(() => loadCustom().then(m => ({ default: m.CustomAffirmationModal })));
const MobileAccessModal = lazy(() => loadMobile().then(m => ({ default: m.MobileAccessModal })));

// Once the first screen is up and the browser is idle, fetch the rest in the background,
// so switching tabs or opening a pop-up later is instant even on a first visit
if (typeof window !== 'undefined') {
  const prefetch = () =>
    [loadShlokas, loadStotras, loadFavorites, loadSecurity, loadBreathing, loadCustom, loadMobile,
      () => import('./components/DashboardView'), () => import('./components/StressReliefView')]
      .forEach(load => load().catch(() => { /* offline: loads when first opened */ }));
  window.addEventListener('load', () => {
    if ('requestIdleCallback' in window) requestIdleCallback(prefetch, { timeout: 4000 });
    else setTimeout(prefetch, 2000);
  }, { once: true });
}

/** True from the first time `open` is true: a lazy pop-up is fetched on first open, then stays mounted. */
function useOpenedOnce(open: boolean): boolean {
  const [opened, setOpened] = useState(open);
  if (open && !opened) setOpened(true);
  return opened || open;
}
/** Play counts come from what this person actually played (0 on a fresh install). */
function withRealPlayCounts<T extends { id: string; playCount: number }>(items: T[]): T[] {
  const counts = activityLog.playCounts();
  return items.map(item => ({ ...item, playCount: counts[item.id] || 0 }));
}

/** Soft coloured light that drifts behind the page, tinted by the chosen focus energy. */
const CATEGORY_CANVAS_THEMES: Record<Category, { orb1: string; orb2: string; orb3: string }> = {
  all: { orb1: 'bg-amber-300/40', orb2: 'bg-rose-300/35', orb3: 'bg-violet-200/40' },
  beauty: { orb1: 'bg-pink-300/40', orb2: 'bg-rose-200/45', orb3: 'bg-amber-200/40' },
  abundance: { orb1: 'bg-amber-300/45', orb2: 'bg-yellow-200/45', orb3: 'bg-orange-200/40' },
  peace: { orb1: 'bg-teal-200/45', orb2: 'bg-sky-200/40', orb3: 'bg-emerald-200/40' },
  'self-love': { orb1: 'bg-rose-300/40', orb2: 'bg-fuchsia-200/40', orb3: 'bg-pink-200/40' },
  health: { orb1: 'bg-emerald-200/45', orb2: 'bg-lime-200/40', orb3: 'bg-teal-200/40' },
  morning: { orb1: 'bg-orange-300/40', orb2: 'bg-amber-200/45', orb3: 'bg-rose-200/35' },
  manifestation: { orb1: 'bg-violet-300/40', orb2: 'bg-fuchsia-200/40', orb3: 'bg-indigo-200/35' },
  gratitude: { orb1: 'bg-lime-200/45', orb2: 'bg-amber-200/40', orb3: 'bg-emerald-200/40' },
  evening: { orb1: 'bg-indigo-300/35', orb2: 'bg-violet-200/40', orb3: 'bg-rose-200/35' },
};

const TABS = ['affirmations', 'shlokas', 'stotras', 'stress-relief', 'dashboard', 'favorites'] as const;
type AppTab = (typeof TABS)[number];

/** The tab named in the address (#stotras…); the home tab has no hash. */
function tabFromHash(): AppTab {
  const hash = typeof window === 'undefined' ? '' : window.location.hash.slice(1);
  return (TABS as readonly string[]).includes(hash) ? (hash as AppTab) : 'affirmations';
}

export default function App() {
  // Navigation & Tabs. Each tab is a history entry, so the phone's back button goes to the
  // previous tab instead of leaving the app.
  const [activeTab, setActiveTabState] = useState<AppTab>(tabFromHash);
  const setActiveTab = useCallback((tab: AppTab) => {
    setActiveTabState(tab);
    const hash = tab === 'affirmations' ? '' : `#${tab}`;
    if (window.location.hash !== hash) {
      window.history.pushState(null, '', hash || window.location.pathname + window.location.search);
    }
  }, []);
  useEffect(() => {
    const onPop = () => setActiveTabState(tabFromHash());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const [activeCategory, setActiveCategory] = useState<Category>('all');

  // Dark Mode
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const stored = readStored('prana_dark_mode_v1');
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
    writeStored('prana_dark_mode_v1', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  // Data Collections
  const [affirmations, setAffirmations] = useState<Affirmation[]>(() => withRealPlayCounts(INITIAL_AFFIRMATIONS));
  const [shlokas, setShlokas] = useState<Shloka[]>(() => withRealPlayCounts(SACRED_SHLOKAS));
  const [stotras, setStotras] = useState<Stotram[]>(() => withRealPlayCounts(GRAND_STOTRAS));
  const [reflections, setReflections] = useState<DailyReflection[]>([]);
  const [guidedJournals, setGuidedJournals] = useState<GuidedJournalEntry[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [cloudSnapshots, setCloudSnapshots] = useState<CloudBackupSnapshot[]>([]);
  // With a personal passphrase the journal starts locked on every visit
  const [isVaultLocked, setIsVaultLocked] = useState<boolean>(() => cryptoStorage.isLocked());
  const [hasPassphrase, setHasPassphrase] = useState<boolean>(() => cryptoStorage.hasPassphrase());

  // Audio Playback & Voice Persona State
  const [currentTrack, setCurrentTrack] = useState<(Affirmation | Shloka | Stotram) | null>(null);
  const [trackType, setTrackType] = useState<'affirmation' | 'shloka' | 'stotram'>('affirmation');
  const [voiceStyle, setVoiceStyle] = useState<VoiceStyle>(() =>
    readStored('prana_voice_style_v1') === 'vedic-chant' ? 'vedic-chant' : 'female-soothing'
  );
  const [chantScript, setChantScript] = useState<ChantScript>(() =>
    readStored('prana_chant_script_v1') === 'telugu' ? 'telugu' : 'sanskrit'
  );
  const [voiceOverrides, setVoiceOverrides] = useState<Partial<Record<SpeechLang, string | null>>>(() => {
    try {
      return JSON.parse(readStored('prana_voice_overrides_v1') || '{}');
    } catch {
      return {};
    }
  });

  const [voiceEngine, setVoiceEngine] = useState<VoiceEngine>(() =>
    readStored('prana_voice_engine_v1') === 'gemini' ? 'gemini' : 'device'
  );
  const [cloudVoiceOverrides, setCloudVoiceOverrides] = useState<Partial<Record<SpeechLang, string | null>>>(() => {
    try {
      return JSON.parse(readStored('prana_cloud_voices_v1') || '{}');
    } catch {
      return {};
    }
  });
  // Is Gemini configured on the server? (null = still checking)
  const [cloudAvailable, setCloudAvailable] = useState<boolean | null>(null);
  useEffect(() => {
    // Offline, keep Gemini selected if it worked before: lines saved on this device still
    // play, and the rest fall back to the device voice. Check again when back online.
    const check = (refresh: boolean) =>
      getCloudStatus(refresh).then(s => setCloudAvailable(s.enabled || (!navigator.onLine && hasSavedCloudVoice())));
    check(false);
    const onOnline = () => check(true);
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, []);
  const effectiveEngine: VoiceEngine = voiceEngine === 'gemini' && cloudAvailable ? 'gemini' : 'device';

  useEffect(() => {
    writeStored('prana_voice_engine_v1', voiceEngine);
    writeStored('prana_cloud_voices_v1', JSON.stringify(cloudVoiceOverrides));
  }, [voiceEngine, cloudVoiceOverrides]);

  useEffect(() => {
    writeStored('prana_voice_style_v1', voiceStyle);
    writeStored('prana_chant_script_v1', chantScript);
    writeStored('prana_voice_overrides_v1', JSON.stringify(voiceOverrides));
  }, [voiceStyle, chantScript, voiceOverrides]);

  const [ambientVolume, setAmbientVolume] = useState<number>(0.35);
  const [speechVolume, setSpeechVolume] = useState<number>(1.0);
  const [speechRate, setSpeechRate] = useState<number>(0.9);
  const [activeSoundscape, setActiveSoundscape] = useState<SoundscapeType>('om-drone');

  // Single source of truth for what is playing comes from the sound engine
  const [playback, setPlayback] = useState<PlaybackState>(() => soundEngine.getState());
  useEffect(() => soundEngine.subscribe(setPlayback), []);
  const isMainActive = playback.owner === 'main' && playback.status !== 'idle';
  const isPlaying = isMainActive && playback.status === 'playing';
  const isPaused = isMainActive && playback.status === 'paused';

  // Count real listening time (only while a recitation is actually playing)
  useEffect(() => {
    if (!isPlaying) return;
    let last = Date.now();
    const flush = () => {
      const now = Date.now();
      activityLog.addListening((now - last) / 1000);
      last = now;
    };
    const id = window.setInterval(flush, 15_000);
    return () => {
      window.clearInterval(id);
      flush();
    };
  }, [isPlaying]);
  const activeVerseIndex = isMainActive ? playback.meta?.verseIndex ?? null : null;

  // Push settings into the engine; they apply live to the next spoken line
  useEffect(() => {
    soundEngine.configureVoice({
      rate: speechRate,
      volume: speechVolume,
      style: voiceStyle,
      voiceOverrides,
      engine: effectiveEngine,
      cloudVoiceOverrides,
    });
  }, [speechRate, speechVolume, voiceStyle, voiceOverrides, effectiveEngine, cloudVoiceOverrides]);
  useEffect(() => {
    soundEngine.configureAmbient(activeSoundscape, ambientVolume);
  }, [activeSoundscape, ambientVolume]);

  // Sleep timer: stop all audio automatically after a chosen number of minutes
  const [sleepEndsAt, setSleepEndsAt] = useState<number | null>(null);
  const [sleepRepeat, setSleepRepeat] = useState<boolean>(() => readStored('prana_sleep_repeat_v1') !== 'off');
  const [sleepNow, setSleepNow] = useState<number>(() => Date.now());
  const [lastSleepMinutes, setLastSleepMinutes] = useState<number>(() => {
    const n = parseInt(readStored('prana_sleep_minutes_v1') || '', 10);
    return Number.isFinite(n) && n > 0 ? n : 20;
  });

  useEffect(() => {
    writeStored('prana_sleep_repeat_v1', sleepRepeat ? 'on' : 'off');
  }, [sleepRepeat]);

  // Keep the recitation going round until the timer ends
  useEffect(() => {
    soundEngine.setRepeat(sleepEndsAt !== null && sleepRepeat);
  }, [sleepEndsAt, sleepRepeat]);

  useEffect(() => {
    if (sleepEndsAt === null) return;
    // Compare against the wall clock: timers are throttled in background tabs
    const tick = () => {
      const now = Date.now();
      setSleepNow(now);
      if (now >= sleepEndsAt) {
        setSleepEndsAt(null);
        soundEngine.sleepStop();
        window.dispatchEvent(new Event('prana:sleep-timer-ended'));
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [sleepEndsAt]);

  const handleStartSleepTimer = useCallback((minutes: number) => {
    const m = Math.max(1, Math.min(600, Math.round(minutes)));
    setLastSleepMinutes(m);
    writeStored('prana_sleep_minutes_v1', String(m));
    const now = Date.now();
    setSleepNow(now);
    setSleepEndsAt(now + m * 60_000);
  }, []);

  const handleExtendSleepTimer = useCallback((minutes: number) => {
    setSleepEndsAt(prev => (prev === null ? prev : prev + minutes * 60_000));
  }, []);

  const handleCancelSleepTimer = useCallback(() => setSleepEndsAt(null), []);

  // Dark bedside screen (opened from the sleep timer)
  const [showSleepScreen, setShowSleepScreen] = useState(false);
  const [sleepDimOnStart, setSleepDimOnStart] = useState<boolean>(() => readStored('prana_sleep_dim_v1') !== 'off');
  useEffect(() => {
    writeStored('prana_sleep_dim_v1', sleepDimOnStart ? 'on' : 'off');
  }, [sleepDimOnStart]);
  const handleOpenSleepScreen = useCallback(() => setShowSleepScreen(true), []);
  const handleCloseSleepScreen = useCallback(() => setShowSleepScreen(false), []);
  /** Tap on the sleep screen: everything fades out and the timer is cancelled */
  const handleSleepScreenStop = useCallback(() => {
    setSleepEndsAt(null);
    soundEngine.sleepStop(2);
    window.dispatchEvent(new Event('prana:sleep-timer-ended')); // also pauses a YouTube recording
    setShowSleepScreen(false);
  }, []);

  const sleepRemainingMs = sleepEndsAt === null ? null : Math.max(0, sleepEndsAt - sleepNow);

  // Japa Mala State (for Chants)
  const [currentRepetition, setCurrentRepetition] = useState<number>(1);
  const [targetRepetitions, setTargetRepetitions] = useState<number>(21);

  // Modals
  const [showSecurityModal, setShowSecurityModal] = useState<boolean>(false);
  const [showBreathingModal, setShowBreathingModal] = useState<boolean>(false);
  const [showCustomModal, setShowCustomModal] = useState<boolean>(false);
  const [showMobileModal, setShowMobileModal] = useState<boolean>(false);
  const securityOpened = useOpenedOnce(showSecurityModal);
  const breathingOpened = useOpenedOnce(showBreathingModal);
  const customOpened = useOpenedOnce(showCustomModal);
  const mobileOpened = useOpenedOnce(showMobileModal);
  // First-run welcome (fresh installs only; decided before any settings are written)
  const [showWelcome, setShowWelcome] = useState<boolean>(() => shouldShowWelcome());

  // Initialize data on mount
  useEffect(() => {
    const loadAllData = async () => {
      const storedFavorites = cryptoStorage.loadFavorites();
      setFavoriteIds(storedFavorites);

      const custom = cryptoStorage.loadCustomAffirmations();
      if (custom.length > 0) {
        setAffirmations(prev => [...withRealPlayCounts(custom), ...prev]);
      }

      const loadedReflections = await cryptoStorage.loadReflections();
      setReflections(loadedReflections);

      const loadedJournals = await cryptoStorage.loadGuidedJournals();
      setGuidedJournals(loadedJournals);

      const snapshots = cryptoStorage.loadCloudBackups();
      setCloudSnapshots(snapshots);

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

  // In an affirmation flow or a routine the engine moves from one item to the next;
  // keep the player bar and the highlighted card in sync with it.
  useEffect(() => {
    const id = playback.owner === 'main' ? playback.meta?.trackId : undefined;
    if (!id || id === currentTrack?.id) return;
    const aff = affirmations.find(a => a.id === id);
    const sh = aff ? undefined : shlokas.find(s => s.id === id);
    const st = aff || sh ? undefined : stotras.find(s => s.id === id);
    const found = aff || sh || st;
    if (found) {
      setCurrentTrack(found);
      setTrackType(aff ? 'affirmation' : sh ? 'shloka' : 'stotram');
    }
  }, [playback.owner, playback.meta?.trackId, currentTrack?.id, affirmations, shlokas, stotras]);

  const handleTrackComplete = useCallback((type: 'affirmation' | 'shloka' | 'stotram', id: string) => {
    activityLog.recordCompletion(type === 'affirmation' ? 'affirmation' : 'chant', id);
    if (type === 'affirmation') {
      setAffirmations(prev => prev.map(a => (a.id === id ? { ...a, playCount: a.playCount + 1 } : a)));
    } else if (type === 'shloka') {
      setShlokas(prev => prev.map(s => (s.id === id ? { ...s, playCount: s.playCount + 1 } : s)));
    } else {
      setStotras(prev => prev.map(s => (s.id === id ? { ...s, playCount: s.playCount + 1 } : s)));
    }
  }, []);

  const startTrack = useCallback((
    track: Affirmation | Shloka | Stotram,
    type: 'affirmation' | 'shloka' | 'stotram',
    opts: { verseIndex?: number; flow?: Affirmation[] } = {}
  ) => {
    if (type !== 'affirmation' && track.id !== currentTrack?.id) {
      const target = type === 'shloka'
        ? (track as Shloka).recommendedCount
        : (track as Stotram).recommendedCount || (track as Stotram).recommendedRepetition || 3;
      setTargetRepetitions(target);
      setCurrentRepetition(1);
    }
    setCurrentTrack(track);
    setTrackType(type);

    const segments = type === 'affirmation'
      ? buildAffirmationSegments(opts.flow && opts.flow.length ? opts.flow : [track as Affirmation])
      : type === 'shloka'
        ? buildShlokaSegments(track as Shloka, chantScript)
        : buildStotramSegments(track as Stotram, chantScript, opts.verseIndex);

    soundEngine.play(segments, {
      owner: 'main',
      withAmbient: true,
      ringBell: type !== 'affirmation',
      onTrackComplete: id => handleTrackComplete(type, id),
    });
  }, [chantScript, currentTrack?.id, handleTrackComplete, effectiveEngine]);

  /**
   * While nothing is playing, the player bar follows what is on screen, so its
   * Play button starts the shloka or stotram you are looking at. It never
   * interrupts something that is already playing or paused.
   */
  const handleBrowse = useCallback((track: Affirmation | Shloka | Stotram, type: 'affirmation' | 'shloka' | 'stotram') => {
    if (isMainActive || track.id === currentTrack?.id) return;
    if (type !== 'affirmation') {
      const target = type === 'shloka'
        ? (track as Shloka).recommendedCount
        : (track as Stotram).recommendedCount || (track as Stotram).recommendedRepetition || 3;
      setTargetRepetitions(target);
      setCurrentRepetition(1);
    }
    setCurrentTrack(track);
    setTrackType(type);
  }, [isMainActive, currentTrack?.id]);
  const handleBrowseShloka = useCallback((s: Shloka) => handleBrowse(s, 'shloka'), [handleBrowse]);
  const handleBrowseStotram = useCallback((s: Stotram) => handleBrowse(s, 'stotram'), [handleBrowse]);

  // Back on the affirmations page with nothing playing: the bar offers an affirmation again
  useEffect(() => {
    if (activeTab === 'affirmations' && !isMainActive && trackType !== 'affirmation' && affirmations[0]) {
      setCurrentTrack(affirmations[0]);
      setTrackType('affirmation');
    }
  }, [activeTab, isMainActive, trackType, affirmations]);

  /** Tapping the item that is already playing pauses / resumes it instead of restarting. */
  const isActiveTrack = useCallback(
    (id: string) => isMainActive && currentTrack?.id === id,
    [isMainActive, currentTrack?.id]
  );

  const handlePlayAffirmation = useCallback((item: Affirmation) => {
    if (isActiveTrack(item.id)) soundEngine.togglePause();
    else startTrack(item, 'affirmation');
  }, [isActiveTrack, startTrack]);

  const handlePlayAffirmationFlow = useCallback((items: Affirmation[]) => {
    if (items.length === 0) return;
    startTrack(items[0], 'affirmation', { flow: items });
  }, [startTrack]);

  const handlePlayShloka = useCallback((item: Shloka) => {
    if (isActiveTrack(item.id)) soundEngine.togglePause();
    else startTrack(item, 'shloka');
  }, [isActiveTrack, startTrack]);

  const handlePlayStotram = useCallback((item: Stotram, verseIndex?: number) => {
    if (isActiveTrack(item.id)) {
      if (typeof verseIndex === 'number' && verseIndex !== activeVerseIndex) {
        // Jump within the running recitation
        if (!soundEngine.seekToMeta(m => m?.verseIndex === verseIndex)) {
          startTrack(item, 'stotram', { verseIndex });
          return;
        }
        if (isPaused) soundEngine.resume();
        return;
      }
      soundEngine.togglePause();
      return;
    }
    startTrack(item, 'stotram', { verseIndex });
  }, [activeVerseIndex, isActiveTrack, isPaused, startTrack]);

  const handleTogglePlay = useCallback(() => {
    if (isMainActive) {
      soundEngine.togglePause();
      return;
    }
    const track = currentTrack ?? affirmations[0];
    if (track) startTrack(track, currentTrack ? trackType : 'affirmation');
  }, [affirmations, currentTrack, isMainActive, startTrack, trackType]);

  const handleStop = useCallback(() => {
    soundEngine.stop();
  }, []);

  const stepTrack = useCallback((direction: 1 | -1) => {
    const list: Array<Affirmation | Shloka | Stotram> =
      trackType === 'affirmation' ? affirmations : trackType === 'shloka' ? shlokas : stotras;
    if (list.length === 0) return;
    const idx = list.findIndex(a => a.id === currentTrack?.id);
    startTrack(list[(idx + direction + list.length) % list.length], trackType);
  }, [affirmations, currentTrack?.id, shlokas, startTrack, stotras, trackType]);

  const handleNextTrack = useCallback(() => stepTrack(1), [stepTrack]);
  const handlePrevTrack = useCallback(() => stepTrack(-1), [stepTrack]);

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
  /** Run a journal write; if the vault is locked (or unreadable) ask for the passphrase instead. */
  const guardedWrite = useCallback(async (write: () => Promise<void>): Promise<boolean> => {
    if (cryptoStorage.isLocked()) {
      setShowSecurityModal(true);
      return false;
    }
    try {
      await write();
      return true;
    } catch (err) {
      console.warn('[vault] not saved:', (err as Error).message);
      if (err instanceof VaultLockedError) setShowSecurityModal(true);
      else alert('Could not save: this browser’s storage is full. Download a backup file from Privacy & Backup to keep your entries safe, then free up space in this browser.');
      return false;
    }
  }, []);

  const handleSaveReflection = useCallback(async (entry: DailyReflection) => {
    const updated = [entry, ...reflections];
    const saved = await guardedWrite(() => cryptoStorage.saveReflections(updated));
    if (saved) setReflections(updated);
    return saved;
  }, [reflections, guardedWrite]);

  // Guided Journal saving & deletion with AES-GCM encryption
  const handleSaveGuidedJournal = useCallback(async (entry: GuidedJournalEntry) => {
    const updated = [entry, ...guidedJournals.filter(j => j.id !== entry.id)];
    const saved = await guardedWrite(() => cryptoStorage.saveGuidedJournals(updated));
    if (saved) setGuidedJournals(updated);
    return saved;
  }, [guidedJournals, guardedWrite]);

  const handleDeleteGuidedJournal = useCallback(async (id: string) => {
    const entry = guidedJournals.find(j => j.id === id);
    const updated = guidedJournals.filter(j => j.id !== id);
    if (!(await guardedWrite(() => cryptoStorage.saveGuidedJournals(updated)))) return;
    setGuidedJournals(updated);

    // Three Good Things also saved a copy into Daily Reflections; remove that too
    if (entry && id.startsWith('journal_3gt_')) {
      const twinId = 'ref_3gt_' + id.slice('journal_3gt_'.length);
      const isTwin = (r: DailyReflection) =>
        r.id === twinId ||
        // entries saved before both copies shared one timestamp
        (r.id.startsWith('ref_3gt_') && r.date === entry.date && r.guidedJournalNotes === entry.responseContent);
      const remaining = reflections.filter(r => !isTwin(r));
      if (remaining.length !== reflections.length && (await guardedWrite(() => cryptoStorage.saveReflections(remaining)))) {
        setReflections(remaining);
      }
    }
  }, [guidedJournals, reflections, guardedWrite]);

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
    if (!cryptoStorage.lockVault()) return;
    setIsVaultLocked(true);
    // Take decrypted entries out of memory and off the screen
    setReflections([]);
    setGuidedJournals([]);
  }, []);

  const reloadVault = useCallback(async () => {
    setReflections(await cryptoStorage.loadReflections());
    setGuidedJournals(await cryptoStorage.loadGuidedJournals());
    setCloudSnapshots(cryptoStorage.loadCloudBackups());
  }, []);

  const handleSetPassphrase = useCallback(async (passphrase: string) => {
    await cryptoStorage.setPassphrase(passphrase);
    setHasPassphrase(true);
    setIsVaultLocked(false);
    await reloadVault();
  }, [reloadVault]);

  /** Merge a downloaded backup back in; nothing already here is removed. */
  const handleImportBackup = useCallback(async (fileText: string, passphrase?: string): Promise<ImportSummary> => {
    const summary = await cryptoStorage.importBackup(fileText, passphrase);
    await reloadVault();
    setFavoriteIds(cryptoStorage.loadFavorites());
    // importBackup saved the merged routines; pick them up, or the next routine save overwrites them
    setCustomRoutines(loadCustomRoutines());
    const custom = cryptoStorage.loadCustomAffirmations();
    setAffirmations(prev => {
      const have = new Set(prev.map(a => a.id));
      const added = withRealPlayCounts(custom.filter(a => !have.has(a.id)));
      return added.length ? [...added, ...prev] : prev;
    });
    return summary;
  }, [reloadVault]);

  const handleRemovePassphrase = useCallback(async () => {
    await cryptoStorage.removePassphrase();
    setHasPassphrase(false);
    setIsVaultLocked(false);
    await reloadVault();
  }, [reloadVault]);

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
    if (cryptoStorage.isLocked()) return;
    await cryptoStorage.createCloudBackupSnapshot(reflections);
    // Re-read: older snapshots may have been dropped to make room
    setCloudSnapshots(cryptoStorage.loadCloudBackups());
  }, [reflections]);

  /** Bring back reflections from a snapshot. Entries already here are kept, so nothing written since is lost. */
  const handleRestoreSnapshot = useCallback(async (snapshot: CloudBackupSnapshot) => {
    if (!window.confirm(`Restore reflections from the snapshot of ${snapshot.formattedDate}? Entries missing from your journal will be added back; nothing you have now is removed.`)) return;
    let restored: DailyReflection[];
    try {
      restored = await cryptoStorage.decryptPayload<DailyReflection[]>(snapshot.encryptedVault);
    } catch {
      alert('Unable to decrypt snapshot with current session key.');
      return;
    }
    const current = await cryptoStorage.loadReflections();
    const have = new Set(current.map(r => r.id));
    const missing = cleanReflections(restored).filter(r => !have.has(r.id));
    if (missing.length === 0) {
      alert('Your journal already has every reflection in this snapshot.');
      return;
    }
    const merged = [...missing, ...current].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    try {
      await cryptoStorage.saveReflections(merged);
    } catch {
      alert('Could not save the restored reflections. Your journal was not changed.');
      return;
    }
    setReflections(merged);
    alert(`Restored ${missing.length} reflection${missing.length === 1 ? '' : 's'}.`);
  }, []);

  // Filtered favorite lists
  // ---------------------------------------------------------------- Daily routines
  const [customRoutines, setCustomRoutines] = useState<Routine[]>(() => loadCustomRoutines());
  const [doneToday, setDoneToday] = useState<Set<string>>(() => routinesDoneToday());
  // Re-check when the app is opened again, so yesterday's ticks clear after midnight
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') setDoneToday(routinesDoneToday());
    };
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  const routines = useMemo(() => [...BUILT_IN_ROUTINES, ...customRoutines], [customRoutines]);
  const routineLib = useMemo(
    () => ({ affirmations, shlokas, stotras, favoriteIds }),
    [affirmations, shlokas, stotras, favoriteIds]
  );
  const activeRoutineId = isMainActive ? playback.meta?.routineId ?? null : null;
  const activeRoutineStep = isMainActive ? playback.meta?.routineStep ?? null : null;
  const activeRoutine = activeRoutineId ? routines.find(r => r.id === activeRoutineId) ?? null : null;

  const handlePlayRoutine = useCallback((routine: Routine) => {
    const segments = buildRoutineSegments(routine, routineLib, chantScript);
    if (segments.length === 0) return;
    soundEngine.play(segments, {
      owner: 'main',
      withAmbient: true,
      ringBell: true,
      onTrackComplete: id =>
        handleTrackComplete(id.startsWith('shloka_') ? 'shloka' : id.startsWith('stotram_') ? 'stotram' : 'affirmation', id),
      onFinish: reason => {
        if (reason !== 'completed') return;
        markRoutineDone(routine.id);
        setDoneToday(routinesDoneToday());
      },
    });
  }, [routineLib, chantScript, handleTrackComplete]);

  const handleSaveRoutine = useCallback((routine: Routine) => {
    setCustomRoutines(prev => {
      const next = prev.some(r => r.id === routine.id) ? prev.map(r => (r.id === routine.id ? routine : r)) : [...prev, routine];
      saveCustomRoutines(next);
      return next;
    });
  }, []);

  const handleDeleteRoutine = useCallback((id: string) => {
    if (activeRoutineId === id) soundEngine.stop();
    setCustomRoutines(prev => {
      const next = prev.filter(r => r.id !== id);
      saveCustomRoutines(next);
      return next;
    });
  }, [activeRoutineId]);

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

  /** Everything saved, in one session: affirmations, then shlokas, then stotras (all verses). */
  const handlePlayAllFavorites = useCallback(() => {
    const steps: RoutineStep[] = [
      ...(favoriteAffirmations.length ? [{ kind: 'affirmations', source: 'favorites', count: favoriteAffirmations.length } as const] : []),
      ...favoriteShlokas.map(s => ({ kind: 'shloka', id: s.id }) as const),
      ...favoriteStotras.map(s => ({ kind: 'stotram', id: s.id, verses: 0 }) as const),
    ];
    const segments = buildRoutineSegments({ id: 'favorites_all', name: 'All saved', icon: 'heart', steps }, routineLib, chantScript);
    if (segments.length === 0) return;
    soundEngine.play(segments, {
      owner: 'main',
      withAmbient: true,
      ringBell: true,
      onTrackComplete: id =>
        handleTrackComplete(id.startsWith('shloka_') ? 'shloka' : id.startsWith('stotram_') ? 'stotram' : 'affirmation', id),
    });
  }, [favoriteAffirmations, favoriteStotras, favoriteShlokas, routineLib, chantScript, handleTrackComplete]);

  /** Apply the welcome choices and take the user straight to what they came for. */
  const handleWelcomeDone = useCallback(({ goal, startNow }: WelcomeResult) => {
    markWelcomeDone(goal);
    setShowWelcome(false);
    if (!goal) return;
    const playCategory = (category: Category) => {
      setActiveTab('affirmations');
      setActiveCategory(category);
      const flow = affirmations.filter(a => a.category === category);
      // Started from the button tap, so browsers allow the audio to play
      if (startNow && flow.length) handlePlayAffirmationFlow(flow);
    };
    switch (goal) {
      case 'calm':
        setActiveTab('stress-relief');
        break;
      case 'sleep':
        playCategory('evening');
        break;
      case 'devotion':
        setActiveTab('stotras');
        break;
      case 'positivity':
        playCategory('morning');
        break;
      case 'gratitude':
        setActiveTab('dashboard');
        if (startNow) {
          window.setTimeout(
            () => document.getElementById('three-good-things-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
            350
          );
        }
        break;
    }
    window.scrollTo({ top: 0 });
  }, [affirmations, handlePlayAffirmationFlow]);

  const currentTheme = CATEGORY_CANVAS_THEMES[activeTab === 'affirmations' ? activeCategory : 'all'] || CATEGORY_CANVAS_THEMES.all;

  return (
    <div className="min-h-screen text-stone-900 dark:text-stone-100 selection:bg-amber-200 dark:selection:bg-amber-900/60 relative overflow-x-clip">
      {/* Drifting coloured glows reacting to the active focus energy */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className={`absolute -top-24 -right-20 w-[560px] h-[560px] rounded-full ${currentTheme.orb1} blur-3xl transition-colors duration-1000 dark:opacity-30`} />
        <div className={`absolute top-[30%] -left-28 w-[620px] h-[620px] rounded-full ${currentTheme.orb2} blur-3xl transition-colors duration-1000 dark:opacity-30`} />
        <div className={`absolute -bottom-40 right-[15%] w-[520px] h-[520px] rounded-full ${currentTheme.orb3} blur-3xl transition-colors duration-1000 dark:opacity-30`} />
      </div>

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
        {/* A failure inside one section never takes down the player or the other tabs */}
        <ErrorBoundary section resetKey={activeTab}>
        <Suspense fallback={<div className="py-24 text-center text-sm text-stone-500 dark:text-stone-400" role="status">Loading…</div>}>
        {activeTab === 'affirmations' && (
          <AffirmationsView
            affirmations={affirmations}
            activeCategory={activeCategory}
            setActiveCategory={setActiveCategory}
            currentTrackId={currentTrack?.id || null}
            isPlaying={isPlaying}
            isPaused={isPaused}
            onPlayAffirmation={handlePlayAffirmation}
            onPlayFlow={handlePlayAffirmationFlow}
            onToggleFavorite={handleToggleFavorite}
            onOpenCustomModal={() => setShowCustomModal(true)}
          />
        )}

        {activeTab === 'shlokas' && (
          <ShlokasView
            shlokas={shlokas}
            currentTrackId={currentTrack?.id || null}
            isPlaying={isPlaying}
            isPaused={isPaused}
            onPlayShloka={handlePlayShloka}
            onBrowse={handleBrowseShloka}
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
            isPaused={isPaused}
            activeVerseIndex={activeVerseIndex}
            onPlayStotram={handlePlayStotram}
            onBrowse={handleBrowseStotram}
            onToggleFavorite={handleToggleFavorite}
            currentRepetition={currentRepetition}
            targetRepetitions={targetRepetitions}
            onIncrementRepetition={handleIncrementRepetition}
            onSetTargetRepetitions={handleSetTargetRepetitions}
            onResetMala={handleResetMala}
          />
        )}

        {activeTab === 'stress-relief' && (
          <StressReliefView />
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
            routinesSlot={
              <RoutinesSection
                routines={routines}
                lib={routineLib}
                activeRoutineId={activeRoutineId}
                activeStep={activeRoutineStep}
                isPlaying={isPlaying}
                doneToday={doneToday}
                onPlay={handlePlayRoutine}
                onTogglePause={() => soundEngine.togglePause()}
                onStop={handleStop}
                onSave={handleSaveRoutine}
                onDelete={handleDeleteRoutine}
              />
            }
            favoriteAffirmations={favoriteAffirmations}
            favoriteShlokas={favoriteShlokas}
            favoriteStotras={favoriteStotras}
            currentTrackId={currentTrack?.id || null}
            isPlaying={isPlaying}
            isPaused={isPaused}
            onPlayTrack={(track, type) => {
              if (type === 'affirmation') handlePlayAffirmation(track as Affirmation);
              else if (type === 'shloka') handlePlayShloka(track as Shloka);
              else if (type === 'stotram') handlePlayStotram(track as Stotram);
            }}
            onRemoveFavorite={handleToggleFavorite}
            onPlayAllFavorites={handlePlayAllFavorites}
          />
        )}
        </Suspense>
        </ErrorBoundary>
      </main>

      {/* Offline status and "new version ready" prompt */}
      <PwaNotices />

      {showSleepScreen && (
        <SleepScreen
          remainingMs={sleepRemainingMs}
          nowPlaying={
            !isMainActive
              ? null
              : activeRoutine
                ? activeRoutine.name
                : currentTrack
                  ? 'title' in currentTrack
                    ? currentTrack.title
                    : currentTrack.focusArea || 'Affirmations'
                  : null
          }
          onStop={handleSleepScreenStop}
          onClose={handleCloseSleepScreen}
        />
      )}

      {showWelcome && (
        <WelcomeFlow
          chantScript={chantScript}
          setChantScript={setChantScript}
          voiceStyle={voiceStyle}
          setVoiceStyle={setVoiceStyle}
          onFinish={handleWelcomeDone}
        />
      )}

      {/* Persistent Audio Player Bar */}
      <AudioPlayerBar
        currentTrack={currentTrack}
        trackType={trackType}
        isPlaying={isPlaying}
        isPaused={isPaused}
        progress={isMainActive && playback.total > 0 ? (playback.index + 1) / playback.total : 0}
        onTogglePlay={handleTogglePlay}
        onStop={handleStop}
        canStop={isMainActive}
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
        chantScript={chantScript}
        setChantScript={setChantScript}
        voiceOverrides={voiceOverrides}
        setVoiceOverride={(lang: SpeechLang, uri: string | null) => setVoiceOverrides(prev => ({ ...prev, [lang]: uri }))}
        voiceEngine={voiceEngine}
        setVoiceEngine={setVoiceEngine}
        cloudAvailable={cloudAvailable}
        cloudVoiceOverrides={cloudVoiceOverrides}
        setCloudVoiceOverride={(lang: SpeechLang, id: string | null) => setCloudVoiceOverrides(prev => ({ ...prev, [lang]: id }))}
        isLoadingVoice={isMainActive && playback.loading}
        routineStatus={
          activeRoutine && activeRoutineStep !== null && activeRoutine.steps[activeRoutineStep]
            ? {
                name: activeRoutine.name,
                step: `Step ${activeRoutineStep + 1} of ${activeRoutine.steps.length} · ${stepLabel(activeRoutine.steps[activeRoutineStep], routineLib)}`,
              }
            : null
        }
        notice={playback.notice}
        currentRepetition={currentRepetition}
        targetRepetitions={targetRepetitions}
        onIncrementRepetition={handleIncrementRepetition}
        onSetTargetRepetitions={handleSetTargetRepetitions}
        sleepRemainingMs={sleepRemainingMs}
        lastSleepMinutes={lastSleepMinutes}
        sleepRepeat={sleepRepeat}
        setSleepRepeat={setSleepRepeat}
        onStartSleepTimer={handleStartSleepTimer}
        onExtendSleepTimer={handleExtendSleepTimer}
        onCancelSleepTimer={handleCancelSleepTimer}
        onOpenSleepScreen={handleOpenSleepScreen}
        sleepDimOnStart={sleepDimOnStart}
        setSleepDimOnStart={setSleepDimOnStart}
      />

      <Suspense fallback={null}>
      {/* Security & Multi-Device Cloud Sync Modal */}
      {securityOpened && <SecuritySyncModal
        isOpen={showSecurityModal}
        onClose={() => setShowSecurityModal(false)}
        isVaultLocked={isVaultLocked}
        hasPassphrase={hasPassphrase}
        onLockVault={handleLockVault}
        onUnlockVault={handleUnlockVault}
        onSetPassphrase={handleSetPassphrase}
        onRemovePassphrase={handleRemovePassphrase}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onCreateCloudSnapshot={handleCreateCloudSnapshot}
        cloudSnapshots={cloudSnapshots}
        onRestoreSnapshot={handleRestoreSnapshot}
      />}

      {/* Guided Pranayama Breathing Modal */}
      {breathingOpened && <BreathingModal
        isOpen={showBreathingModal}
        onClose={() => setShowBreathingModal(false)}
      />}

      {/* Custom Personal Affirmation Creator */}
      {customOpened && <CustomAffirmationModal
        isOpen={showCustomModal}
        onClose={() => setShowCustomModal(false)}
        onAddCustomAffirmation={handleAddCustomAffirmation}
      />}

      {/* Mobile Share & Install Modal */}
      {mobileOpened && <MobileAccessModal
        isOpen={showMobileModal}
        onClose={() => setShowMobileModal(false)}
      />}
      </Suspense>
      </div>
    </div>
  );
}
