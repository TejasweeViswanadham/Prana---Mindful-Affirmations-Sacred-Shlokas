import React, { useState } from 'react';
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  Volume2, 
  Heart, 
  Sliders, 
  Repeat, 
  Bell, 
  ChevronUp, 
  ChevronDown 
} from 'lucide-react';
import { Affirmation, Shloka, Stotram, SoundscapeType, VoiceStyle } from '../types';
import { SOUNDSCAPE_OPTIONS } from '../data/library';
import { soundEngine } from '../services/soundEngine';

interface AudioPlayerBarProps {
  currentTrack: (Affirmation | Shloka | Stotram) | null;
  trackType: 'affirmation' | 'shloka' | 'stotram';
  isPlaying: boolean;
  onTogglePlay: () => void;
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
  currentRepetition: number;
  targetRepetitions: number;
  onIncrementRepetition: () => void;
  onSetTargetRepetitions: (count: number) => void;
}

export const AudioPlayerBar: React.FC<AudioPlayerBarProps> = ({
  currentTrack,
  trackType,
  isPlaying,
  onTogglePlay,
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
  currentRepetition,
  targetRepetitions,
  onIncrementRepetition,
  onSetTargetRepetitions,
}) => {
  const [showMixer, setShowMixer] = useState(false);

  if (!currentTrack) {
    return null;
  }

  const isShloka = trackType === 'shloka';
  const isStotram = trackType === 'stotram';
  const isSacred = isShloka || isStotram;
  const shloka = isShloka ? (currentTrack as Shloka) : null;
  const stotram = isStotram ? (currentTrack as Stotram) : null;
  const affirmation = trackType === 'affirmation' ? (currentTrack as Affirmation) : null;

  return (
    <aside aria-label="Mindful Audio Player" className="fixed bottom-0 left-0 right-0 z-30 bg-stone-50/95 dark:bg-stone-900/95 backdrop-blur-md border-t border-stone-200/90 dark:border-stone-800/90 shadow-xl transition-all">
      {/* Expanded Soundscape & Voice Mixer Drawer */}
      {showMixer && (
        <div className="border-b border-stone-200 dark:border-stone-800 p-4 sm:p-6 bg-stone-100/90 dark:bg-stone-950/90 transition-all">
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  Acoustic Sanctuary &amp; Soundscape Mixer
                </h4>
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  Synthesize live ambient resonance alongside meditative spoken cadence and authentic temple chanting
                </p>
              </div>
              <button
                onClick={() => soundEngine.ringBell()}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-300 bg-stone-200/60 dark:bg-stone-800/60 hover:bg-stone-300/60 dark:hover:bg-stone-700/60 rounded-md transition-colors cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Ring Temple Bell</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Soundscape Track Selection */}
              <div className="space-y-3">
                <label className="text-xs font-medium text-stone-700 dark:text-stone-300">
                  Ambient Resonance Track
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {SOUNDSCAPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => {
                        setActiveSoundscape(opt.id);
                        if (isPlaying) {
                          soundEngine.startSoundscape(opt.id, ambientVolume);
                        }
                      }}
                      className={`text-left p-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                        activeSoundscape === opt.id
                          ? 'bg-stone-200/80 dark:bg-stone-800 border-stone-400 dark:border-stone-600 text-stone-900 dark:text-stone-100 font-medium'
                          : 'bg-stone-50 dark:bg-stone-900/60 border-stone-200 dark:border-stone-800/80 text-stone-600 dark:text-stone-400 hover:border-stone-300'
                      }`}
                    >
                      <div className="font-semibold truncate">{opt.name}</div>
                      <div className="text-[10px] text-stone-600 dark:text-stone-400 truncate mt-0.5">
                        {opt.frequencyLabel}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Volume & Voice Style Controls */}
              <div className="space-y-4">
                {/* Voice Cadence & Emotion Selector */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-stone-700 dark:text-stone-300 font-medium">
                    <span>Voice Cadence &amp; Chanting Tone</span>
                    <span className="text-[11px] text-amber-700 dark:text-amber-400 font-medium capitalize">
                      {voiceStyle === 'female-soothing' ? 'Soothing Female' : voiceStyle === 'vedic-chant' ? 'Vedic Temple' : 'Indian Authentic'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      onClick={() => setVoiceStyle('female-soothing')}
                      className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                        voiceStyle === 'female-soothing'
                          ? 'bg-stone-200 dark:bg-stone-800 border-stone-500 dark:border-stone-500 text-stone-900 dark:text-stone-100 font-medium'
                          : 'border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-50'
                      }`}
                    >
                      <div className="text-[11px] font-semibold">Soothing Female</div>
                      <div className="text-[9px] text-stone-500">Calm, warm & attractive</div>
                    </button>
                    <button
                      onClick={() => setVoiceStyle('vedic-chant')}
                      className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                        voiceStyle === 'vedic-chant'
                          ? 'bg-stone-200 dark:bg-stone-800 border-stone-500 dark:border-stone-500 text-stone-900 dark:text-stone-100 font-medium'
                          : 'border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-50'
                      }`}
                    >
                      <div className="text-[11px] font-semibold">Vedic Chanting</div>
                      <div className="text-[9px] text-stone-500">Metric breath pauses</div>
                    </button>
                    <button
                      onClick={() => setVoiceStyle('indian-authentic')}
                      className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                        voiceStyle === 'indian-authentic'
                          ? 'bg-stone-200 dark:bg-stone-800 border-stone-500 dark:border-stone-500 text-stone-900 dark:text-stone-100 font-medium'
                          : 'border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-50'
                      }`}
                    >
                      <div className="text-[11px] font-semibold">Indian Authentic</div>
                      <div className="text-[9px] text-stone-500">Native Sanskrit & Telugu</div>
                    </button>
                  </div>
                </div>

                {/* Ambient Soundscape Volume */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-stone-600 dark:text-stone-400 font-medium">
                    <span>Background Soundscape Volume</span>
                    <span className="font-mono tabular-nums">{Math.round(ambientVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={ambientVolume}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setAmbientVolume(val);
                      soundEngine.setAmbientVolume(val);
                    }}
                    className="w-full accent-stone-700 dark:accent-stone-300"
                  />
                </div>

                {/* Spoken Voice Volume */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-stone-600 dark:text-stone-400 font-medium">
                    <span>Voice Affirmation &amp; Chant Volume</span>
                    <span className="font-mono tabular-nums">{Math.round(speechVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={speechVolume}
                    onChange={(e) => setSpeechVolume(parseFloat(e.target.value))}
                    className="w-full accent-stone-700 dark:accent-stone-300"
                  />
                </div>

                {/* Speech Cadence Speed */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-stone-600 dark:text-stone-400 font-medium">
                    <span>Speech Cadence (Speed)</span>
                    <span className="font-mono tabular-nums">{speechRate}x</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {[0.75, 0.88, 1.0].map((rate) => (
                      <button
                        key={rate}
                        onClick={() => setSpeechRate(rate)}
                        className={`flex-1 py-1 text-xs rounded-md border cursor-pointer ${
                          speechRate === rate
                            ? 'bg-stone-200 dark:bg-stone-800 border-stone-400 dark:border-stone-600 text-stone-900 dark:text-stone-100 font-medium'
                            : 'border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:bg-stone-50'
                        }`}
                      >
                        {rate === 0.75 ? 'Meditative (0.75x)' : rate === 0.88 ? 'Calm (0.88x)' : 'Natural (1.0x)'}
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
        {/* Track Title & Intention */}
        <div className="flex items-center gap-3 min-w-0 max-w-sm sm:max-w-md">
          {/* Breathing Aura indicator */}
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border transition-all ${
              isPlaying
                ? 'bg-stone-200/80 dark:bg-stone-800 border-stone-400 dark:border-stone-600 animate-pulse shadow-sm'
                : 'bg-stone-100 dark:bg-stone-900 border-stone-200 dark:border-stone-800'
            }`}
          >
            <div className="w-3 h-3 rounded-full bg-stone-700 dark:bg-stone-300" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-stone-900 dark:text-stone-100 truncate">
                {isShloka ? shloka?.title : isStotram ? stotram?.title : affirmation?.focusArea || 'Affirmation'}
              </span>
              <span className="text-[10px] font-semibold text-stone-600 dark:text-stone-400 shrink-0">
                {isShloka ? 'Vedic Chant' : isStotram ? 'Maha Stotram' : 'Manifestation'}
              </span>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400 truncate mt-0.5">
              {isShloka ? (shloka?.transliteration || shloka?.telugu) : isStotram ? (stotram?.teluguTitle ? `${stotram.teluguTitle} • ${stotram.deity}` : (stotram?.englishMeaning || stotram?.significance)) : affirmation?.text}
            </p>
          </div>
        </div>

        {/* Japa Mala Counter (For Sacred Shlokas & Stotras) */}
        {isSacred && (
          <div className="hidden lg:flex items-center gap-3 bg-stone-100 dark:bg-stone-800/60 px-3.5 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700">
            <div className="text-xs font-semibold text-stone-700 dark:text-stone-300">
              Japa Mala:
            </div>
            <button
              onClick={onIncrementRepetition}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-stone-900 dark:text-stone-100 bg-white dark:bg-stone-900 rounded-lg border border-stone-300 dark:border-stone-700 hover:border-stone-500 shadow-xs cursor-pointer"
              title="Click to count 1 repetition"
            >
              <span className="font-mono tabular-nums text-stone-900 dark:text-stone-100">{currentRepetition}</span>
              <span className="text-stone-400">/</span>
              <span className="font-mono tabular-nums">{targetRepetitions}</span>
            </button>
            <div className="flex items-center gap-1">
              {[9, 21, 108].map((count) => (
                <button
                  key={count}
                  onClick={() => onSetTargetRepetitions(count)}
                  className={`text-[10px] px-2 py-0.5 rounded-md font-semibold transition-colors cursor-pointer ${
                    targetRepetitions === count
                      ? 'bg-stone-900 text-stone-100 dark:bg-stone-100 dark:text-stone-900 shadow-xs'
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
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            onClick={onPrev}
            aria-label="Previous affirmation"
            className="p-2 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause chant' : 'Play chant aloud'}
            className="w-11 h-11 rounded-full bg-stone-900 text-stone-100 hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200 flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>

          <button
            onClick={onNext}
            aria-label="Next affirmation"
            className="p-2 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        {/* Right Tools: Mixer toggle, Favorite, Soundscape Name */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => onToggleFavorite(currentTrack.id)}
            aria-label={isFavorite ? 'Remove from saved favorites' : 'Save for offline listening'}
            className={`p-2 rounded-full transition-colors ${
              isFavorite
                ? 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                : 'text-stone-400 hover:text-stone-700 dark:hover:text-stone-200'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>

          <button
            onClick={() => setShowMixer(!showMixer)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-300 bg-stone-200/60 dark:bg-stone-800/60 hover:bg-stone-300/60 dark:hover:bg-stone-700/60 rounded-md transition-colors"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Mixer</span>
            {showMixer ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </aside>
  );
};
