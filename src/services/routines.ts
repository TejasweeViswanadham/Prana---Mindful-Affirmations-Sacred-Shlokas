/**
 * Daily routines: a short sequence of practice steps played as one session.
 *
 * Every step becomes speech segments for the sound engine, so a whole routine
 * plays with the background soundscape, can be paused/stopped from the player
 * bar, shows progress, and works with the sleep timer. Breathing and quiet
 * steps use exact pauses and device-voice cues (no Gemini quota).
 */
import { Affirmation, Category, Shloka, Stotram } from '../types';
import { ChantScript, SpeechSegment } from './soundEngine';
import { buildAffirmationSegments, buildShlokaSegments, buildStotramOpeningSegments } from './chantBuilder';
import { localDateKey } from './activityLog';

export type BreathPattern = 'box' | 'relax';
export type AffirmationSource = Category | 'favorites';

export type RoutineStep =
  | { kind: 'affirmations'; source: AffirmationSource; count: number }
  | { kind: 'shloka'; id: string }
  | { kind: 'stotram'; id: string; verses: number } // 0 = all verses
  | { kind: 'breathing'; pattern: BreathPattern; minutes: number }
  | { kind: 'silence'; minutes: number };

export interface Routine {
  id: string;
  name: string;
  /** Shown on the card */
  icon: 'sunrise' | 'moon' | 'wind' | 'flower' | 'heart' | 'sparkles';
  steps: RoutineStep[];
  builtIn?: boolean;
}

export const MAX_STEPS = 12;

export const BUILT_IN_ROUTINES: Routine[] = [
  {
    id: 'builtin_morning',
    name: 'Morning Awakening',
    icon: 'sunrise',
    builtIn: true,
    steps: [
      { kind: 'breathing', pattern: 'box', minutes: 2 },
      { kind: 'shloka', id: 'shloka_karadarshanam' },
      { kind: 'affirmations', source: 'morning', count: 3 },
      { kind: 'silence', minutes: 1 },
    ],
  },
  {
    id: 'builtin_evening',
    name: 'Evening Wind-Down',
    icon: 'moon',
    builtIn: true,
    steps: [
      { kind: 'breathing', pattern: 'relax', minutes: 3 },
      { kind: 'affirmations', source: 'evening', count: 2 },
      { kind: 'shloka', id: 'shloka_shanti' },
      { kind: 'silence', minutes: 2 },
    ],
  },
  {
    id: 'builtin_calm',
    name: 'Quick Calm',
    icon: 'wind',
    builtIn: true,
    steps: [
      { kind: 'breathing', pattern: 'box', minutes: 2 },
      { kind: 'affirmations', source: 'peace', count: 2 },
    ],
  },
  {
    id: 'builtin_devotional',
    name: 'Devotional Practice',
    icon: 'flower',
    builtIn: true,
    steps: [
      { kind: 'shloka', id: 'shloka_vakratunda' },
      { kind: 'shloka', id: 'shloka_gayatri' },
      { kind: 'stotram', id: 'stotram_kanakadhara', verses: 5 },
      { kind: 'silence', minutes: 1 },
    ],
  },
];

// ---------------------------------------------------------------------------
// Storage (custom routines + "done today")
// ---------------------------------------------------------------------------

const ROUTINES_KEY = 'prana_routines_v1';
const DONE_KEY = 'prana_routines_done_v1';
const ICONS: Routine['icon'][] = ['sunrise', 'moon', 'wind', 'flower', 'heart', 'sparkles'];

const clampInt = (n: unknown, min: number, max: number, fallback: number) =>
  typeof n === 'number' && Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;

/** Accept only well-formed steps (storage or a backup file could contain anything). */
function cleanStep(raw: unknown): RoutineStep | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Record<string, unknown>;
  switch (s.kind) {
    case 'affirmations':
      return typeof s.source === 'string' ? { kind: 'affirmations', source: s.source as AffirmationSource, count: clampInt(s.count, 1, 10, 3) } : null;
    case 'shloka':
      return typeof s.id === 'string' ? { kind: 'shloka', id: s.id } : null;
    case 'stotram':
      return typeof s.id === 'string' ? { kind: 'stotram', id: s.id, verses: clampInt(s.verses, 0, 200, 0) } : null;
    case 'breathing':
      return { kind: 'breathing', pattern: s.pattern === 'relax' ? 'relax' : 'box', minutes: clampInt(s.minutes, 1, 15, 2) };
    case 'silence':
      return { kind: 'silence', minutes: clampInt(s.minutes, 1, 30, 1) };
    default:
      return null;
  }
}

export function cleanRoutine(raw: unknown): Routine | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.name !== 'string' || !Array.isArray(r.steps)) return null;
  const steps = r.steps.map(cleanStep).filter((s): s is RoutineStep => s !== null).slice(0, MAX_STEPS);
  if (steps.length === 0) return null;
  return {
    id: r.id.slice(0, 64),
    name: r.name.trim().slice(0, 40) || 'My routine',
    icon: ICONS.includes(r.icon as Routine['icon']) ? (r.icon as Routine['icon']) : 'sparkles',
    steps,
  };
}

export function loadCustomRoutines(): Routine[] {
  try {
    const list = JSON.parse(localStorage.getItem(ROUTINES_KEY) || '[]');
    return Array.isArray(list) ? list.map(cleanRoutine).filter((r): r is Routine => r !== null) : [];
  } catch {
    return [];
  }
}

export function saveCustomRoutines(routines: Routine[]) {
  try {
    localStorage.setItem(ROUTINES_KEY, JSON.stringify(routines.map(({ builtIn: _b, ...r }) => r)));
  } catch {
    /* storage unavailable */
  }
}

export function markRoutineDone(id: string) {
  try {
    const done = JSON.parse(localStorage.getItem(DONE_KEY) || '{}');
    done[id] = localDateKey();
    localStorage.setItem(DONE_KEY, JSON.stringify(done));
  } catch {
    /* ignore */
  }
}

export function routinesDoneToday(): Set<string> {
  try {
    const done = JSON.parse(localStorage.getItem(DONE_KEY) || '{}') as Record<string, string>;
    const today = localDateKey();
    return new Set(Object.keys(done).filter(id => done[id] === today));
  } catch {
    return new Set();
  }
}

export function newRoutineId() {
  return `routine_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

// ---------------------------------------------------------------------------
// Describing and timing steps
// ---------------------------------------------------------------------------

export interface RoutineLibrary {
  affirmations: Affirmation[];
  shlokas: Shloka[];
  stotras: Stotram[];
  favoriteIds: string[];
}

export const SOURCE_LABELS: Record<AffirmationSource, string> = {
  favorites: 'Favourite',
  all: 'Mixed',
  morning: 'Morning',
  evening: 'Evening',
  peace: 'Peace',
  'self-love': 'Self-love',
  gratitude: 'Gratitude',
  abundance: 'Abundance',
  health: 'Health',
  beauty: 'Radiance',
  manifestation: 'Manifestation',
};

export function stepLabel(step: RoutineStep, lib: RoutineLibrary): string {
  switch (step.kind) {
    case 'affirmations':
      return `${SOURCE_LABELS[step.source] ?? 'Mixed'} affirmations (${step.count})`;
    case 'shloka':
      return lib.shlokas.find(s => s.id === step.id)?.title.replace(/\s*\(.*\)\s*/, '') ?? 'Shloka';
    case 'stotram': {
      const title = lib.stotras.find(s => s.id === step.id)?.title.replace(/\s*\(.*\)\s*/, '') ?? 'Stotram';
      return step.verses > 0 ? `${title} · ${step.verses} verses` : `${title} · all verses`;
    }
    case 'breathing':
      return `${step.pattern === 'box' ? 'Box' : '4-7-8'} breathing · ${step.minutes} min`;
    case 'silence':
      return `Quiet stillness · ${step.minutes} min`;
  }
}

/** Affirmations a step will play (favourites fall back to Peace when none are saved). */
function affirmationsFor(step: Extract<RoutineStep, { kind: 'affirmations' }>, lib: RoutineLibrary): Affirmation[] {
  let pool =
    step.source === 'favorites'
      ? lib.affirmations.filter(a => lib.favoriteIds.includes(a.id))
      : step.source === 'all'
        ? lib.affirmations
        : lib.affirmations.filter(a => a.category === step.source);
  if (pool.length === 0) pool = lib.affirmations.filter(a => a.category === 'peace');
  return pool.slice(0, step.count);
}

/** Rough minutes for a step, for the card ("about 7 min"). */
export function stepSeconds(step: RoutineStep, lib: RoutineLibrary): number {
  switch (step.kind) {
    case 'affirmations':
      return affirmationsFor(step, lib).length * 12;
    case 'shloka':
      return 45;
    case 'stotram': {
      const total = lib.stotras.find(s => s.id === step.id)?.verses.length ?? 0;
      return (step.verses > 0 ? Math.min(step.verses, total) : total) * 28;
    }
    case 'breathing':
    case 'silence':
      return step.minutes * 60;
  }
}

export function routineMinutes(routine: Routine, lib: RoutineLibrary): number {
  const s = routine.steps.reduce((sum, st) => sum + stepSeconds(st, lib), 0);
  return Math.max(1, Math.round(s / 60));
}

// ---------------------------------------------------------------------------
// Building the session
// ---------------------------------------------------------------------------

const BREATH: Record<BreathPattern, Array<{ cue: string; seconds: number }>> = {
  box: [
    { cue: 'Breathe in', seconds: 4 },
    { cue: 'Hold', seconds: 4 },
    { cue: 'Breathe out', seconds: 4 },
    { cue: 'Hold', seconds: 4 },
  ],
  relax: [
    { cue: 'Breathe in', seconds: 4 },
    { cue: 'Hold', seconds: 7 },
    { cue: 'Breathe out slowly', seconds: 8 },
  ],
};
/** Roughly how long a short cue takes to say, taken off the pause so the rhythm stays true */
const CUE_MS = 700;

function cue(text: string, pauseAfterMs: number, meta: SpeechSegment['meta']): SpeechSegment {
  return { text, lang: 'en', pauseAfterMs, exactPause: true, deviceOnly: true, meta };
}

function breathingSegments(step: Extract<RoutineStep, { kind: 'breathing' }>, meta: SpeechSegment['meta']): SpeechSegment[] {
  const phases = BREATH[step.pattern];
  const cycleSeconds = phases.reduce((s, p) => s + p.seconds, 0);
  const cycles = Math.max(2, Math.round((step.minutes * 60) / cycleSeconds));
  const out: SpeechSegment[] = [cue("Let's breathe together. Settle in, and let your shoulders soften.", 1500, meta)];
  for (let c = 0; c < cycles; c++) {
    for (const ph of phases) out.push(cue(ph.cue, Math.max(500, ph.seconds * 1000 - CUE_MS), meta));
  }
  out.push(cue('Breathe naturally.', 1500, meta));
  return out;
}

/**
 * Turn a routine into one continuous session. Every segment carries the
 * routine id and step number so the screen can show which step is playing.
 */
export function buildRoutineSegments(routine: Routine, lib: RoutineLibrary, script: ChantScript): SpeechSegment[] {
  const out: SpeechSegment[] = [];
  routine.steps.forEach((step, index) => {
    const tag = (segs: SpeechSegment[]) =>
      segs.map(s => ({ ...s, meta: { ...s.meta, routineId: routine.id, routineStep: index } }));
    const meta = { routineId: routine.id, routineStep: index };
    switch (step.kind) {
      case 'affirmations': {
        const items = affirmationsFor(step, lib);
        if (items.length) out.push(...tag(buildAffirmationSegments(items)));
        break;
      }
      case 'shloka': {
        const shloka = lib.shlokas.find(s => s.id === step.id);
        if (shloka) out.push(...tag(buildShlokaSegments(shloka, script, false)));
        break;
      }
      case 'stotram': {
        const stotram = lib.stotras.find(s => s.id === step.id);
        if (stotram) out.push(...tag(buildStotramOpeningSegments(stotram, script, step.verses)));
        break;
      }
      case 'breathing':
        out.push(...breathingSegments(step, meta));
        break;
      case 'silence':
        out.push(cue('Now rest in stillness.', step.minutes * 60_000, meta));
        out.push(cue('Gently return.', 1500, meta));
        break;
    }
  });
  return out;
}
