/**
 * Real practice statistics, recorded on this device only.
 *
 * Counts what the user actually did (seconds of listening, affirmations heard,
 * shlokas / stotras completed, plays per item) so the dashboard never shows
 * invented numbers. Stored in localStorage; nothing is sent anywhere.
 */

const KEY = 'prana_activity_v1';
/** Keep about a year of daily rows */
const MAX_DAYS = 400;

export interface DayActivity {
  /** Seconds of recitation actually playing */
  seconds: number;
  affirmations: number;
  /** Shlokas and stotras recited to the end */
  chants: number;
}

interface ActivityStore {
  days: Record<string, DayActivity>;
  plays: Record<string, number>;
}

/** Local calendar date (not UTC), so late-evening practice counts for the right day. */
export function localDateKey(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const EMPTY_DAY: DayActivity = { seconds: 0, affirmations: 0, chants: 0 };

function read(): ActivityStore {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && typeof raw === 'object' && raw.days && raw.plays) return raw as ActivityStore;
  } catch {
    /* corrupted or unavailable: start fresh */
  }
  return { days: {}, plays: {} };
}

function write(store: ActivityStore) {
  const keys = Object.keys(store.days).sort();
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_DAYS))) delete store.days[k];
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* storage full or unavailable: stats are best-effort */
  }
  listeners.forEach(l => l());
}

const listeners = new Set<() => void>();

function bumpDay(field: keyof DayActivity, amount: number) {
  if (!(amount > 0)) return;
  const store = read();
  const key = localDateKey();
  const day = { ...EMPTY_DAY, ...store.days[key] };
  day[field] += amount;
  store.days[key] = day;
  write(store);
}

export const activityLog = {
  addListening(seconds: number) {
    // Ignore impossible chunks (e.g. a laptop waking from sleep mid-session)
    if (seconds > 0 && seconds < 3600) bumpDay('seconds', Math.round(seconds));
  },

  recordCompletion(kind: 'affirmation' | 'chant', itemId: string) {
    const store = read();
    const key = localDateKey();
    const day = { ...EMPTY_DAY, ...store.days[key] };
    if (kind === 'affirmation') day.affirmations++;
    else day.chants++;
    store.days[key] = day;
    store.plays[itemId] = (store.plays[itemId] || 0) + 1;
    write(store);
  },

  playCount(itemId: string): number {
    return read().plays[itemId] || 0;
  },

  playCounts(): Record<string, number> {
    return { ...read().plays };
  },

  today(): DayActivity {
    return { ...EMPTY_DAY, ...read().days[localDateKey()] };
  },

  totals(): DayActivity & { activeDays: number } {
    const days = Object.values(read().days);
    return days.reduce<DayActivity & { activeDays: number }>(
      (acc, d) => ({
        seconds: acc.seconds + (d.seconds || 0),
        affirmations: acc.affirmations + (d.affirmations || 0),
        chants: acc.chants + (d.chants || 0),
        activeDays: acc.activeDays + (d.seconds > 0 || d.affirmations > 0 || d.chants > 0 ? 1 : 0),
      }),
      { seconds: 0, affirmations: 0, chants: 0, activeDays: 0 }
    );
  },

  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
