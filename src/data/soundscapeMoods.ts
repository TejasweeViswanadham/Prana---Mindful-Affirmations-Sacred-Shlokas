import { SoundscapeType } from '../types';

export interface SoundscapeMood {
  id: string;
  name: string;
  subtitle: string;
  icon: string;
  timeRange: string;
  description: string;
  recommendedSoundscapes: SoundscapeType[];
  primarySoundscape: SoundscapeType;
  benefit: string;
  gradient: string;
  badgeClass: string;
}

export const SOUNDSCAPE_MOODS: SoundscapeMood[] = [
  {
    id: 'serene-morning',
    name: 'Serene Morning',
    subtitle: 'Awakening & Vital Prana',
    icon: '🌅',
    timeRange: 'Dawn to Midday (5 AM – 12 PM)',
    description: 'Crisp flowing mountain stream and 432 Hz Solfeggio alpha frequencies to dissolve sleep inertia and greet the dawn with luminous presence.',
    recommendedSoundscapes: ['stream', 'binaural-432'],
    primarySoundscape: 'stream',
    benefit: 'Clears mental fog & welcomes fresh vitality',
    gradient: 'from-amber-100/90 via-orange-100/80 to-rose-100/80 dark:from-amber-950/40 dark:via-orange-950/30 dark:to-rose-950/30',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-900/50 dark:text-amber-200 dark:border-amber-700',
  },
  {
    id: 'deep-night',
    name: 'Deep Night',
    subtitle: 'Restorative Twilight & Surrender',
    icon: '🌙',
    timeRange: 'Evening & Night (7 PM – 5 AM)',
    description: 'Ethereal cosmic synth swells and soothing temple rainfall pink-noise to calm the sympathetic nervous system and prepare for deep restorative sleep.',
    recommendedSoundscapes: ['deep-pad', 'rainfall'],
    primarySoundscape: 'deep-pad',
    benefit: 'Quiets racing thoughts & welcomes peaceful rest',
    gradient: 'from-indigo-100/90 via-violet-100/80 to-rose-100/80 dark:from-indigo-950/40 dark:via-violet-950/30 dark:to-rose-950/30',
    badgeClass: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-900/50 dark:text-indigo-200 dark:border-indigo-700',
  },
  {
    id: 'spiritual-dhyana',
    name: 'Spiritual Dhyana',
    subtitle: 'Sacred Chants & Stillness',
    icon: '🕉️',
    timeRange: 'Sacred Sadhana & Chanting Hours',
    description: '136.1 Hz planetary Om tanpura drone and resonant Tibetan temple singing bowls aligned for mantra recitation, stotram listening, and inner alignment.',
    recommendedSoundscapes: ['om-drone', 'singing-bowl'],
    primarySoundscape: 'om-drone',
    benefit: 'Chakra alignment & deep inward absorption',
    gradient: 'from-orange-100/90 via-amber-100/80 to-yellow-100/80 dark:from-orange-950/40 dark:via-amber-950/30 dark:to-yellow-950/30',
    badgeClass: 'bg-orange-100 text-orange-950 border-orange-300 dark:bg-orange-900/50 dark:text-orange-200 dark:border-orange-700',
  },
  {
    id: 'stress-relief',
    name: 'Stress Relief',
    subtitle: 'Anxiety Release & Inner Peace',
    icon: '🌿',
    timeRange: 'Midday Reset & Decompression',
    description: 'Singing bowl harmonics and gentle sanctuary rainfall that wash away cortisol, sensory overstimulation, and everyday emotional tension.',
    recommendedSoundscapes: ['singing-bowl', 'rainfall'],
    primarySoundscape: 'singing-bowl',
    benefit: 'Softens chest tension & restores emotional balance',
    gradient: 'from-emerald-100/90 via-teal-100/80 to-sky-100/80 dark:from-emerald-950/40 dark:via-teal-950/30 dark:to-sky-950/30',
    badgeClass: 'bg-emerald-100 text-emerald-950 border-emerald-300 dark:bg-emerald-900/50 dark:text-emerald-200 dark:border-emerald-700',
  },
  {
    id: 'calm-focus',
    name: 'Calm Focus',
    subtitle: 'Abundance & Creative Flow',
    icon: '✨',
    timeRange: 'Productive Hours (12 PM – 7 PM)',
    description: 'Miracle tone 432 Hz Solfeggio carrier with 6 Hz theta modulation synchronized with fluid water sounds to sustain uninterrupted, receptive focus.',
    recommendedSoundscapes: ['binaural-432', 'stream'],
    primarySoundscape: 'binaural-432',
    benefit: 'Brainwave synchronization & creative clarity',
    gradient: 'from-rose-100/90 via-amber-100/80 to-purple-100/80 dark:from-rose-950/40 dark:via-amber-950/30 dark:to-purple-950/30',
    badgeClass: 'bg-rose-100 text-rose-950 border-rose-300 dark:bg-rose-900/50 dark:text-rose-200 dark:border-rose-700',
  },
];

/** Suggests a mood based on current hour of the day */
export function getSuggestedMoodForCurrentTime(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) {
    return 'serene-morning';
  } else if (hour >= 12 && hour < 17) {
    return 'calm-focus';
  } else if (hour >= 17 && hour < 20) {
    return 'stress-relief';
  } else {
    return 'deep-night';
  }
}

/** Check if a given soundscape is recommended for a specific mood */
export function isSoundscapeRecommendedForMood(soundscapeId: SoundscapeType, moodId: string): boolean {
  const mood = SOUNDSCAPE_MOODS.find(m => m.id === moodId);
  return mood ? mood.recommendedSoundscapes.includes(soundscapeId) : false;
}

/** Get list of moods where a given soundscape is recommended */
export function getMoodsForSoundscape(soundscapeId: SoundscapeType): SoundscapeMood[] {
  return SOUNDSCAPE_MOODS.filter(m => m.recommendedSoundscapes.includes(soundscapeId));
}
