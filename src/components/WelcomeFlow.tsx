import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Volume2,
  ShieldCheck,
  Wind,
  Moon,
  Flower2,
  Sun,
  Heart,
  Sparkles,
} from 'lucide-react';
import { VoiceStyle } from '../types';
import { ChantScript, soundEngine, SpeechLang } from '../services/soundEngine';
import { useDialog } from '../hooks/useDialog';

export type WelcomeGoal = 'calm' | 'sleep' | 'devotion' | 'positivity' | 'gratitude';

export interface WelcomeResult {
  goal: WelcomeGoal | null;
  /** true = do the suggested thing now; false = just look around */
  startNow: boolean;
}

const STORAGE_KEY = 'prana_welcome_v1';
/** Signs that someone has used Prana before (so they skip the welcome) */
const USAGE_KEYS = [
  'prana_favorites_v1',
  'prana_encrypted_vault_v1',
  'prana_guided_journal_vault_v1',
  'prana_custom_affirmations_v1',
  'prana_activity_v1',
  'prana_vault_mode_v1',
];

/** Show the welcome only on a fresh install, once. */
export function shouldShowWelcome(): boolean {
  try {
    if (localStorage.getItem(STORAGE_KEY)) return false;
    if (USAGE_KEYS.some(k => localStorage.getItem(k) !== null)) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ done: true, returning: true }));
      return false;
    }
    return true;
  } catch {
    return false; // storage unavailable: don't nag on every visit
  }
}

export function markWelcomeDone(goal: WelcomeGoal | null) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ done: true, goal, at: new Date().toISOString() }));
  } catch {
    /* ignore */
  }
}

const GOALS: Array<{ id: WelcomeGoal; title: string; hint: string; icon: React.ReactNode; tint: string }> = [
  { id: 'calm', title: 'Feel calmer', hint: 'Breathing, calming games, singing bowls', icon: <Wind className="w-5 h-5" />, tint: 'from-teal-100 to-sky-100' },
  { id: 'sleep', title: 'Sleep better', hint: 'Evening affirmations with a sleep timer', icon: <Moon className="w-5 h-5" />, tint: 'from-indigo-100 to-violet-100' },
  { id: 'devotion', title: 'Chant & pray', hint: 'Stotrams and shlokas, verse by verse', icon: <Flower2 className="w-5 h-5" />, tint: 'from-amber-100 to-orange-100' },
  { id: 'positivity', title: 'Positive mindset', hint: 'Spoken affirmations to start the day', icon: <Sun className="w-5 h-5" />, tint: 'from-yellow-100 to-amber-100' },
  { id: 'gratitude', title: 'Gratitude & journaling', hint: 'Three good things, mood check-ins', icon: <Heart className="w-5 h-5" />, tint: 'from-rose-100 to-pink-100' },
];

const SUGGESTION: Record<WelcomeGoal, { headline: string; detail: string; cta: string }> = {
  calm: {
    headline: 'Start with a two-minute reset',
    detail: 'The Relieve Stress space has breathing, bubble-pop, colouring and more. The Breathe button at the top is always one tap away.',
    cta: 'Open Relieve Stress',
  },
  sleep: {
    headline: 'Wind down with evening affirmations',
    detail: 'Tip: tap the moon in the player bar to set a sleep timer. Prana fades out by itself, and keeps repeating until then.',
    cta: 'Play evening affirmations',
  },
  devotion: {
    headline: 'Begin with a stotram',
    detail: 'Pick a stotram, follow the verses as they are chanted, or open the verse reader to go one verse at a time.',
    cta: 'Open Stotras',
  },
  positivity: {
    headline: 'Start with morning affirmations',
    detail: 'Listen to a short flow of affirmations. Tap the heart on any you like to keep them in Favourites.',
    cta: 'Play morning affirmations',
  },
  gratitude: {
    headline: 'Write three good things',
    detail: 'It takes about a minute. Your entries stay on this device, and you can add a passphrase in Privacy settings.',
    cta: 'Open the gratitude journal',
  },
};

const PREVIEW: Record<SpeechLang, string> = {
  en: 'I am calm, I am grateful, and I am at peace.',
  sa: 'ॐ नमः शिवाय। सर्वे भवन्तु सुखिनः॥',
  te: 'ఓం నమః శివాయ। సర్వే భవంతు సుఖినః॥',
};

interface WelcomeFlowProps {
  chantScript: ChantScript;
  setChantScript: (s: ChantScript) => void;
  voiceStyle: VoiceStyle;
  setVoiceStyle: (s: VoiceStyle) => void;
  onFinish: (result: WelcomeResult) => void;
}

const choice = (active: boolean) =>
  `w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
    active
      ? 'border-orange-400 dark:border-amber-500 bg-gradient-to-br from-amber-50 to-rose-50 dark:from-stone-800 dark:to-stone-800 ring-2 ring-orange-300/60 dark:ring-amber-500/40'
      : 'border-stone-200 dark:border-stone-700 bg-white/80 dark:bg-stone-900/60 hover:border-orange-300'
  }`;

export const WelcomeFlow: React.FC<WelcomeFlowProps> = ({ chantScript, setChantScript, voiceStyle, setVoiceStyle, onFinish }) => {
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<WelcomeGoal | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const STEPS = 4;

  const stopPreview = () => {
    if (soundEngine.getState().owner === 'preview') soundEngine.stop();
  };
  const finish = (startNow: boolean) => {
    stopPreview();
    onFinish({ goal, startNow });
  };
  useDialog(dialogRef, true, () => finish(false)); // Escape = skip

  const preview = (lang: SpeechLang) => {
    soundEngine.play([{ text: PREVIEW[lang], lang, pauseAfterMs: 300 }], { owner: 'preview' });
  };
  const chantLang: SpeechLang = chantScript === 'telugu' ? 'te' : 'sa';
  const deep = voiceStyle === 'vedic-chant';

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-gradient-to-br from-amber-100/80 via-rose-100/80 to-violet-100/80 dark:from-stone-950/90 dark:via-stone-950/90 dark:to-stone-900/90 backdrop-blur-md">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Welcome to Prana"
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white/95 dark:bg-stone-900/95 border border-white dark:border-stone-800 shadow-2xl p-6 sm:p-8"
      >
        {/* Top bar: progress + skip */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-1.5" aria-label={`Step ${step + 1} of ${STEPS}`}>
            {Array.from({ length: STEPS }, (_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${i === step ? 'w-6 bg-orange-500' : i < step ? 'w-1.5 bg-orange-300' : 'w-1.5 bg-stone-200 dark:bg-stone-700'}`}
              />
            ))}
          </div>
          <button
            onClick={() => finish(false)}
            className="text-xs font-medium text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 px-2 py-1 rounded-lg cursor-pointer"
          >
            Skip
          </button>
        </div>

        {/* Step 1: welcome */}
        {step === 0 && (
          <div className="space-y-5 sr-fade-in">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-300 via-orange-300 to-rose-300 flex items-center justify-center text-2xl shadow-md" aria-hidden="true">
              🪷
            </div>
            <div>
              <h1 className="text-3xl font-serif font-medium text-stone-900 dark:text-stone-50">Welcome to Prana</h1>
              <p className="text-sm text-stone-600 dark:text-stone-400 mt-2 leading-relaxed">
                A quiet space for spoken affirmations, sacred chants, calming tools and a private journal.
                Let's set it up for you. It takes about 30 seconds.
              </p>
            </div>
            <div className="flex gap-3 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-emerald-900 dark:text-emerald-100">
              <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" />
              <p className="text-xs leading-relaxed">
                <strong>No account, no tracking.</strong> Everything you write or save stays on this device.
              </p>
            </div>
          </div>
        )}

        {/* Step 2: goal */}
        {step === 1 && (
          <div className="space-y-4 sr-fade-in">
            <div>
              <h2 className="text-2xl font-serif font-medium text-stone-900 dark:text-stone-50">What brings you here?</h2>
              <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">Pick one to start. Everything else is still there.</p>
            </div>
            <div className="grid gap-2" role="radiogroup" aria-label="Your goal">
              {GOALS.map(g => (
                <button
                  key={g.id}
                  role="radio"
                  aria-checked={goal === g.id}
                  onClick={() => setGoal(g.id)}
                  className={`${choice(goal === g.id)} flex items-center gap-3`}
                >
                  <span className={`w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br ${g.tint} dark:from-stone-700 dark:to-stone-800 flex items-center justify-center text-stone-700 dark:text-stone-200`}>
                    {g.icon}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-stone-900 dark:text-stone-100">{g.title}</span>
                    <span className="block text-xs text-stone-500 dark:text-stone-400">{g.hint}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 3: voice & language */}
        {step === 2 && (
          <div className="space-y-5 sr-fade-in">
            <div>
              <h2 className="text-2xl font-serif font-medium text-stone-900 dark:text-stone-50">How should chants sound?</h2>
              <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">Tap the speaker to hear it. You can change this any time in Sound &amp; Voice.</p>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-stone-700 dark:text-stone-300">Chant in</div>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Chant language">
                {([
                  { id: 'sanskrit', label: 'Sanskrit', native: 'संस्कृतम्', lang: 'sa' },
                  { id: 'telugu', label: 'Telugu', native: 'తెలుగు', lang: 'te' },
                ] as const).map(o => (
                  <div key={o.id} className="relative">
                    <button
                      role="radio"
                      aria-checked={chantScript === o.id}
                      onClick={() => setChantScript(o.id)}
                      className={`${choice(chantScript === o.id)} pr-11`}
                    >
                      <span className="block text-sm font-semibold text-stone-900 dark:text-stone-100">{o.label}</span>
                      <span className={`block text-sm text-stone-600 dark:text-stone-400 ${o.id === 'telugu' ? 'font-telugu' : 'font-devanagari'}`}>{o.native}</span>
                    </button>
                    <button
                      onClick={() => {
                        setChantScript(o.id);
                        preview(o.lang);
                      }}
                      aria-label={`Hear ${o.label}`}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 rounded-xl text-orange-700 dark:text-amber-300 hover:bg-orange-100 dark:hover:bg-stone-800 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-stone-700 dark:text-stone-300">Voice</div>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Voice character">
                {([
                  { id: 'female-soothing', label: 'Gentle', hint: 'Soft, natural pace' },
                  { id: 'vedic-chant', label: 'Deep chanting', hint: 'Slower and lower' },
                ] as const).map(o => {
                  const active = o.id === 'vedic-chant' ? deep : !deep;
                  return (
                    <div key={o.id} className="relative">
                      <button role="radio" aria-checked={active} onClick={() => setVoiceStyle(o.id)} className={`${choice(active)} pr-11`}>
                        <span className="block text-sm font-semibold text-stone-900 dark:text-stone-100">{o.label}</span>
                        <span className="block text-xs text-stone-500 dark:text-stone-400">{o.hint}</span>
                      </button>
                      <button
                        onClick={() => {
                          setVoiceStyle(o.id);
                          // let the new voice setting reach the sound engine first
                          setTimeout(() => preview(chantLang), 60);
                        }}
                        aria-label={`Hear ${o.label} voice`}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 rounded-xl text-orange-700 dark:text-amber-300 hover:bg-orange-100 dark:hover:bg-stone-800 cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Step 4: personal suggestion */}
        {step === 3 && (
          <div className="space-y-5 sr-fade-in">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-300 via-orange-300 to-rose-300 flex items-center justify-center shadow-md text-white">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-2xl font-serif font-medium text-stone-900 dark:text-stone-50">
                {goal ? SUGGESTION[goal].headline : "You're all set"}
              </h2>
              <p className="text-sm text-stone-600 dark:text-stone-400 mt-2 leading-relaxed">
                {goal
                  ? SUGGESTION[goal].detail
                  : 'Explore affirmations, shlokas, stotras, calming tools and your journal from the tabs at the top.'}
              </p>
            </div>
          </div>
        )}

        {/* Last step: one clear, full-width action; Back and "Just explore" underneath */}
        {step === STEPS - 1 && (
          <div className="mt-8 space-y-3">
            <button
              onClick={() => finish(!!goal)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-5 py-3 text-sm font-semibold text-white btn-sunrise rounded-xl shadow-sm cursor-pointer"
            >
              {goal ? SUGGESTION[goal].cta : 'Start exploring'}
              <ArrowRight className="w-4 h-4" />
            </button>
            <div className="flex items-center justify-between">
              <button
                onClick={() => setStep(s => s - 1)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 rounded-xl cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              {goal && (
                <button
                  onClick={() => finish(false)}
                  className="px-3 py-2 text-xs font-semibold text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 rounded-xl cursor-pointer whitespace-nowrap"
                >
                  Just explore
                </button>
              )}
            </div>
          </div>
        )}

        {/* Navigation (steps 1–3) */}
        {step < STEPS - 1 && (
        <div className="mt-8 flex items-center justify-between gap-3">
          {step > 0 ? (
            <button
              onClick={() => setStep(s => s - 1)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 rounded-xl cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
          ) : (
            <span />
          )}

          <button
            onClick={() => {
              stopPreview();
              setStep(s => s + 1);
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white btn-sunrise rounded-xl shadow-sm cursor-pointer"
          >
            {step === 0 ? "Let's begin" : step === 1 && !goal ? 'Skip this' : 'Next'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        )}
      </div>
    </div>
  );
};
