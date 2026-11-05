import React, { useEffect, useRef, useState } from 'react';
import { useDialog } from '../hooks/useDialog';
import { X, RotateCcw, Wind, Volume2, Music2, Info } from 'lucide-react';
import { soundEngine } from '../services/soundEngine';
import { fxAudio } from '../services/fxAudio';
import { BREATH_PATTERNS, BREATH_PATTERN_IDS, BreathPatternId } from '../data/breathPatterns';

interface BreathingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SETTINGS_KEY = 'prana_breath_v1';

interface BreathSettings {
  pattern: BreathPatternId;
  voice: boolean;
  tones: boolean;
}

function loadSettings(): BreathSettings {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    return {
      pattern: s.pattern in BREATH_PATTERNS ? s.pattern : 'box',
      voice: s.voice !== false,
      tones: s.tones !== false,
    };
  } catch {
    return { pattern: 'box', voice: true, tones: true };
  }
}

const SCALE: Record<string, string> = { inhale: 'scale-[1.18]', exhale: 'scale-[0.82]', hold: '', rest: '' };

export const BreathingModal: React.FC<BreathingModalProps> = ({ isOpen, onClose }) => {
  const [settings, setSettings] = useState<BreathSettings>(loadSettings);
  const pattern = BREATH_PATTERNS[settings.pattern];
  const phases = pattern.phases;

  const [active, setActive] = useState(false);
  const [run, setRun] = useState({ index: 0, remaining: phases[0].seconds, cycles: 0 });
  const [pausedRecitation, setPausedRecitation] = useState(false);
  const [showHowTo, setShowHowTo] = useState(true);
  const stopHum = useRef<() => void>(() => undefined);

  const phase = phases[run.index] ?? phases[0];

  const update = (patch: Partial<BreathSettings>) =>
    setSettings(prev => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });

  const reset = (id: BreathPatternId = settings.pattern) => {
    setActive(false);
    setRun({ index: 0, remaining: BREATH_PATTERNS[id].phases[0].seconds, cycles: 0 });
  };

  // Closing the dialog stops everything
  useEffect(() => {
    if (!isOpen) {
      setActive(false);
      setPausedRecitation(false);
      setRun({ index: 0, remaining: phases[0].seconds, cycles: 0 });
    }
  }, [isOpen]);

  // One-second clock while breathing
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => {
      setRun(r => {
        if (r.remaining > 1) return { ...r, remaining: r.remaining - 1 };
        const next = (r.index + 1) % phases.length;
        return { index: next, remaining: phases[next].seconds, cycles: r.cycles + (next === 0 ? 1 : 0) };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [active, phases]);

  // Sound cues at the start of each phase
  useEffect(() => {
    if (!active) return;
    if (settings.tones) fxAudio.breathTone(phase.kind);
    if (settings.voice) soundEngine.speakCue(run.cycles === 0 ? phase.cue : phase.shortCue);
    if (phase.hum && settings.tones) stopHum.current = fxAudio.startHum(phase.seconds);
    if (run.index === 0 && run.cycles > 0 && !settings.tones && !settings.voice) soundEngine.ringBell();
    return () => {
      stopHum.current();
      stopHum.current = () => undefined;
    };
    // Only when a new phase starts (not every second)
  }, [active, run.index, run.cycles, settings.pattern]);

  // Stop any queued voice cue when pausing or closing
  useEffect(() => {
    if (!active) soundEngine.cancelCue();
  }, [active]);

  const dialogRef = useRef<HTMLDivElement>(null);
  useDialog(dialogRef, isOpen, onClose);

  if (!isOpen) return null;

  const begin = () => {
    if (active) {
      setActive(false);
      return;
    }
    // Don't talk over a recitation: pause it while breathing
    const st = soundEngine.getState();
    if (st.owner === 'main' && st.status === 'playing') {
      soundEngine.pause();
      setPausedRecitation(true);
    }
    setShowHowTo(false);
    setActive(true);
  };

  const choosePattern = (id: BreathPatternId) => {
    update({ pattern: id });
    reset(id);
    setShowHowTo(true);
  };

  const progress = 1 - (run.remaining - 1) / phase.seconds;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Guided breathing"
        className="bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-5 text-center max-h-[92vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
            <Wind className="w-4 h-4" />
            <span>Pranayama</span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close breathing guide"
            className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-stone-200 rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pattern picker */}
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Breathing pattern">
          {BREATH_PATTERN_IDS.map(id => {
            const p = BREATH_PATTERNS[id];
            const on = id === settings.pattern;
            return (
              <button
                key={id}
                role="radio"
                aria-checked={on}
                onClick={() => choosePattern(id)}
                className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  on
                    ? 'border-orange-400 dark:border-amber-500 bg-gradient-to-br from-amber-50 to-rose-50 dark:from-stone-800 dark:to-stone-800'
                    : 'border-stone-200 dark:border-stone-700 bg-white/70 dark:bg-stone-900/60 hover:border-orange-300'
                }`}
              >
                <div className="text-xs font-semibold text-stone-900 dark:text-stone-100">{p.name}</div>
                <div className="text-[10px] text-stone-500 dark:text-stone-400">{p.rhythm}</div>
              </button>
            );
          })}
        </div>

        {/* How to */}
        {showHowTo && !active && (
          <div className="text-left p-3.5 rounded-xl bg-white/80 dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800 space-y-2">
            <div className="text-xs font-semibold text-stone-800 dark:text-stone-200">{pattern.summary}</div>
            <ol className="list-decimal pl-4 space-y-0.5 text-[11px] text-stone-600 dark:text-stone-400 leading-relaxed">
              {pattern.howTo.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ol>
            {pattern.caution && (
              <p className="flex gap-1.5 text-[11px] text-amber-800 dark:text-amber-300">
                <Info className="w-3.5 h-3.5 shrink-0 mt-px" />
                {pattern.caution}
              </p>
            )}
          </div>
        )}

        {/* Breathing circle */}
        <div className="relative w-56 h-56 mx-auto flex items-center justify-center my-7" aria-live="polite">
          {active && phase.hum && (
            <>
              <span className="absolute inset-6 rounded-full border-2 border-amber-300/70 animate-ping" aria-hidden="true" />
              <span className="absolute inset-10 rounded-full border border-rose-300/60 animate-ping [animation-delay:400ms]" aria-hidden="true" />
            </>
          )}
          <div
            className={`absolute inset-0 rounded-full border border-stone-300 dark:border-stone-700 transition-all ease-in-out ${
              active ? SCALE[phase.kind] : ''
            }`}
            style={{ transitionDuration: `${phase.seconds}s` }}
          />
          <div
            className={`w-40 h-40 rounded-full bg-gradient-to-br from-amber-100 via-rose-100 to-violet-100 dark:from-stone-800 dark:to-stone-800 border border-stone-300 dark:border-stone-600 flex flex-col items-center justify-center transition-transform ease-in-out ${
              active ? SCALE[phase.kind] : ''
            }`}
            style={{ transitionDuration: `${phase.seconds}s` }}
          >
            <span className="text-sm font-semibold text-stone-900 dark:text-stone-100 uppercase tracking-widest">
              {active ? phase.label : 'Ready'}
            </span>
            <span className="text-4xl font-serif font-bold text-stone-800 dark:text-stone-200 tabular-nums mt-1">
              {active ? run.remaining : phases[0].seconds}
            </span>
            {phase.side && active ? (
              <span className="mt-1 text-[11px] font-semibold text-orange-700 dark:text-amber-300">
                {phase.side === 'left' ? 'Left nostril' : 'Right nostril'}
              </span>
            ) : (
              <span className="text-[10px] text-stone-600 dark:text-stone-400 mt-0.5">seconds</span>
            )}
          </div>

        </div>

        {/* Nadi Shodhana: which side */}
        {settings.pattern === 'nadi' && (
          <div className="flex justify-center gap-24 -mt-3" aria-hidden="true">
            {(['left', 'right'] as const).map(side => (
              <span
                key={side}
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  active && phase.side === side ? 'btn-sunrise text-white shadow' : 'bg-stone-200 dark:bg-stone-800 text-stone-500'
                }`}
              >
                {side === 'left' ? 'L' : 'R'}
              </span>
            ))}
          </div>
        )}

        {/* Phase progress + guidance */}
        <div className="space-y-2">
          <div className="h-1 w-40 mx-auto rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden" aria-hidden="true">
            <div className="h-full bg-gradient-to-r from-amber-400 to-rose-400 transition-[width] duration-1000 ease-linear" style={{ width: active ? `${Math.round(progress * 100)}%` : '0%' }} />
          </div>
          <div className="text-xs text-stone-600 dark:text-stone-400">
            Rounds completed: <span className="tabular-nums font-semibold text-stone-900 dark:text-stone-100">{run.cycles}</span>
            <div className="text-[11px] mt-1 min-h-[2.5em]">{active ? phase.guidance : `${pattern.name} · ${pattern.rhythm}`}</div>
          </div>
        </div>

        {pausedRecitation && (
          <p className="text-[11px] text-stone-500 dark:text-stone-400">Your recitation is paused. Resume it from the player bar when you're done.</p>
        )}

        {/* Sound options */}
        <div className="flex items-center justify-center gap-2">
          {([
            ['voice', 'Voice cues', <Volume2 key="v" className="w-3.5 h-3.5" />],
            ['tones', settings.pattern === 'bhramari' ? 'Tones & hum' : 'Tones', <Music2 key="t" className="w-3.5 h-3.5" />],
          ] as const).map(([key, label, icon]) => (
            <button
              key={key}
              role="switch"
              aria-checked={settings[key]}
              onClick={() => update({ [key]: !settings[key] } as Partial<BreathSettings>)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-full border cursor-pointer transition-colors ${
                settings[key]
                  ? 'border-orange-300 bg-orange-50 text-orange-800 dark:border-amber-600 dark:bg-stone-800 dark:text-amber-200'
                  : 'border-stone-200 dark:border-stone-700 text-stone-500 line-through'
              }`}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            onClick={() => reset()}
            className="p-2.5 rounded-lg border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer"
            title="Start over"
            aria-label="Start over"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={begin}
            className="px-6 py-2.5 rounded-lg btn-sunrise font-semibold text-xs shadow-md transition-colors cursor-pointer text-white"
          >
            {active ? 'Pause' : run.cycles > 0 || run.index > 0 ? 'Continue' : 'Begin Breathing'}
          </button>
        </div>
      </div>
    </div>
  );
};
