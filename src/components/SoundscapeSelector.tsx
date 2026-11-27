import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Shuffle,
  Volume2,
  VolumeX,
  Sparkles,
  Check,
  Play,
  Pause,
  Clock,
  Compass,
} from 'lucide-react';
import { SoundscapeType } from '../types';
import { SOUNDSCAPE_OPTIONS } from '../data/library';
import {
  SOUNDSCAPE_MOODS,
  SoundscapeMood,
  getSuggestedMoodForCurrentTime,
  isSoundscapeRecommendedForMood,
} from '../data/soundscapeMoods';
import { soundEngine } from '../services/soundEngine';

interface SoundscapeSelectorProps {
  activeSoundscape: SoundscapeType;
  onSelectSoundscape: (type: SoundscapeType) => void;
  ambientVolume: number;
  onVolumeChange: (val: number) => void;
  isPlaying?: boolean;
  className?: string;
  showVolumeSlider?: boolean;
}

const SOUNDSCAPE_GRADIENTS: Record<SoundscapeType, { light: string; border: string }> = {
  'om-drone': {
    light: 'from-amber-100/90 via-orange-100/70 to-amber-50',
    border: 'border-amber-300 dark:border-amber-500/70',
  },
  'singing-bowl': {
    light: 'from-violet-100/90 via-fuchsia-100/70 to-purple-50',
    border: 'border-violet-300 dark:border-violet-500/70',
  },
  'binaural-432': {
    light: 'from-sky-100/90 via-indigo-100/70 to-teal-50',
    border: 'border-sky-300 dark:border-sky-500/70',
  },
  rainfall: {
    light: 'from-teal-100/90 via-cyan-100/70 to-emerald-50',
    border: 'border-teal-300 dark:border-teal-500/70',
  },
  stream: {
    light: 'from-emerald-100/90 via-teal-100/70 to-lime-50',
    border: 'border-emerald-300 dark:border-emerald-500/70',
  },
  'deep-pad': {
    light: 'from-rose-100/90 via-purple-100/70 to-indigo-50',
    border: 'border-rose-300 dark:border-rose-500/70',
  },
  none: {
    light: 'from-stone-100/90 via-stone-50 to-stone-100/70',
    border: 'border-stone-300 dark:border-stone-700',
  },
};

export const SoundscapeSelector: React.FC<SoundscapeSelectorProps> = ({
  activeSoundscape,
  onSelectSoundscape,
  ambientVolume,
  onVolumeChange,
  isPlaying = false,
  className = '',
  showVolumeSlider = true,
}) => {
  // Current suggested mood (defaults to time of day)
  const defaultMoodId = useMemo(() => getSuggestedMoodForCurrentTime(), []);
  const [selectedMoodId, setSelectedMoodId] = useState<string>(defaultMoodId);
  const [shuffleToast, setShuffleToast] = useState<{ name: string; moodName: string } | null>(null);
  const [isShuffling, setIsShuffling] = useState(false);
  const [standaloneAudition, setStandaloneAudition] = useState(false);

  const selectedMood: SoundscapeMood = useMemo(() => {
    return SOUNDSCAPE_MOODS.find(m => m.id === selectedMoodId) || SOUNDSCAPE_MOODS[0];
  }, [selectedMoodId]);

  // Once a recitation plays, it owns the ambient sound; the preview is over
  useEffect(() => {
    if (isPlaying) setStandaloneAudition(false);
  }, [isPlaying]);

  // Stop a standalone preview when the panel closes. The latest values are read from a
  // ref so this runs only on unmount, not every time play/pause changes.
  const auditionRef = useRef({ standaloneAudition, isPlaying });
  auditionRef.current = { standaloneAudition, isPlaying };
  useEffect(() => {
    return () => {
      const { standaloneAudition: auditioning, isPlaying: playing } = auditionRef.current;
      if (auditioning && !playing) soundEngine.stopAmbient();
    };
  }, []);

  // Handle Shuffle
  const handleShuffle = useCallback(() => {
    setIsShuffling(true);

    // Eligible tracks to pick (all except 'none' and except current active if possible)
    const eligibleTracks = SOUNDSCAPE_OPTIONS.filter(o => o.id !== 'none');
    const filteredOthers = eligibleTracks.filter(o => o.id !== activeSoundscape);
    const pool = filteredOthers.length > 0 ? filteredOthers : eligibleTracks;
    const randomPick = pool[Math.floor(Math.random() * pool.length)];

    onSelectSoundscape(randomPick.id);

    // Find if random pick belongs to any mood
    const matchingMood = SOUNDSCAPE_MOODS.find(m => m.recommendedSoundscapes.includes(randomPick.id));
    setShuffleToast({
      name: randomPick.name,
      moodName: matchingMood ? matchingMood.name : 'Peaceful Resonance',
    });

    // If recitation is not playing but user wanted to hear, start standalone preview
    if (!isPlaying && standaloneAudition) {
      soundEngine.startSoundscape(randomPick.id, ambientVolume);
    }

    setTimeout(() => setIsShuffling(false), 600);
    setTimeout(() => setShuffleToast(null), 3800);
  }, [activeSoundscape, onSelectSoundscape, isPlaying, standaloneAudition, ambientVolume]);

  // Toggle standalone ambient audition
  const handleToggleAudition = useCallback(() => {
    if (standaloneAudition) {
      // During a recitation the ambient belongs to it; fading it here would leave it silent
      if (!isPlaying) soundEngine.fadeOutAmbient(0.8);
      setStandaloneAudition(false);
    } else {
      if (activeSoundscape !== 'none') {
        soundEngine.startSoundscape(activeSoundscape, ambientVolume);
        setStandaloneAudition(true);
      }
    }
  }, [standaloneAudition, activeSoundscape, ambientVolume, isPlaying]);

  const handleTuneToMood = (mood: SoundscapeMood) => {
    onSelectSoundscape(mood.primarySoundscape);
    if (!isPlaying && standaloneAudition) {
      soundEngine.startSoundscape(mood.primarySoundscape, ambientVolume);
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header with Title, Shuffle & Audition Button */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="text-xs sm:text-sm font-semibold text-stone-900 dark:text-stone-100">
              Atmospheric Soundscape
            </h4>
            <span className="hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-100/90 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border border-amber-300/60 dark:border-amber-700/60">
              Procedural Web Audio
            </span>
          </div>
          <p className="text-[11px] text-stone-600 dark:text-stone-400">
            Harmonic frequencies and nature layers that quiet mental turbulence.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Audition Standalone Toggle */}
          <button
            type="button"
            onClick={handleToggleAudition}
            title={standaloneAudition ? 'Stop ambient preview' : 'Audition / preview ambient track'}
            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border transition-all cursor-pointer ${
              standaloneAudition
                ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-700 shadow-xs'
                : 'bg-white/80 dark:bg-stone-800/80 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700 hover:bg-orange-50 dark:hover:bg-stone-700/60'
            }`}
          >
            {standaloneAudition ? (
              <>
                <Pause className="w-3.5 h-3.5 text-rose-600" />
                <span>Auditioning</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5 text-orange-600 dark:text-amber-300" />
                <span>Preview</span>
              </>
            )}
          </button>

          {/* Shuffle Button */}
          <button
            type="button"
            onClick={handleShuffle}
            title="Pick a random soothing ambient soundscape"
            className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg border border-orange-300 dark:border-amber-600/70 bg-gradient-to-r from-amber-50 to-orange-100 hover:from-amber-100 hover:to-orange-200 dark:from-stone-800 dark:to-stone-800/90 text-orange-900 dark:text-amber-200 shadow-xs hover:shadow transition-all active:scale-95 cursor-pointer"
          >
            <Shuffle
              className={`w-3.5 h-3.5 text-orange-600 dark:text-amber-300 transition-transform ${
                isShuffling ? 'rotate-180 scale-110' : ''
              }`}
            />
            <span>Shuffle</span>
          </button>
        </div>
      </div>

      {/* Shuffle Feedback Banner */}
      {shuffleToast && (
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-100 via-rose-100 to-orange-100 dark:from-amber-950/60 dark:via-rose-950/60 dark:to-stone-800 border border-orange-300/80 dark:border-amber-600/50 text-xs text-orange-950 dark:text-amber-100 shadow-xs animate-in fade-in duration-300">
          <div className="flex items-center gap-2 truncate">
            <Sparkles className="w-4 h-4 text-orange-600 dark:text-amber-300 shrink-0" />
            <span className="truncate">
              Shuffled to <strong>{shuffleToast.name}</strong> ({shuffleToast.moodName})
            </span>
          </div>
          <span className="text-[10px] uppercase font-bold tracking-wider text-orange-800 dark:text-amber-300 shrink-0">
            Active
          </span>
        </div>
      )}

      {/* Mood Suggestions Selector Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] font-semibold text-stone-700 dark:text-stone-300">
          <div className="flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-orange-600 dark:text-amber-400" />
            <span>Suggest by Mood &amp; Time of Day:</span>
          </div>
          <span className="text-[10px] text-stone-500 dark:text-stone-400 font-normal flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Suggested: {SOUNDSCAPE_MOODS.find(m => m.id === defaultMoodId)?.name}
          </span>
        </div>

        {/* Mood Chips */}
        <div className="flex flex-wrap gap-1.5">
          {SOUNDSCAPE_MOODS.map(mood => {
            const isSelected = selectedMoodId === mood.id;
            const isTimeMatch = defaultMoodId === mood.id;
            return (
              <button
                key={mood.id}
                type="button"
                onClick={() => setSelectedMoodId(mood.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                  isSelected
                    ? 'btn-sunrise text-white shadow-xs font-semibold ring-2 ring-orange-300/60 dark:ring-amber-500/50'
                    : 'bg-white/80 dark:bg-stone-900/70 border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:border-orange-300 hover:bg-orange-50/50'
                }`}
              >
                <span>{mood.icon}</span>
                <span>{mood.name}</span>
                {isTimeMatch && !isSelected && (
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" title="Suggested for current hour" />
                )}
              </button>
            );
          })}
        </div>

        {/* Selected Mood Guidance Card */}
        {selectedMood && (
          <div
            className={`p-3 rounded-2xl border bg-gradient-to-r ${selectedMood.gradient} ${
              selectedMood.badgeClass
            } transition-all duration-300 mt-2`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-base">{selectedMood.icon}</span>
                  <span className="text-xs font-bold">{selectedMood.name}</span>
                  <span className="text-[10px] opacity-80">· {selectedMood.timeRange}</span>
                </div>
                <p className="text-[11px] leading-relaxed opacity-90">
                  {selectedMood.description}
                </p>
                <p className="text-[10px] font-semibold tracking-wide mt-1">
                  ✨ Benefit: {selectedMood.benefit}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleTuneToMood(selectedMood)}
                className="shrink-0 flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-white/90 dark:bg-stone-900 text-stone-900 dark:text-stone-100 hover:bg-white border border-stone-200 dark:border-stone-700 shadow-xs hover:shadow transition-all cursor-pointer"
              >
                <Play className="w-3 h-3 fill-current text-orange-600" />
                <span>Tune to {selectedMood.name.split(' ')[0]}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Soundscape Options Grid */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-semibold text-stone-700 dark:text-stone-300">
          Ambient Tracks &amp; Sacred Drones
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SOUNDSCAPE_OPTIONS.map(opt => {
            const isActive = activeSoundscape === opt.id;
            const isRecommended = isSoundscapeRecommendedForMood(opt.id, selectedMoodId);
            const styling = SOUNDSCAPE_GRADIENTS[opt.id];

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  onSelectSoundscape(opt.id);
                  // While previewing on its own, play the newly picked soundscape straight away
                  if (!isPlaying && standaloneAudition) {
                    if (opt.id === 'none') {
                      soundEngine.fadeOutAmbient(0.8);
                      setStandaloneAudition(false);
                    } else {
                      soundEngine.startSoundscape(opt.id, ambientVolume);
                    }
                  }
                }}
                className={`relative text-left p-3 rounded-xl border transition-all cursor-pointer bg-gradient-to-br ${
                  styling.light
                } dark:from-stone-900 dark:to-stone-900/90 ${
                  isActive
                    ? `${styling.border} ring-2 ring-orange-400/80 dark:ring-amber-500/60 shadow-md text-stone-900 dark:text-stone-100`
                    : 'border-white/80 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:border-orange-300/80 hover:opacity-100 opacity-90'
                }`}
              >
                {/* Active or Recommended Badges */}
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="font-bold text-xs truncate text-stone-900 dark:text-stone-100">
                      {opt.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {isRecommended && (
                      <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-amber-200/90 text-amber-950 dark:bg-amber-900/70 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                        ★ For {selectedMood.name.split(' ')[0]}
                      </span>
                    )}
                    {isActive && (
                      <span className="w-5 h-5 rounded-full btn-sunrise text-white flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 stroke-[2.5]" />
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-[10px] font-medium text-stone-600 dark:text-stone-400 truncate">
                  {opt.frequencyLabel}
                </div>

                <p className="text-[10px] text-stone-500 dark:text-stone-400 mt-1 line-clamp-2 leading-relaxed">
                  {opt.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Volume Slider */}
      {showVolumeSlider && (
        <div className="space-y-1.5 pt-1">
          <div className="flex justify-between text-xs text-stone-600 dark:text-stone-400 font-medium">
            <label htmlFor="ambient-vol" className="flex items-center gap-1.5">
              {ambientVolume === 0 ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>Background volume</span>
            </label>
            <span className="font-mono tabular-nums">{Math.round(ambientVolume * 100)}%</span>
          </div>
          <input
            id="ambient-vol"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={ambientVolume}
            onChange={e => {
              const v = parseFloat(e.target.value);
              onVolumeChange(v);
              if (!isPlaying && standaloneAudition) soundEngine.setAmbientVolume(v);
            }}
            className="w-full accent-orange-500"
          />
        </div>
      )}
    </div>
  );
};
