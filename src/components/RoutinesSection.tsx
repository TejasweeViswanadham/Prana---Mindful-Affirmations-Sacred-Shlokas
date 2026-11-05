import React, { useRef, useState } from 'react';
import {
  Sunrise,
  Moon,
  Wind,
  Flower2,
  Heart,
  Sparkles,
  Play,
  Pause,
  Square,
  Pencil,
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  X,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  AffirmationSource,
  MAX_STEPS,
  Routine,
  RoutineLibrary,
  RoutineStep,
  SOURCE_LABELS,
  newRoutineId,
  routineMinutes,
  stepLabel,
} from '../services/routines';
import { useDialog } from '../hooks/useDialog';
import { BREATH_PATTERNS, BREATH_PATTERN_IDS, BreathPatternId } from '../data/breathPatterns';

const ICON: Record<Routine['icon'], React.ReactNode> = {
  sunrise: <Sunrise className="w-5 h-5" />,
  moon: <Moon className="w-5 h-5" />,
  wind: <Wind className="w-5 h-5" />,
  flower: <Flower2 className="w-5 h-5" />,
  heart: <Heart className="w-5 h-5" />,
  sparkles: <Sparkles className="w-5 h-5" />,
};

const TINT: Record<Routine['icon'], string> = {
  sunrise: 'from-amber-200 to-orange-200',
  moon: 'from-indigo-200 to-violet-200',
  wind: 'from-teal-200 to-sky-200',
  flower: 'from-rose-200 to-amber-200',
  heart: 'from-pink-200 to-rose-200',
  sparkles: 'from-violet-200 to-fuchsia-200',
};

interface RoutinesSectionProps {
  routines: Routine[];
  lib: RoutineLibrary;
  activeRoutineId: string | null;
  activeStep: number | null;
  isPlaying: boolean;
  doneToday: Set<string>;
  onPlay: (routine: Routine) => void;
  onTogglePause: () => void;
  onStop: () => void;
  onSave: (routine: Routine) => void;
  onDelete: (id: string) => void;
}

export const RoutinesSection: React.FC<RoutinesSectionProps> = ({
  routines,
  lib,
  activeRoutineId,
  activeStep,
  isPlaying,
  doneToday,
  onPlay,
  onTogglePause,
  onStop,
  onSave,
  onDelete,
}) => {
  const [editing, setEditing] = useState<Routine | null>(null);

  const startNew = () =>
    setEditing({ id: newRoutineId(), name: '', icon: 'sparkles', steps: [{ kind: 'breathing', pattern: 'box', minutes: 2 }] });

  const customise = (r: Routine) =>
    setEditing(r.builtIn ? { ...r, id: newRoutineId(), name: `My ${r.name}`, builtIn: false, steps: [...r.steps] } : r);

  return (
    <section aria-labelledby="routines-heading" className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 id="routines-heading" className="text-2xl font-serif font-medium text-stone-900 dark:text-stone-50">
            Daily Routines
          </h2>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
            One tap plays a whole practice: breathing, chants and affirmations, with your soundscape.
          </p>
        </div>
        <button
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl border border-orange-300 dark:border-stone-600 text-orange-800 dark:text-amber-200 bg-white/80 dark:bg-stone-900 hover:bg-orange-50 dark:hover:bg-stone-800 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" /> Create a routine
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {routines.map(r => {
          const active = activeRoutineId === r.id;
          const playingThis = active && isPlaying;
          const done = doneToday.has(r.id);
          return (
            <article
              key={r.id}
              className={`p-5 rounded-3xl border transition-all ${
                active
                  ? 'border-orange-300 dark:border-amber-600 bg-gradient-to-br from-amber-50 to-rose-50 dark:from-stone-800 dark:to-stone-900 shadow-md'
                  : 'glass-card border-stone-200/80 dark:border-stone-800/80'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`w-11 h-11 shrink-0 rounded-2xl bg-gradient-to-br ${TINT[r.icon]} dark:from-stone-700 dark:to-stone-800 flex items-center justify-center text-stone-800 dark:text-stone-100`}>
                  {ICON[r.icon]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">{r.name}</h3>
                    {done && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200">
                        <CheckCircle2 className="w-3 h-3" /> Done today
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-stone-500 dark:text-stone-400 flex items-center gap-1 mt-0.5">
                    <Clock className="w-3 h-3" /> About {routineMinutes(r, lib)} min · {r.steps.length} {r.steps.length === 1 ? 'step' : 'steps'}
                  </div>
                </div>
                <button
                  onClick={() => customise(r)}
                  aria-label={r.builtIn ? `Customise ${r.name}` : `Edit ${r.name}`}
                  title={r.builtIn ? 'Make your own copy' : 'Edit'}
                  className="p-2 rounded-xl text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>

              <ol className="mt-4 space-y-1.5">
                {r.steps.map((s, i) => {
                  const current = active && activeStep === i;
                  const past = active && activeStep !== null && i < activeStep;
                  return (
                    <li
                      key={i}
                      aria-current={current ? 'step' : undefined}
                      className={`flex items-center gap-2 text-xs ${
                        current
                          ? 'text-orange-800 dark:text-amber-200 font-semibold'
                          : past
                            ? 'text-stone-400 dark:text-stone-500 line-through'
                            : 'text-stone-600 dark:text-stone-400'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 shrink-0 rounded-full flex items-center justify-center text-[10px] font-bold ${
                          current ? 'btn-sunrise text-white animate-pulse' : 'bg-stone-100 dark:bg-stone-800 text-stone-500'
                        }`}
                      >
                        {i + 1}
                      </span>
                      <span className="truncate">{stepLabel(s, lib)}</span>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-4 flex items-center gap-2">
                <button
                  onClick={() => (active ? onTogglePause() : onPlay(r))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl btn-sunrise text-white shadow-xs cursor-pointer"
                >
                  {playingThis ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {playingThis ? 'Pause' : active ? 'Resume' : done ? 'Play again' : 'Start'}
                </button>
                {active && (
                  <button
                    onClick={onStop}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-700 cursor-pointer"
                  >
                    <Square className="w-3 h-3" fill="currentColor" /> Stop
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {editing && (
        <RoutineEditor
          initial={editing}
          lib={lib}
          canDelete={!editing.builtIn && routines.some(r => r.id === editing.id && !r.builtIn)}
          onCancel={() => setEditing(null)}
          onSave={r => {
            onSave(r);
            setEditing(null);
          }}
          onDelete={() => {
            if (window.confirm(`Delete "${editing.name}"?`)) {
              onDelete(editing.id);
              setEditing(null);
            }
          }}
        />
      )}
    </section>
  );
};

// ---------------------------------------------------------------------------
// Editor
// ---------------------------------------------------------------------------

const selectClass =
  'text-xs rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 px-2 py-1.5 text-stone-800 dark:text-stone-200 min-w-0';

const SOURCES: AffirmationSource[] = ['favorites', 'morning', 'evening', 'peace', 'self-love', 'gratitude', 'health', 'abundance', 'beauty', 'manifestation', 'all'];

interface RoutineEditorProps {
  initial: Routine;
  lib: RoutineLibrary;
  canDelete: boolean;
  onCancel: () => void;
  onSave: (r: Routine) => void;
  onDelete: () => void;
}

const RoutineEditor: React.FC<RoutineEditorProps> = ({ initial, lib, canDelete, onCancel, onSave, onDelete }) => {
  const [name, setName] = useState(initial.name);
  const [icon, setIcon] = useState<Routine['icon']>(initial.icon);
  const [steps, setSteps] = useState<RoutineStep[]>(initial.steps);
  const [error, setError] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, true, onCancel);

  const update = (i: number, step: RoutineStep) => setSteps(s => s.map((x, j) => (j === i ? step : x)));
  const move = (i: number, d: -1 | 1) =>
    setSteps(s => {
      const j = i + d;
      if (j < 0 || j >= s.length) return s;
      const next = [...s];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const add = (step: RoutineStep) => setSteps(s => (s.length >= MAX_STEPS ? s : [...s, step]));

  const save = () => {
    if (!name.trim()) return setError('Give your routine a name.');
    if (steps.length === 0) return setError('Add at least one step.');
    onSave({ id: initial.id, name: name.trim().slice(0, 40), icon, steps });
  };

  const draft: Routine = { id: initial.id, name, icon, steps };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Edit routine"
        className="bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-serif font-medium text-stone-900 dark:text-stone-100">
            {canDelete ? 'Edit routine' : 'New routine'}
          </h3>
          <button onClick={onCancel} aria-label="Close" className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{error}</p>}

        <div className="space-y-1.5">
          <label htmlFor="routine-name" className="text-xs font-semibold text-stone-700 dark:text-stone-300">Name</label>
          <input
            id="routine-name"
            value={name}
            maxLength={40}
            onChange={e => {
              setName(e.target.value);
              setError('');
            }}
            placeholder="e.g. Before work"
            className="w-full text-sm rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 px-3 py-2 text-stone-900 dark:text-stone-100"
          />
          <div className="flex items-center gap-1.5 pt-1" role="radiogroup" aria-label="Icon">
            {(Object.keys(ICON) as Routine['icon'][]).map(k => (
              <button
                key={k}
                role="radio"
                aria-checked={icon === k}
                aria-label={k}
                onClick={() => setIcon(k)}
                className={`w-9 h-9 rounded-xl bg-gradient-to-br ${TINT[k]} dark:from-stone-700 dark:to-stone-800 flex items-center justify-center text-stone-800 dark:text-stone-100 cursor-pointer ${
                  icon === k ? 'ring-2 ring-orange-400' : 'opacity-60 hover:opacity-100'
                }`}
              >
                {ICON[k]}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">Steps</span>
            <span className="text-[11px] text-stone-500">About {routineMinutes(draft, lib)} min</span>
          </div>
          {steps.length === 0 && <p className="text-xs text-stone-500 italic">No steps yet. Add one below.</p>}
          <ol className="space-y-2">
            {steps.map((s, i) => (
              <li key={i} className="p-3 rounded-2xl bg-white dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 shrink-0 rounded-full bg-stone-100 dark:bg-stone-800 text-[10px] font-bold text-stone-500 flex items-center justify-center">{i + 1}</span>
                  <span className="flex-1 text-xs font-semibold text-stone-800 dark:text-stone-200 truncate">{stepLabel(s, lib)}</span>
                  <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="p-1 rounded text-stone-500 hover:text-stone-900 disabled:opacity-30 cursor-pointer">
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => move(i, 1)} disabled={i === steps.length - 1} aria-label="Move down" className="p-1 rounded text-stone-500 hover:text-stone-900 disabled:opacity-30 cursor-pointer">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => setSteps(st => st.filter((_, j) => j !== i))} aria-label="Remove step" className="p-1 rounded text-rose-500 hover:text-rose-700 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 pl-7">
                  {s.kind === 'affirmations' && (
                    <>
                      <select aria-label="Which affirmations" value={s.source} onChange={e => update(i, { ...s, source: e.target.value as AffirmationSource })} className={selectClass}>
                        {SOURCES.map(src => (
                          <option key={src} value={src}>{SOURCE_LABELS[src]}</option>
                        ))}
                      </select>
                      <select aria-label="How many" value={s.count} onChange={e => update(i, { ...s, count: Number(e.target.value) })} className={selectClass}>
                        {[1, 2, 3, 4, 5, 6, 8, 10].map(n => <option key={n} value={n}>{n} affirmations</option>)}
                      </select>
                    </>
                  )}
                  {s.kind === 'shloka' && (
                    <select aria-label="Shloka" value={s.id} onChange={e => update(i, { ...s, id: e.target.value })} className={selectClass}>
                      {lib.shlokas.map(sh => <option key={sh.id} value={sh.id}>{sh.title}</option>)}
                    </select>
                  )}
                  {s.kind === 'stotram' && (
                    <>
                      <select aria-label="Stotram" value={s.id} onChange={e => update(i, { ...s, id: e.target.value })} className={selectClass}>
                        {lib.stotras.map(st => <option key={st.id} value={st.id}>{st.title}</option>)}
                      </select>
                      <select aria-label="Verses" value={s.verses} onChange={e => update(i, { ...s, verses: Number(e.target.value) })} className={selectClass}>
                        {[3, 5, 10].map(n => <option key={n} value={n}>First {n} verses</option>)}
                        <option value={0}>All verses</option>
                      </select>
                    </>
                  )}
                  {s.kind === 'breathing' && (
                    <>
                      <select aria-label="Breathing pattern" value={s.pattern} onChange={e => update(i, { ...s, pattern: e.target.value as BreathPatternId })} className={selectClass}>
                        {BREATH_PATTERN_IDS.map(id => (
                          <option key={id} value={id}>
                            {BREATH_PATTERNS[id].name} ({BREATH_PATTERNS[id].rhythm})
                          </option>
                        ))}
                      </select>
                      <select aria-label="Minutes" value={s.minutes} onChange={e => update(i, { ...s, minutes: Number(e.target.value) })} className={selectClass}>
                        {[1, 2, 3, 5, 10].map(n => <option key={n} value={n}>{n} min</option>)}
                      </select>
                    </>
                  )}
                  {s.kind === 'silence' && (
                    <select aria-label="Minutes" value={s.minutes} onChange={e => update(i, { ...s, minutes: Number(e.target.value) })} className={selectClass}>
                      {[1, 2, 3, 5, 10, 15, 20].map(n => <option key={n} value={n}>{n} min</option>)}
                    </select>
                  )}
                </div>
              </li>
            ))}
          </ol>

          {steps.length < MAX_STEPS ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              <span className="text-[11px] text-stone-500 self-center mr-1">Add:</span>
              {([
                ['Breathing', { kind: 'breathing', pattern: 'box', minutes: 2 }],
                ['Affirmations', { kind: 'affirmations', source: 'peace', count: 3 }],
                ['Shloka', { kind: 'shloka', id: lib.shlokas[0]?.id ?? '' }],
                ['Stotram', { kind: 'stotram', id: lib.stotras[0]?.id ?? '', verses: 5 }],
                ['Stillness', { kind: 'silence', minutes: 2 }],
              ] as Array<[string, RoutineStep]>).map(([label, step]) => (
                <button
                  key={label}
                  onClick={() => add(step)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-orange-50 dark:bg-stone-800 text-orange-800 dark:text-amber-200 border border-orange-200 dark:border-stone-700 hover:bg-orange-100 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> {label}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-stone-500">A routine can have up to {MAX_STEPS} steps.</p>
          )}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-stone-200 dark:border-stone-800">
          {canDelete ? (
            <button onClick={onDelete} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl cursor-pointer">
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <button onClick={onCancel} className="px-3 py-2 text-xs font-semibold text-stone-600 dark:text-stone-400 rounded-xl cursor-pointer">
              Cancel
            </button>
            <button onClick={save} className="px-4 py-2 text-xs font-semibold text-white btn-sunrise rounded-xl shadow-xs cursor-pointer">
              Save routine
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
