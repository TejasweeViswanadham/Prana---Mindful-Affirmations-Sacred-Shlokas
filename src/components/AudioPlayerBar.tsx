import React, { useEffect, useReducer, useState } from 'react';
import {
  Play,
  Pause,
  Square,
  SkipBack,
  SkipForward,
  Heart,
  Sliders,
  Bell,
  ChevronUp,
  ChevronDown,
  Info,
  Volume2,
  Sparkles,
  Smartphone,
  Loader2,
  X,
  Shuffle,
} from 'lucide-react';
import { Affirmation, Shloka, Stotram, SoundscapeType, VoiceStyle } from '../types';
import { SOUNDSCAPE_OPTIONS } from '../data/library';
import { soundEngine, ChantScript, SpeechLang, VoiceEngine } from '../services/soundEngine';
import { getCloudVoices, CloudVoiceOption } from '../services/cloudVoice';
import { resolveChantLanguage } from '../services/chantBuilder';
import { updateMediaSession } from '../services/mediaSession';
import { SoundscapeSelector } from './SoundscapeSelector';
import { SleepTimer } from './SleepTimer';

interface AudioPlayerBarProps {
  currentTrack: (Affirmation | Shloka | Stotram) | null;
  trackType: 'affirmation' | 'shloka' | 'stotram';
  isPlaying: boolean;
  isPaused: boolean;
  /** 0..1 progress through the current recitation */
  progress: number;
  onTogglePlay: () => void;
  onStop: () => void;
  canStop: boolean;
  onNext: () => void;
  onPrev: () => void;
  onToggleFavorite: (id: string) => void;
  isFavorite: boolean;
  ambientVolume: number;
  setAmbientVolume: (val: number) => void;
  speechVolume: number;
  setSpeechVolume: (val: number) => void;
  activeSoundscape: SoundscapeType;
  setActiveSoundscape: (type: SoundscapeType) => void;
  speechRate: number;
  setSpeechRate: (val: number) => void;
  voiceStyle: VoiceStyle;
  setVoiceStyle: (style: VoiceStyle) => void;
  chantScript: ChantScript;
  setChantScript: (script: ChantScript) => void;
  voiceOverrides: Partial<Record<SpeechLang, string | null>>;
  setVoiceOverride: (lang: SpeechLang, uri: string | null) => void;
  voiceEngine: VoiceEngine;
  setVoiceEngine: (engine: VoiceEngine) => void;
  /** null while checking whether the server has a Gemini key */
  cloudAvailable: boolean | null;
  cloudVoiceOverrides: Partial<Record<SpeechLang, string | null>>;
  setCloudVoiceOverride: (lang: SpeechLang, id: string | null) => void;
  isLoadingVoice: boolean;
  notice: string | null;
  currentRepetition: number;
  targetRepetitions: number;
  onIncrementRepetition: () => void;
  onSetTargetRepetitions: (count: number) => void;
  /** While a daily routine plays, the bar shows its name and current step */
  routineStatus?: { name: string; step: string } | null;
  /** null when no sleep timer is running */
  sleepRemainingMs: number | null;
  lastSleepMinutes: number;
  sleepRepeat: boolean;
  setSleepRepeat: (on: boolean) => void;
  onStartSleepTimer: (minutes: number) => void;
  onExtendSleepTimer: (minutes: number) => void;
  onCancelSleepTimer: () => void;
  onOpenSleepScreen: () => void;
  sleepDimOnStart: boolean;
  setSleepDimOnStart: (on: boolean) => void;
}

const SOUNDSCAPE_TINTS: Record<SoundscapeType, string> = {
  'om-drone': 'from-amber-100 to-orange-100',
  'singing-bowl': 'from-violet-100 to-fuchsia-100',
  'binaural-432': 'from-sky-100 to-indigo-100',
  rainfall: 'from-teal-100 to-cyan-100',
  stream: 'from-emerald-100 to-teal-100',
  'deep-pad': 'from-rose-100 to-violet-100',
  none: 'from-stone-100 to-stone-50',
};

const PREVIEW_TEXT: Record<SpeechLang, string> = {
  en: 'I am calm, I am grateful, and I am at peace.',
  sa: 'ॐ नमः शिवाय। सर्वे भवन्तु सुखिनः॥',
  te: 'ఓం నమః శివాయ। సర్వే భవంతు సుఖినః॥',
};

const pill = (active: boolean) =>
  `p-2 rounded-xl border text-left transition-colors cursor-pointer ${
    active
      ? 'bg-gradient-to-br from-amber-100 to-rose-100 dark:from-stone-800 dark:to-stone-800 border-orange-300 dark:border-amber-500/60 text-stone-900 dark:text-stone-100 font-medium shadow-xs'
      : 'bg-white/70 dark:bg-stone-900/60 border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:border-orange-200'
  }`;

export const AudioPlayerBar: React.FC<AudioPlayerBarProps> = ({
  currentTrack,
  trackType,
  isPlaying,
  isPaused,
  progress,
  onTogglePlay,
  onStop,
  canStop,
  onNext,
  onPrev,
  onToggleFavorite,
  isFavorite,
  ambientVolume,
  setAmbientVolume,
  speechVolume,
  setSpeechVolume,
  activeSoundscape,
  setActiveSoundscape,
  speechRate,
  setSpeechRate,
  voiceStyle,
  setVoiceStyle,
  chantScript,
  setChantScript,
  voiceOverrides,
  setVoiceOverride,
  voiceEngine,
  setVoiceEngine,
  cloudAvailable,
  cloudVoiceOverrides,
  setCloudVoiceOverride,
  isLoadingVoice,
  notice,
  currentRepetition,
  targetRepetitions,
  onIncrementRepetition,
  onSetTargetRepetitions,
  routineStatus,
  sleepRemainingMs,
  lastSleepMinutes,
  sleepRepeat,
  setSleepRepeat,
  onStartSleepTimer,
  onExtendSleepTimer,
  onCancelSleepTimer,
  onOpenSleepScreen,
  sleepDimOnStart,
  setSleepDimOnStart,
}) => {
  const [showMixer, setShowMixer] = useState(false);
  // Voices load asynchronously in most browsers; re-render when they arrive
  const [, forceRender] = useReducer((n: number) => n + 1, 0);
  useEffect(() => soundEngine.onVoicesChanged(forceRender), []);

  const usingGemini = voiceEngine === 'gemini' && cloudAvailable === true;
  const chantLangKey: SpeechLang = chantScript === 'telugu' ? 'te' : 'sa';
  const [cloudVoices, setCloudVoices] = useState<Partial<Record<SpeechLang, CloudVoiceOption[]>>>({});
  useEffect(() => {
    if (!usingGemini || !showMixer) return;
    let cancelled = false;
    (['en', chantLangKey] as SpeechLang[]).forEach(lang => {
      getCloudVoices(lang).then(list => {
        if (!cancelled) setCloudVoices(prev => ({ ...prev, [lang]: list }));
      });
    });
    return () => {
      cancelled = true;
    };
  }, [usingGemini, showMixer, chantLangKey]);

  if (!currentTrack) {
    return null;
  }

  const isShloka = trackType === 'shloka';
  const isStotram = trackType === 'stotram';
  const isSacred = isShloka || isStotram;
  const shloka = isShloka ? (currentTrack as Shloka) : null;
  const stotram = isStotram ? (currentTrack as Stotram) : null;
  const affirmation = trackType === 'affirmation' ? (currentTrack as Affirmation) : null;

  const chantLang: SpeechLang = chantScript === 'telugu' ? 'te' : 'sa';
  const resolvedChant = resolveChantLanguage(chantScript);
  const englishOptions = soundEngine.getVoiceOptions('en');
  const chantOptions = soundEngine.getVoiceOptions(chantLang);
  const hasIndianEnglish = soundEngine.hasIndianEnglishVoice();
  const missingIndic = resolvedChant === 'romanised';
  const teluguFallback = chantScript === 'telugu' && resolvedChant !== 'te';

  // A preview would replace (and lose) the recitation, so it is only offered when nothing is playing or paused
  const sessionActive = isPlaying || isPaused;
  const previewTitle = sessionActive ? 'Stop the current recitation to preview voices' : 'Preview this voice';
  const previewVoice = (lang: SpeechLang) => {
    if (sessionActive) return;
    soundEngine.play([{ text: PREVIEW_TEXT[lang], lang, pauseAfterMs: 400 }], { owner: 'preview' });
  };

  const currentSoundscapeOpt = SOUNDSCAPE_OPTIONS.find(o => o.id === activeSoundscape);
  const handleQuickShuffle = () => {
    const eligibleTracks = SOUNDSCAPE_OPTIONS.filter(o => o.id !== 'none');
    const filteredOthers = eligibleTracks.filter(o => o.id !== activeSoundscape);
    const pool = filteredOthers.length > 0 ? filteredOthers : eligibleTracks;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setActiveSoundscape(pick.id);
  };

  const statusLabel = isLoadingVoice ? 'Preparing voice…' : isPlaying ? 'Playing' : isPaused ? 'Paused' : null;

  // Lock screen / notification / headset buttons follow the same actions as this bar
  const mediaTitle = routineStatus
    ? routineStatus.name
    : (isShloka ? shloka?.title : isStotram ? stotram?.title : affirmation?.focusArea) || 'Affirmation';
  const mediaArtist = routineStatus ? routineStatus.step : isShloka ? 'Vedic Chant' : isStotram ? 'Stotram' : 'Affirmation';
  useEffect(() => {
    updateMediaSession(sessionActive ? { title: mediaTitle, artist: mediaArtist } : null, {
      onPlay: () => { if (isPaused) onTogglePlay(); },
      onPause: () => { if (isPlaying) onTogglePlay(); },
      onStop: () => { if (canStop) onStop(); },
      onNext,
      onPrev,
    });
  });

  return (
    <aside
      aria-label="Mindful Audio Player"
      className="fixed bottom-0 left-0 right-0 z-30 bg-gradient-to-r from-amber-50/95 via-rose-50/95 to-violet-50/95 dark:from-stone-900/95 dark:via-stone-900/95 dark:to-stone-900/95 backdrop-blur-xl border-t border-white/70 dark:border-stone-800/90 shadow-[0_-8px_30px_-12px_rgba(236,106,156,0.35)] transition-all"
    >
      {/* Recitation progress */}
      <div className="h-1 w-full bg-orange-100/70 dark:bg-stone-800" aria-hidden="true">
        <div
          className="h-full bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 transition-[width] duration-700 ease-out"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>

      {notice && (
        <div role="status" className="flex items-center justify-center gap-2 px-4 py-1.5 text-[11px] font-medium text-amber-900 dark:text-amber-100 bg-amber-100/90 dark:bg-amber-900/40">
          <Info className="w-3.5 h-3.5 shrink-0" />
          <span>{notice}</span>
          <button onClick={() => soundEngine.clearNotice()} aria-label="Dismiss" className="p-0.5 rounded hover:bg-amber-200/70 cursor-pointer">
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Expanded Soundscape & Voice Mixer Drawer */}
      {showMixer && (
        <div className="border-b border-white/70 dark:border-stone-800 p-4 sm:p-6 max-h-[65vh] overflow-y-auto">
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  Sound &amp; Voice
                </h4>
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  Background music plays only while a recitation is playing and fades out when it ends or you press stop.
                </p>
              </div>
              <button
                onClick={() => soundEngine.ringBell()}
                className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-orange-800 dark:text-amber-200 bg-orange-100/80 dark:bg-stone-800/60 hover:bg-orange-200/70 dark:hover:bg-stone-700/60 rounded-lg transition-colors cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Ring Bell</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Voice settings */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-stone-700 dark:text-stone-300">Voice</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button onClick={() => setVoiceEngine('device')} className={pill(!usingGemini)}>
                      <div className="text-[11px] font-semibold flex items-center gap-1"><Smartphone className="w-3 h-3" /> Device voice</div>
                      <div className="text-[10px] text-stone-500">Free, built into your device</div>
                    </button>
                    <button
                      onClick={() => setVoiceEngine('gemini')}
                      disabled={cloudAvailable === false}
                      className={`${pill(usingGemini)} disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      <div className="text-[11px] font-semibold flex items-center gap-1"><Sparkles className="w-3 h-3 text-orange-500" /> Gemini Indian voice</div>
                      <div className="text-[10px] text-stone-500">
                        {cloudAvailable === false ? 'Not set up (needs API key)' : cloudAvailable === null ? 'Checking…' : 'Most natural; needs internet'}
                      </div>
                    </button>
                  </div>
                  {usingGemini && (
                    <p className="text-[10px] leading-relaxed text-stone-500 dark:text-stone-400">
                      Each verse is generated once, then saved on this device and replayed for free.
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-stone-700 dark:text-stone-300">Voice character</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button onClick={() => setVoiceStyle('female-soothing')} className={pill(voiceStyle !== 'vedic-chant')}>
                      <div className="text-[11px] font-semibold">Gentle female</div>
                      <div className="text-[10px] text-stone-500">Soft, natural pace</div>
                    </button>
                    <button onClick={() => setVoiceStyle('vedic-chant')} className={pill(voiceStyle === 'vedic-chant')}>
                      <div className="text-[11px] font-semibold">Deep chanting</div>
                      <div className="text-[10px] text-stone-500">Slower, lower, male where available</div>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-stone-700 dark:text-stone-300">Chant shlokas &amp; stotras in</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button onClick={() => setChantScript('sanskrit')} className={pill(chantScript === 'sanskrit')}>
                      <div className="text-[11px] font-semibold">Sanskrit <span className="font-devanagari">संस्कृतम्</span></div>
                      <div className="text-[10px] text-stone-500">Read by a Hindi voice</div>
                    </button>
                    <button onClick={() => setChantScript('telugu')} className={pill(chantScript === 'telugu')}>
                      <div className="text-[11px] font-semibold">Telugu <span className="font-telugu">తెలుగు</span></div>
                      <div className="text-[10px] text-stone-500">Read by a Telugu voice</div>
                    </button>
                  </div>
                </div>

                {usingGemini ? ([
                  { lang: chantLang, label: chantScript === 'telugu' ? 'Telugu chanting voice (Gemini)' : 'Sanskrit chanting voice (Gemini)' },
                  { lang: 'en' as SpeechLang, label: 'English voice (Gemini)' },
                ]).map(({ lang, label }) => (
                  <div key={label} className="space-y-1">
                    <label htmlFor={`cloud-voice-${lang}`} className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                      {label}
                    </label>
                    <div className="flex items-center gap-2">
                      <select
                        id={`cloud-voice-${lang}`}
                        value={cloudVoiceOverrides[lang] ?? ''}
                        onChange={e => setCloudVoiceOverride(lang, e.target.value || null)}
                        className="flex-1 min-w-0 text-xs rounded-lg border border-stone-200 dark:border-stone-700 bg-white/80 dark:bg-stone-900 px-2 py-1.5 text-stone-800 dark:text-stone-200"
                      >
                        <option value="">Automatic — best Indian {voiceStyle === 'vedic-chant' ? 'male' : 'female'} voice</option>
                        {(cloudVoices[lang] || []).map(v => (
                          <option key={v.id} value={v.id}>
                            {v.name}{v.gender ? ` · ${v.gender}` : ''}{v.description ? ` — ${v.description}` : ''}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => previewVoice(lang)}
                        disabled={sessionActive}
                        title={previewTitle}
                        aria-label={`Preview ${label}`}
                        className="shrink-0 p-1.5 rounded-lg border border-orange-200 dark:border-stone-700 text-orange-700 dark:text-amber-300 bg-orange-50 dark:bg-stone-800 hover:bg-orange-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )) : ([
                  { lang: chantLang, label: chantScript === 'telugu' ? 'Telugu chanting voice' : 'Sanskrit chanting voice', options: chantOptions },
                  { lang: 'en' as SpeechLang, label: 'English voice (affirmations & meanings)', options: englishOptions },
                ]).map(({ lang, label, options }) => (
                  <div key={label} className="space-y-1">
                    <label htmlFor={`voice-${lang}`} className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                      {label}
                    </label>
                    <div className="flex items-center gap-2">
                      <select
                        id={`voice-${lang}`}
                        value={voiceOverrides[lang] ?? ''}
                        onChange={e => setVoiceOverride(lang, e.target.value || null)}
                        className="flex-1 min-w-0 text-xs rounded-lg border border-stone-200 dark:border-stone-700 bg-white/80 dark:bg-stone-900 px-2 py-1.5 text-stone-800 dark:text-stone-200"
                      >
                        <option value="">
                          Automatic — {options.length ? soundEngine.describeVoice(lang) : 'none installed'}
                        </option>
                        {options.map(o => (
                          <option key={o.uri} value={o.uri}>
                            {o.indian ? '🇮🇳 ' : ''}{o.label}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => previewVoice(lang)}
                        disabled={sessionActive || (options.length === 0 && lang !== 'en')}
                        title={previewTitle}
                        aria-label={`Preview ${label}`}
                        className="shrink-0 p-1.5 rounded-lg border border-orange-200 dark:border-stone-700 text-orange-700 dark:text-amber-300 bg-orange-50 dark:bg-stone-800 hover:bg-orange-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                {!usingGemini && (missingIndic || teluguFallback || !hasIndianEnglish) && (
                  <div className="flex gap-2 p-3 rounded-xl bg-amber-50 dark:bg-stone-800/70 border border-amber-200 dark:border-stone-700 text-[11px] leading-relaxed text-amber-900 dark:text-amber-100">
                    <Info className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      {missingIndic && <p><strong>No Hindi or Telugu voice found on this device</strong>, so chants are read from simplified English spelling.</p>}
                      {teluguFallback && !missingIndic && <p><strong>No Telugu voice found</strong>, so chants use the Sanskrit (Devanagari) text with a Hindi voice.</p>}
                      {!hasIndianEnglish && <p>No Indian-English voice found; affirmations use the closest available English voice.</p>}
                      <p className="mt-1">
                        {cloudAvailable ? 'Switch to the Gemini Indian voice above, or for' : 'For'} natural Indian pronunciation on this device: open the app in <strong>Microsoft Edge</strong> (includes Neerja, Swara &amp; Shruti voices), or add voices in
                        Windows <em>Settings → Time &amp; language → Speech</em>, or on Android <em>Settings → Text-to-speech → Google → Install voice data</em> (English (India), Hindi, Telugu).
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Soundscape & Mood Recommendations */}
              <div className="space-y-4">
                <SoundscapeSelector
                  activeSoundscape={activeSoundscape}
                  onSelectSoundscape={setActiveSoundscape}
                  ambientVolume={ambientVolume}
                  onVolumeChange={setAmbientVolume}
                  isPlaying={isPlaying}
                  showVolumeSlider={true}
                />

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-stone-600 dark:text-stone-400 font-medium">
                    <label htmlFor="voice-vol">Voice volume</label>
                    <span className="font-mono tabular-nums">{Math.round(speechVolume * 100)}%</span>
                  </div>
                  <input
                    id="voice-vol"
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={speechVolume}
                    onChange={e => setSpeechVolume(parseFloat(e.target.value))}
                    className="w-full accent-rose-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs text-stone-600 dark:text-stone-400 font-medium">Speaking speed</div>
                  <div className="flex items-center gap-2">
                    {[
                      { rate: 0.75, label: 'Slow' },
                      { rate: 0.9, label: 'Calm' },
                      { rate: 1.0, label: 'Natural' },
                    ].map(({ rate, label }) => (
                      <button
                        key={rate}
                        onClick={() => setSpeechRate(rate)}
                        className={`flex-1 py-1.5 text-xs rounded-lg border cursor-pointer ${
                          speechRate === rate
                            ? 'btn-sunrise text-white border-transparent font-medium'
                            : 'bg-white/70 dark:bg-stone-900 border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:bg-orange-50'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Persistent Audio Player Bar */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-2 sm:gap-4">
        {/* Track Title */}
        <div className="flex items-center gap-3 min-w-0 flex-1 sm:max-w-md">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all bg-gradient-to-br from-amber-200 via-orange-200 to-rose-200 dark:from-stone-700 dark:to-stone-800 ${
              isPlaying ? 'animate-pulse shadow-md shadow-orange-200' : ''
            }`}
          >
            <div className={`w-3 h-3 rounded-full ${isPlaying ? 'bg-orange-500' : isPaused ? 'bg-amber-400' : 'bg-rose-300'}`} />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-stone-900 dark:text-stone-100 truncate">
                {routineStatus ? routineStatus.name : isShloka ? shloka?.title : isStotram ? stotram?.title : affirmation?.focusArea || 'Affirmation'}
              </span>
              <span className="hidden sm:inline text-[10px] font-semibold text-orange-700 dark:text-amber-300 shrink-0">
                {routineStatus ? 'Routine' : isShloka ? 'Vedic Chant' : isStotram ? 'Stotram' : 'Affirmation'}
              </span>
              {statusLabel && (
                <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full shrink-0 ${isLoadingVoice ? 'bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200' : isPlaying ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200'}`}>
                  {isLoadingVoice && <Loader2 className="w-3 h-3 animate-spin" />}
                  {statusLabel}
                </span>
              )}
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400 truncate mt-0.5">
              {routineStatus
                ? routineStatus.step
                : isShloka
                ? shloka?.transliteration
                : isStotram
                  ? `${stotram?.deity ?? ''}${stotram?.author ? ' · ' + stotram.author : ''}`
                  : affirmation?.text}
            </p>
          </div>
        </div>

        {/* Japa Mala Counter (For Sacred Shlokas & Stotras) */}
        {isSacred && (
          <div className="hidden xl:flex items-center gap-3 bg-white/60 dark:bg-stone-800/60 px-3.5 py-1.5 rounded-xl border border-white/80 dark:border-stone-700">
            <div className="text-xs font-semibold text-stone-700 dark:text-stone-300">Japa:</div>
            <button
              onClick={onIncrementRepetition}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-stone-900 dark:text-stone-100 bg-white dark:bg-stone-900 rounded-lg border border-orange-200 dark:border-stone-700 hover:border-orange-400 shadow-xs cursor-pointer"
              title="Count one repetition"
            >
              <span className="font-mono tabular-nums">{currentRepetition}</span>
              <span className="text-stone-400">/</span>
              <span className="font-mono tabular-nums">{targetRepetitions}</span>
            </button>
            <div className="flex items-center gap-1">
              {[9, 21, 108].map(count => (
                <button
                  key={count}
                  onClick={() => onSetTargetRepetitions(count)}
                  className={`text-[10px] px-2 py-0.5 rounded-md font-semibold transition-colors cursor-pointer ${
                    targetRepetitions === count
                      ? 'btn-sunrise text-white shadow-xs'
                      : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                  }`}
                >
                  {count}x
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Central Audio Controls */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            onClick={onPrev}
            aria-label="Previous"
            className="hidden sm:inline-flex p-2 text-stone-600 dark:text-stone-400 hover:text-orange-700 dark:hover:text-stone-100 rounded-full hover:bg-white/70 dark:hover:bg-stone-800 transition-colors cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause' : isPaused ? 'Resume' : 'Play'}
            className="w-11 h-11 rounded-full btn-sunrise text-white flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>

          <button
            onClick={onStop}
            disabled={!canStop}
            aria-label="Stop voice and background music"
            title="Stop voice and background music"
            className="p-2 text-stone-600 dark:text-stone-400 hover:text-rose-600 dark:hover:text-rose-300 rounded-full hover:bg-white/70 dark:hover:bg-stone-800 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-default disabled:hover:bg-transparent"
          >
            <Square className="w-4 h-4" fill="currentColor" />
          </button>

          <button
            onClick={onNext}
            aria-label="Next"
            className="p-2 text-stone-600 dark:text-stone-400 hover:text-orange-700 dark:hover:text-stone-100 rounded-full hover:bg-white/70 dark:hover:bg-stone-800 transition-colors cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        {/* Right Tools */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            onClick={() => onToggleFavorite(currentTrack.id)}
            aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
            className={`hidden sm:inline-flex p-2 rounded-full transition-colors cursor-pointer ${
              isFavorite
                ? 'text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                : 'text-stone-400 hover:text-rose-500 dark:hover:text-stone-200'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>

          <button
            onClick={handleQuickShuffle}
            title={`Shuffle background soundscape (Active: ${currentSoundscapeOpt?.name || activeSoundscape})`}
            aria-label="Shuffle background soundscape"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-300 bg-white/70 dark:bg-stone-800/60 hover:bg-white dark:hover:bg-stone-700/60 border border-orange-200/60 dark:border-stone-700 rounded-lg transition-colors cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5 text-orange-600 dark:text-amber-400" />
            <span className="hidden md:inline">Shuffle</span>
          </button>

          <SleepTimer
            remainingMs={sleepRemainingMs}
            lastMinutes={lastSleepMinutes}
            repeat={sleepRepeat}
            setRepeat={setSleepRepeat}
            onStart={onStartSleepTimer}
            onExtend={onExtendSleepTimer}
            onCancel={onCancelSleepTimer}
            onOpenSleepScreen={onOpenSleepScreen}
            dimOnStart={sleepDimOnStart}
            setDimOnStart={setSleepDimOnStart}
          />

          <button
            onClick={() => setShowMixer(!showMixer)}
            aria-expanded={showMixer}
            aria-label="Sound and voice settings"
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-orange-800 dark:text-amber-200 bg-white/70 dark:bg-stone-800/60 hover:bg-white dark:hover:bg-stone-700/60 border border-orange-200/70 dark:border-stone-700 rounded-lg transition-colors cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sound &amp; Voice</span>
            {showMixer ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </aside>
  );
};
