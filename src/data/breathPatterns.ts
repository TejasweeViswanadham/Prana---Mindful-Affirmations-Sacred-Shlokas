/**
 * Breathing patterns shared by the Breathe dialog (visual + tones + voice)
 * and daily routines (spoken cues). One definition, so both always match.
 */

export type BreathPatternId = 'box' | 'relax' | 'nadi' | 'bhramari';
export type BreathPhaseKind = 'inhale' | 'hold' | 'exhale' | 'rest';

export interface BreathPhase {
  kind: BreathPhaseKind;
  seconds: number;
  /** Big word in the breathing circle */
  label: string;
  /** Which nostril (Nadi Shodhana) */
  side?: 'left' | 'right';
  /** Hum during this phase (Bhramari) */
  hum?: boolean;
  /** Spoken the first time round, to explain */
  cue: string;
  /** Spoken on later rounds, so the voice doesn't talk over the breath */
  shortCue: string;
  /** Small text under the circle */
  guidance: string;
}

export interface BreathPattern {
  id: BreathPatternId;
  name: string;
  /** e.g. "4-4-4-4" */
  rhythm: string;
  /** One line for pickers */
  summary: string;
  /** Short how-to shown before starting */
  howTo: string[];
  /** Spoken once at the start of a routine step */
  intro: string;
  /** Gentle safety note, shown in the dialog */
  caution?: string;
  phases: BreathPhase[];
}

export const BREATH_PATTERNS: Record<BreathPatternId, BreathPattern> = {
  box: {
    id: 'box',
    name: 'Box Breathing',
    rhythm: '4-4-4-4',
    summary: 'Even and steadying; good any time',
    howTo: ['Breathe in through the nose for 4.', 'Hold for 4.', 'Breathe out for 4.', 'Rest for 4, then repeat.'],
    intro: "Let's breathe together. Settle in, and let your shoulders soften.",
    phases: [
      { kind: 'inhale', seconds: 4, label: 'Inhale', cue: 'Breathe in', shortCue: 'In', guidance: 'Breathe gently through the nose into the belly.' },
      { kind: 'hold', seconds: 4, label: 'Hold', cue: 'Hold', shortCue: 'Hold', guidance: 'Hold softly, without straining.' },
      { kind: 'exhale', seconds: 4, label: 'Exhale', cue: 'Breathe out', shortCue: 'Out', guidance: 'Let the breath go slowly; drop the shoulders.' },
      { kind: 'rest', seconds: 4, label: 'Rest', cue: 'Hold', shortCue: 'Rest', guidance: 'Rest in the quiet pause.' },
    ],
  },
  relax: {
    id: 'relax',
    name: 'Relaxing Breath',
    rhythm: '4-7-8',
    summary: 'Long out-breath; helps you wind down',
    howTo: ['Breathe in through the nose for 4.', 'Hold for 7.', 'Breathe out slowly through the mouth for 8.'],
    intro: "Let's slow the breath right down. Let the out-breath be long and easy.",
    phases: [
      { kind: 'inhale', seconds: 4, label: 'Inhale', cue: 'Breathe in', shortCue: 'In', guidance: 'Breathe in quietly through the nose.' },
      { kind: 'hold', seconds: 7, label: 'Hold', cue: 'Hold', shortCue: 'Hold', guidance: 'Hold gently. Stay relaxed.' },
      { kind: 'exhale', seconds: 8, label: 'Exhale', cue: 'Breathe out slowly', shortCue: 'Out', guidance: 'A long, slow breath out through the mouth.' },
    ],
  },
  nadi: {
    id: 'nadi',
    name: 'Nadi Shodhana',
    rhythm: 'Alternate nostril',
    summary: 'Alternate-nostril breathing; balancing and clearing',
    howTo: [
      'Sit tall. Rest your right thumb by the right nostril and your ring finger by the left.',
      'Close the right nostril and breathe in through the left.',
      'Close the left, open the right, and breathe out through the right.',
      'Breathe in through the right, then switch and breathe out through the left. That is one round.',
    ],
    intro:
      'Alternate nostril breathing. Rest your right thumb by your right nostril, and your ring finger by your left. Breathe softly, without force.',
    caution: 'Breathe gently and never force the breath. If you feel light-headed, return to normal breathing.',
    phases: [
      { kind: 'inhale', seconds: 4, label: 'Inhale', side: 'left', cue: 'Close the right. Breathe in through the left', shortCue: 'In, left', guidance: 'Right nostril closed. Breathe in through the left.' },
      { kind: 'exhale', seconds: 6, label: 'Exhale', side: 'right', cue: 'Switch. Breathe out through the right', shortCue: 'Out, right', guidance: 'Left nostril closed. Breathe out through the right.' },
      { kind: 'inhale', seconds: 4, label: 'Inhale', side: 'right', cue: 'Breathe in through the right', shortCue: 'In, right', guidance: 'Stay on the right. Breathe in.' },
      { kind: 'exhale', seconds: 6, label: 'Exhale', side: 'left', cue: 'Switch. Breathe out through the left', shortCue: 'Out, left', guidance: 'Right nostril closed. Breathe out through the left.' },
    ],
  },
  bhramari: {
    id: 'bhramari',
    name: 'Bhramari',
    rhythm: 'Humming bee',
    summary: 'Hum on the out-breath; soothing and quieting',
    howTo: [
      'Sit comfortably and close your eyes. You may gently close your ears with your thumbs.',
      'Breathe in through the nose.',
      'With lips closed, breathe out while making a soft, low "mmm" hum, like a bee.',
      'Rest a moment, then repeat.',
    ],
    intro: 'Humming bee breath. Close your eyes. On each out-breath, make a soft, low hum, like a bee.',
    caution: 'Keep the hum soft and comfortable. Stop if you feel dizzy.',
    phases: [
      { kind: 'inhale', seconds: 4, label: 'Inhale', cue: 'Breathe in through the nose', shortCue: 'In', guidance: 'Fill up slowly through the nose.' },
      { kind: 'exhale', seconds: 7, label: 'Hum', hum: true, cue: 'Now hum, softly, like a bee', shortCue: 'Hum', guidance: 'Lips closed. A soft, low "mmm" until the breath is out.' },
      { kind: 'rest', seconds: 2, label: 'Rest', cue: 'Rest', shortCue: 'Rest', guidance: 'Feel the stillness after the hum.' },
    ],
  },
};

export const BREATH_PATTERN_IDS = Object.keys(BREATH_PATTERNS) as BreathPatternId[];

export const cycleSeconds = (p: BreathPattern) => p.phases.reduce((s, ph) => s + ph.seconds, 0);

export function isBreathPatternId(x: unknown): x is BreathPatternId {
  return typeof x === 'string' && x in BREATH_PATTERNS;
}
