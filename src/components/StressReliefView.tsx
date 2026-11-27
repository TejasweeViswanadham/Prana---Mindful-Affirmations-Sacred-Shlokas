import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Sparkles,
  RotateCcw,
  Volume2,
  Square,
  Heart,
  Flower2,
  CircleDot,
  CheckCircle2,
} from 'lucide-react';
import { fxAudio } from '../services/fxAudio';
import { soundEngine } from '../services/soundEngine';
import { MandalaColoring } from './stress/MandalaColoring';
import { MemoryMatch } from './stress/MemoryMatch';
import { WorryLanterns } from './stress/WorryLanterns';

type StressToolTab = 'bubbles' | 'coloring' | 'sand' | 'bowls' | 'pond' | 'memory' | 'lanterns' | 'stone' | 'grounding';

const AFFIRMATION_WORDS = [
  'Peace', 'Let Go', 'Breathe', 'Calm', 'Softness', 'Ease',
  'Healed', 'Safe', 'Glow', 'Relax', 'Stillness', 'Release',
  'Joy', 'Grace', 'Light', 'Freedom', 'Trust', 'Quiet',
  'Centered', 'Rest', 'Patience', 'Balance', 'Harmony', 'Open',
  'Unhurried', 'Present', 'Soothing', 'Radiant', 'Kindness', 'Strength',
  'Clarity', 'Content', 'Gentle', 'Space', 'Flow', 'Serene',
];

const BOWL_PRESETS = [
  { id: 'om', name: '136.1 Hz Om Prana', note: 'Root Chakra / Primal Calm', freq: 136.1, color: 'from-amber-200 to-orange-300 dark:from-amber-800 dark:to-orange-900', border: 'border-amber-400' },
  { id: 'earth', name: '256 Hz Grounding C', note: 'Earth Resonance / Stability', freq: 256.0, color: 'from-rose-200 to-amber-200 dark:from-rose-800 dark:to-amber-900', border: 'border-rose-400' },
  { id: 'heart', name: '341 Hz Anahata F', note: 'Heart Center / Compassion', freq: 341.3, color: 'from-emerald-200 to-teal-300 dark:from-emerald-800 dark:to-teal-900', border: 'border-emerald-400' },
  { id: 'miracle', name: '432 Hz Miracle Tone', note: 'Bright, Airy Calm', freq: 432.0, color: 'from-sky-200 to-indigo-300 dark:from-sky-800 dark:to-indigo-900', border: 'border-sky-400' },
  { id: 'love', name: '528 Hz Transformation', note: 'Uplifting & Open', freq: 528.0, color: 'from-violet-200 to-fuchsia-300 dark:from-violet-800 dark:to-fuchsia-900', border: 'border-violet-400' },
];

/** Internal drawing size of the sand and pond canvases; CSS scales them to fit. */
const CANVAS_W = 620;
const CANVAS_H = 380;

/** Pointer position in canvas pixels, whatever size the canvas is displayed at. */
function canvasPoint(e: React.PointerEvent<HTMLCanvasElement> | React.MouseEvent<HTMLCanvasElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) * CANVAS_W) / rect.width,
    y: ((e.clientY - rect.top) * CANVAS_H) / rect.height,
  };
}

/** Place a DOM overlay centred on a canvas point, scaling with the canvas. */
function overlayStyle(x: number, y: number, diameter: number): React.CSSProperties {
  return {
    left: `${(x / CANVAS_W) * 100}%`,
    top: `${(y / CANVAS_H) * 100}%`,
    width: `${(diameter / CANVAS_W) * 100}%`,
    aspectRatio: '1 / 1',
    transform: 'translate(-50%, -50%)',
  };
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

interface FloatingLotus {
  id: number;
  x: number;
  y: number;
  size: number;
  rotation: number;
  color: string;
}

export const StressReliefView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<StressToolTab>('bubbles');

  // -------------------------------------------------------------
  // Background music (independent of any recitation)
  // -------------------------------------------------------------
  const [bgMusicOn, setBgMusicOn] = useState(false);
  const [recitationActive, setRecitationActive] = useState(() => {
    const st = soundEngine.getState();
    return st.owner === 'main' && st.status !== 'idle';
  });
  const bgMusicOnRef = useRef(false);
  bgMusicOnRef.current = bgMusicOn;

  useEffect(() => {
    // A recitation brings its own soundscape and fades it out when it ends
    const off = soundEngine.subscribe(st => {
      const active = st.owner === 'main' && st.status !== 'idle';
      setRecitationActive(active);
      if (active) setBgMusicOn(false);
    });
    const onSleep = () => setBgMusicOn(false);
    window.addEventListener('prana:sleep-timer-ended', onSleep);
    return () => {
      off();
      window.removeEventListener('prana:sleep-timer-ended', onSleep);
      // Leaving the tab: don't leave music running with no way to stop it
      if (bgMusicOnRef.current) soundEngine.fadeOutAmbient(1.5);
    };
  }, []);

  const toggleBgMusic = () => {
    if (bgMusicOn) {
      soundEngine.fadeOutAmbient(1.5);
      setBgMusicOn(false);
    } else {
      soundEngine.startSoundscape('singing-bowl', 0.4);
      setBgMusicOn(true);
    }
  };

  // -------------------------------------------------------------
  // Tool 1: Tactile Bubble Wrap
  // -------------------------------------------------------------
  const [poppedState, setPoppedState] = useState<boolean[]>(() => Array(36).fill(false));
  const [totalPops, setTotalPops] = useState<number>(0);

  const handlePopBubble = (index: number) => {
    if (poppedState[index]) return;
    fxAudio.playPop(0.9 + (index % 12) * 0.04);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.(12);
    }
    setPoppedState(prev => {
      const next = [...prev];
      next[index] = true;
      return next;
    });
    setTotalPops(p => p + 1);
  };

  const handleResetBubbles = () => {
    fxAudio.playWaterDrop();
    setPoppedState(Array(36).fill(false));
  };

  // -------------------------------------------------------------
  // Tool 2: Zen Sand Garden Canvas
  // -------------------------------------------------------------
  const sandCanvasRef = useRef<HTMLCanvasElement | null>(null);
  // Refs, not state: pointer moves fire constantly and must not re-render the view
  const isRakingRef = useRef(false);
  const lastSandPosRef = useRef<{ x: number; y: number } | null>(null);
  const [sandMode, setSandMode] = useState<'rake' | 'stone'>('rake');
  const [stones, setStones] = useState<Array<{ x: number; y: number; r: number; color: string }>>([
    { x: 120, y: 100, r: 24, color: '#44403c' },
    { x: 380, y: 180, r: 32, color: '#292524' },
    { x: 260, y: 280, r: 20, color: '#57534e' },
  ]);

  const initSandCanvas = useCallback(() => {
    const canvas = sandCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Fill canvas with warm soft sand texture
    ctx.fillStyle = '#f4e9d8';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle natural sand grain
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(215, 196, 170, 0.45)' : 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 1.5, 1.5);
    }

    // Default meditative concentric rippled rings
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(190, 168, 140, 0.6)';
    for (let r = 20; r < 360; r += 22) {
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'sand') {
      initSandCanvas();
    }
  }, [activeTab, initSandCanvas]);

  const handleSandPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = canvasPoint(e);

    if (sandMode === 'stone') {
      fxAudio.playWaterDrop();
      setStones(prev => [...prev, { x, y, r: 18 + Math.random() * 16, color: '#3f3f46' }]);
      return;
    }

    isRakingRef.current = true;
    lastSandPosRef.current = { x, y };
    // Keep raking even if the finger slides past the edge of the canvas
    e.currentTarget.setPointerCapture?.(e.pointerId);
    fxAudio.playRakeGrain();
  };

  const handleSandPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const last = lastSandPosRef.current;
    if (!isRakingRef.current || sandMode !== 'rake' || !last) return;
    const { x, y } = canvasPoint(e);
    const dx = x - last.x;
    const dy = y - last.y;
    const len = Math.hypot(dx, dy);
    if (len < 1.5) return;

    const ctx = sandCanvasRef.current?.getContext('2d');
    if (!ctx) return;

    // Tines sit side by side, perpendicular to the direction of the stroke
    const px = -dy / len;
    const py = dx / len;
    const tineSpacing = 8;
    const numTines = 3;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = -Math.floor(numTines / 2); i <= Math.floor(numTines / 2); i++) {
      const ox = px * i * tineSpacing;
      const oy = py * i * tineSpacing;
      // Dark furrow
      ctx.strokeStyle = 'rgba(165, 142, 115, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(last.x + ox, last.y + oy);
      ctx.lineTo(x + ox, y + oy);
      ctx.stroke();

      // Highlight crest
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(last.x + ox - 1, last.y + oy - 1);
      ctx.lineTo(x + ox - 1, y + oy - 1);
      ctx.stroke();
    }

    if (Math.random() < 0.25) {
      fxAudio.playRakeGrain();
    }

    lastSandPosRef.current = { x, y };
  };

  const handleSandPointerUp = () => {
    isRakingRef.current = false;
    lastSandPosRef.current = null;
  };

  // -------------------------------------------------------------
  // Tool 3: Singing Bowls
  // -------------------------------------------------------------
  const [activeBowlId, setActiveBowlId] = useState<string | null>(null);

  const handleStrikeBowl = (bowl: (typeof BOWL_PRESETS)[0]) => {
    setActiveBowlId(bowl.id);
    fxAudio.playBowl(bowl.freq, 4.5);
    setTimeout(() => {
      setActiveBowlId(curr => (curr === bowl.id ? null : curr));
    }, 4500);
  };

  // -------------------------------------------------------------
  // Tool 4: Tranquil Ripple Pond & Lotus
  // -------------------------------------------------------------
  const pondCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ripplesRef = useRef<Ripple[]>([]);
  const [lotuses, setLotuses] = useState<FloatingLotus[]>([
    { id: 1, x: 120, y: 110, size: 36, rotation: 15, color: '#f472b6' },
    { id: 2, x: 360, y: 160, size: 44, rotation: -20, color: '#fb7185' },
    { id: 3, x: 220, y: 240, size: 38, rotation: 40, color: '#e879f9' },
  ]);

  /** Starts the ripple animation; set while the pond is shown. */
  const pondKickRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (activeTab !== 'pond') return;
    let animId = 0;
    let running = false;
    const canvas = pondCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Deep peaceful turquoise water gradient
      const grad = ctx.createRadialGradient(
        canvas.width / 2,
        canvas.height / 2,
        20,
        canvas.width / 2,
        canvas.height / 2,
        canvas.width / 1.4
      );
      grad.addColorStop(0, '#0f766e');
      grad.addColorStop(0.6, '#115e59');
      grad.addColorStop(1, '#042f2e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Update and draw ripples
      ripplesRef.current = ripplesRef.current.filter(r => r.alpha > 0.01);
      ripplesRef.current.forEach(r => {
        r.radius += 1.8;
        r.alpha *= 0.975;

        ctx.save();
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(204, 251, 241, ${r.alpha})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(r.x, r.y, Math.max(0, r.radius - 8), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(153, 246, 228, ${r.alpha * 0.6})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      });

      // Only keep animating while there are ripples; a still pond needs no redraws
      if (ripplesRef.current.length > 0) animId = requestAnimationFrame(render);
      else running = false;
    };

    const kick = () => {
      if (running) return;
      running = true;
      animId = requestAnimationFrame(render);
    };
    pondKickRef.current = kick;
    kick(); // draw the water once
    return () => {
      cancelAnimationFrame(animId);
      pondKickRef.current = () => {};
    };
  }, [activeTab]);

  const handlePondClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = canvasPoint(e);

    ripplesRef.current.push({
      x,
      y,
      radius: 5,
      maxRadius: 280,
      alpha: 0.9,
    });
    pondKickRef.current();
    fxAudio.playWaterDrop();

    // Occasional lotus drop
    if (Math.random() < 0.25 && lotuses.length < 12) {
      setLotuses(prev => [
        ...prev,
        {
          id: Date.now(),
          x,
          y,
          size: 32 + Math.random() * 16,
          rotation: Math.random() * 360,
          color: ['#f472b6', '#fb7185', '#e879f9', '#f9a8d4'][Math.floor(Math.random() * 4)],
        },
      ]);
    }
  };

  // -------------------------------------------------------------
  // Tool 5: Virtual Worry Stone
  // -------------------------------------------------------------
  const [holdingStone, setHoldingStone] = useState(false);
  const [stoneSeconds, setStoneSeconds] = useState(0);

  useEffect(() => {
    if (!holdingStone) return;
    const interval = setInterval(() => {
      setStoneSeconds(s => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [holdingStone]);

  const getSomaticGuidance = (sec: number) => {
    const cycle = sec % 16;
    if (cycle < 4) return { phase: 'Inhale gently...', cue: 'Soak in fresh prana and lightness.' };
    if (cycle < 8) return { phase: 'Hold in stillness...', cue: 'Drop your shoulders away from your ears.' };
    if (cycle < 12) return { phase: 'Exhale deeply...', cue: 'Unclench your jaw and release your brow.' };
    return { phase: 'Rest in pure ease...', cue: 'Feel the supportive earth beneath you.' };
  };

  // -------------------------------------------------------------
  // Tool 6: 5-4-3-2-1 Sensory Grounding Practice
  // -------------------------------------------------------------
  const [groundingChecks, setGroundingChecks] = useState<Record<string, boolean>>({});

  const GROUNDING_STEPS = [
    { id: 'step5', count: 5, label: '5 Things you can SEE', desc: 'Notice 5 distinct colors, shapes, or quiet details in your surroundings.', icon: '👁️' },
    { id: 'step4', count: 4, label: '4 Things you can TOUCH', desc: 'Feel the smooth cloth on your skin, the cool chair, or your feet on the ground.', icon: '✋' },
    { id: 'step3', count: 3, label: '3 Things you can HEAR', desc: 'Listen for gentle distant sounds, the hum of room air, or your soft breath.', icon: '👂' },
    { id: 'step2', count: 2, label: '2 Things you can SMELL', desc: 'Notice the crisp air, warm tea, incense, or scent of clean cotton.', icon: '👃' },
    { id: 'step1', count: 1, label: '1 Kind truth about yourself', desc: 'Speak to yourself: "I am safe, I am doing my best, and this moment is peaceful."', icon: '💖' },
  ];

  const handleToggleGrounding = (id: string) => {
    fxAudio.playPop(1.1);
    setGroundingChecks(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-8 pb-32">
      {/* Sanctuary Header */}
      <div className="p-6 sm:p-8 rounded-3xl glass-card border border-stone-200/80 dark:border-stone-800/80 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-orange-700 dark:text-amber-300 uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-orange-500" />
              <span>Mindful Decompression &amp; Somatic Rest</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-serif font-medium text-stone-900 dark:text-stone-50 mt-1">
              Relieve Stress &amp; Calm the Mind
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-400 mt-1 max-w-2xl leading-relaxed">
              Tactile mindful toys, Tibetan singing bowl acoustics, an interactive zen sand garden, and grounding somatic resets to melt tension within 60 seconds.
            </p>
          </div>

          {/* Quick Ambient Soundscape Launch */}
          <div className="flex items-center gap-2 bg-white/70 dark:bg-stone-800/60 p-2.5 rounded-2xl border border-stone-200/80 dark:border-stone-700">
            <Volume2 className="w-4 h-4 text-orange-600 dark:text-amber-300 shrink-0" />
            <div className="text-xs">
              <div className="font-semibold text-stone-800 dark:text-stone-200">Soothing Stream &amp; Bowls</div>
              <div className="text-[10px] text-stone-500">Procedural background audio</div>
            </div>
            {recitationActive ? (
              <span className="ml-1 text-[10px] text-stone-500 max-w-[7rem] leading-tight">
                Playing with your recitation
              </span>
            ) : (
              <button
                onClick={toggleBgMusic}
                aria-pressed={bgMusicOn}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium btn-sunrise text-white rounded-xl shadow-xs cursor-pointer ml-1"
              >
                {bgMusicOn ? (
                  <>
                    <Square className="w-3 h-3" fill="currentColor" /> Stop
                  </>
                ) : (
                  'Play'
                )}
              </button>
            )}
          </div>
        </div>

        {/* Tab Navigation Chips */}
        <div className="flex items-center gap-2 mt-6 overflow-x-auto no-scrollbar pb-1">
          {[
            { id: 'bubbles', label: 'Pop & Let Go', icon: '🫧' },
            { id: 'coloring', label: 'Mandala Colouring', icon: '🎨' },
            { id: 'sand', label: 'Zen Sand Rake', icon: '🏖️' },
            { id: 'bowls', label: 'Singing Bowls', icon: '🔔' },
            { id: 'pond', label: 'Lotus Ripple Pond', icon: '🪷' },
            { id: 'memory', label: 'Memory Match', icon: '🃏' },
            { id: 'lanterns', label: 'Worry Lanterns', icon: '🏮' },
            { id: 'stone', label: 'Worry Stone Hold', icon: '🪨' },
            { id: 'grounding', label: '5-4-3-2-1 Reset', icon: '🧘' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as StressToolTab)}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl whitespace-nowrap transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'btn-sunrise text-white shadow-xs font-semibold'
                  : 'bg-white/80 dark:bg-stone-800/80 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700 hover:border-orange-300'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* -------------------------------------------------------- */}
      {/* ACTIVITY 1: SENSORY BUBBLE WRAP / POP-IT */}
      {/* -------------------------------------------------------- */}
      {activeTab === 'bubbles' && (
        <div className="p-6 sm:p-8 rounded-3xl glass-card border border-stone-200/80 dark:border-stone-800/80 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <span>🫧 Tactile Bubble Pop-It</span>
                <span className="text-xs font-sans px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800">
                  Sensory ASMR
                </span>
              </h2>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                Tap each silicone bubble to pop nervous tension away and reveal peaceful mindful thoughts.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-stone-600 dark:text-stone-400">
                Popped: <strong className="text-orange-600 dark:text-amber-400">{poppedState.filter(Boolean).length} / 36</strong>
                {totalPops > 0 && <span className="opacity-70 ml-1.5">({totalPops} total)</span>}
              </span>
              <button
                onClick={handleResetBubbles}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset All</span>
              </button>
            </div>
          </div>

          {/* Bubbles Grid: 4 across on phones (9 rows), 6 x 6 from the sm breakpoint */}
          <div className="p-3 sm:p-6 rounded-2xl bg-gradient-to-br from-amber-50 via-rose-50 to-orange-50 dark:from-stone-900 dark:via-stone-900 dark:to-stone-900/80 border border-orange-200/60 dark:border-stone-800 max-w-2xl mx-auto shadow-inner">
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-3 sm:gap-4 place-items-center">
              {poppedState.map((popped, idx) => {
                const word = AFFIRMATION_WORDS[idx % AFFIRMATION_WORDS.length];
                const colorGradients = [
                  'from-rose-300 via-pink-200 to-amber-200',
                  'from-amber-300 via-orange-200 to-yellow-200',
                  'from-emerald-300 via-teal-200 to-cyan-200',
                  'from-sky-300 via-indigo-200 to-violet-200',
                  'from-violet-300 via-fuchsia-200 to-rose-200',
                  'from-lime-300 via-amber-200 to-emerald-200',
                ];
                const grad = colorGradients[idx % colorGradients.length];

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handlePopBubble(idx)}
                    aria-label={`Pop bubble ${idx + 1}: ${word}`}
                    className={`relative w-full max-w-16 aspect-square rounded-full transition-all duration-200 flex flex-col items-center justify-center select-none cursor-pointer ${
                      popped
                        ? 'scale-90 bg-stone-200/70 dark:bg-stone-800/80 shadow-inner border border-stone-300 dark:border-stone-700'
                        : `scale-100 bg-gradient-to-br ${grad} dark:from-stone-700 dark:to-stone-800 shadow-[0_6px_14px_rgba(0,0,0,0.12)] hover:scale-105 active:scale-95 border-2 border-white/80 dark:border-stone-600`
                    }`}
                  >
                    {popped ? (
                      <span className="text-[10px] sm:text-[11px] font-bold text-stone-500 dark:text-stone-400 tracking-tight text-center px-1 sr-pop-in">
                        {word}
                      </span>
                    ) : (
                      <>
                        <div className="w-3.5 h-3.5 sm:w-5 sm:h-5 rounded-full bg-white/40 dark:bg-white/10 blur-[1px]" />
                        <span className="absolute bottom-1.5 w-6 h-1 rounded-full bg-black/10 blur-[1px]" />
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* ACTIVITY 2: ZEN SAND GARDEN CANVAS */}
      {/* -------------------------------------------------------- */}
      {activeTab === 'coloring' && <MandalaColoring />}
      {activeTab === 'memory' && <MemoryMatch />}
      {activeTab === 'lanterns' && <WorryLanterns />}

      {activeTab === 'sand' && (
        <div className="p-6 sm:p-8 rounded-3xl glass-card border border-stone-200/80 dark:border-stone-800/80 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <span>🏖️ Interactive Zen Sand Garden</span>
                <span className="text-xs font-sans px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800">
                  Rake &amp; Stillness
                </span>
              </h2>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                Drag your cursor or finger through the raked sand to create flowing meditative wave patterns.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setSandMode('rake')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                  sandMode === 'rake'
                    ? 'btn-sunrise text-white border-transparent'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700'
                }`}
              >
                🌾 Bamboo Rake
              </button>
              <button
                onClick={() => setSandMode('stone')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
                  sandMode === 'stone'
                    ? 'btn-sunrise text-white border-transparent'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700'
                }`}
              >
                🪨 Place Stone
              </button>
              <button
                onClick={initSandCanvas}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Smooth Sand</span>
              </button>
            </div>
          </div>

          <div className="relative flex justify-center">
            <div className="w-full max-w-[640px] p-2 rounded-2xl bg-amber-900/20 border-4 border-[#8c6d48] shadow-2xl overflow-hidden">
              <div className="relative">
                <canvas
                  ref={sandCanvasRef}
                  width={CANVAS_W}
                  height={CANVAS_H}
                  onPointerDown={handleSandPointerDown}
                  onPointerMove={handleSandPointerMove}
                  onPointerUp={handleSandPointerUp}
                  onPointerCancel={handleSandPointerUp}
                  className="block w-full h-auto rounded-xl touch-none cursor-crosshair bg-[#f4e9d8]"
                />

                {/* River Stones Rendered on Top of Sand */}
                {stones.map((st, i) => (
                  <div
                    key={i}
                    style={overlayStyle(st.x, st.y, st.r * 2)}
                    className="absolute rounded-full shadow-[0_8px_16px_rgba(0,0,0,0.4)] pointer-events-none bg-gradient-to-br from-stone-600 via-stone-800 to-stone-900 border border-stone-500/40"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* ACTIVITY 3: TIBETAN SINGING BOWLS */}
      {/* -------------------------------------------------------- */}
      {activeTab === 'bowls' && (
        <div className="p-6 sm:p-8 rounded-3xl glass-card border border-stone-200/80 dark:border-stone-800/80 space-y-6">
          <div>
            <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <span>🔔 Harmonic Singing Bowls</span>
              <span className="text-xs font-sans px-2.5 py-0.5 rounded-full bg-violet-100 dark:bg-violet-950/60 text-violet-800 dark:text-violet-200 border border-violet-200 dark:border-violet-800">
                Acoustic Frequency
              </span>
            </h2>
            <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
              Tap any bronze singing bowl to strike the mallet and release long-lasting multi-harmonic acoustic vibrations.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {BOWL_PRESETS.map(bowl => {
              const isSinging = activeBowlId === bowl.id;
              return (
                <button
                  key={bowl.id}
                  onClick={() => handleStrikeBowl(bowl)}
                  className={`p-5 rounded-2xl border text-center transition-all duration-300 flex flex-col items-center justify-between gap-4 cursor-pointer relative overflow-hidden bg-gradient-to-br ${
                    bowl.color
                  } ${
                    isSinging
                      ? 'ring-4 ring-orange-400 dark:ring-amber-400 scale-105 shadow-xl'
                      : 'border-stone-200 dark:border-stone-700 hover:scale-102 hover:shadow-md'
                  }`}
                >
                  {isSinging && (
                    <div className="absolute inset-0 bg-white/20 dark:bg-amber-400/10 animate-pulse pointer-events-none" />
                  )}

                  {/* Bowl Graphic */}
                  <div
                    className={`w-20 h-20 rounded-full flex items-center justify-center relative transition-transform duration-700 bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 shadow-[inset_0_-8px_16px_rgba(0,0,0,0.35),0_8px_20px_rgba(0,0,0,0.15)] ${
                      isSinging ? 'scale-110' : ''
                    }`}
                  >
                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-amber-700 to-amber-900 shadow-inner flex items-center justify-center text-amber-200 text-xs font-bold font-mono">
                      {Math.round(bowl.freq)} Hz
                    </div>
                  </div>

                  <div>
                    <h3 className="font-bold text-xs text-stone-900 dark:text-stone-100">{bowl.name}</h3>
                    <p className="text-[10px] text-stone-600 dark:text-stone-400 mt-0.5">{bowl.note}</p>
                  </div>

                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white/80 dark:bg-stone-900/80 text-stone-800 dark:text-stone-200 border border-stone-200 dark:border-stone-700">
                    {isSinging ? 'Resonating…' : 'Strike Bowl'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* ACTIVITY 4: TRANQUIL LOTUS RIPPLE POND */}
      {/* -------------------------------------------------------- */}
      {activeTab === 'pond' && (
        <div className="p-6 sm:p-8 rounded-3xl glass-card border border-stone-200/80 dark:border-stone-800/80 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <span>🪷 Floating Lotus Ripple Pond</span>
                <span className="text-xs font-sans px-2.5 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800">
                  Fluid Tranquility
                </span>
              </h2>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                Tap anywhere on the deep water surface to generate expanding ripples and float pink lotus blossoms.
              </p>
            </div>

            <button
              onClick={() => setLotuses([])}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Lotuses</span>
            </button>
          </div>

          <div className="relative flex justify-center">
            <div className="w-full max-w-[640px] p-2 rounded-2xl bg-teal-950/30 border-4 border-teal-800/40 shadow-2xl overflow-hidden">
              <div className="relative">
                <canvas
                  ref={pondCanvasRef}
                  width={CANVAS_W}
                  height={CANVAS_H}
                  onClick={handlePondClick}
                  className="block w-full h-auto rounded-xl touch-manipulation cursor-pointer"
                />

                {/* Floating Lotus Blossoms */}
                {lotuses.map(l => (
                  <div
                    key={l.id}
                    style={overlayStyle(l.x, l.y, l.size)}
                    className="absolute pointer-events-none animate-pulse"
                  >
                    <Flower2
                      style={{ color: l.color, transform: `rotate(${l.rotation}deg)` }}
                      className="w-full h-full drop-shadow-[0_4px_8px_rgba(0,0,0,0.6)]"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* ACTIVITY 5: VIRTUAL WORRY STONE */}
      {/* -------------------------------------------------------- */}
      {activeTab === 'stone' && (
        <div className="p-6 sm:p-8 rounded-3xl glass-card border border-stone-200/80 dark:border-stone-800/80 space-y-6">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-100 flex items-center justify-center gap-2">
              <span>🪨 Virtual Worry Stone</span>
              <span className="text-xs font-sans px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800">
                Somatic Holding
              </span>
            </h2>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Press and hold or stroke the smooth river stone with your mouse or thumb. Match your breath to the glowing pulse.
            </p>
          </div>

          <div className="flex flex-col items-center justify-center py-6 space-y-6">
            {/* Somatic Guidance Prompt */}
            <div className="h-16 flex flex-col items-center justify-center text-center">
              {holdingStone ? (
                <>
                  <div className="text-base font-bold text-orange-600 dark:text-amber-300 sr-fade-in">
                    {getSomaticGuidance(stoneSeconds).phase}
                  </div>
                  <div className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                    {getSomaticGuidance(stoneSeconds).cue}
                  </div>
                </>
              ) : (
                <div className="text-xs text-stone-500 italic">
                  Press and hold the stone below to begin somatic decompression…
                </div>
              )}
            </div>

            {/* The Tactile Oval Worry Stone */}
            <div className="relative">
              {holdingStone && (
                <div className="absolute inset-0 rounded-[45%] bg-gradient-to-r from-amber-400 via-rose-400 to-violet-400 blur-xl opacity-60 animate-ping pointer-events-none" />
              )}
              <button
                type="button"
                onPointerDown={() => {
                  setStoneSeconds(0); // every hold starts a fresh breath cycle
                  setHoldingStone(true);
                  fxAudio.playBowl(256, 2.5);
                }}
                onPointerUp={() => setHoldingStone(false)}
                onPointerLeave={() => setHoldingStone(false)}
                onPointerCancel={() => setHoldingStone(false)}
                onContextMenu={e => e.preventDefault()}
                style={{ WebkitTouchCallout: 'none' }}
                className={`relative touch-none w-48 h-64 sm:w-56 sm:h-72 rounded-[48%] transition-all duration-500 flex flex-col items-center justify-center select-none cursor-pointer shadow-[0_20px_40px_rgba(0,0,0,0.3)] ${
                  holdingStone
                    ? 'scale-105 bg-gradient-to-br from-stone-600 via-amber-800 to-stone-900 border-4 border-amber-300'
                    : 'bg-gradient-to-br from-stone-700 via-stone-800 to-stone-950 border-4 border-stone-600/50 hover:scale-102'
                }`}
              >
                {/* Thumb indentation contour */}
                <div className="w-24 h-32 rounded-[50%] bg-black/20 shadow-inner border border-white/10 flex flex-col items-center justify-center">
                  <Heart className={`w-6 h-6 transition-colors ${holdingStone ? 'text-rose-400 fill-current' : 'text-stone-400'}`} />
                  <span className="text-[10px] text-stone-300 uppercase tracking-widest mt-2 font-mono">
                    {holdingStone ? `${stoneSeconds}s` : 'HOLD'}
                  </span>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- */}
      {/* ACTIVITY 6: 5-4-3-2-1 SENSORY GROUNDING */}
      {/* -------------------------------------------------------- */}
      {activeTab === 'grounding' && (
        <div className="p-6 sm:p-8 rounded-3xl glass-card border border-stone-200/80 dark:border-stone-800/80 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <span>🧘 5-4-3-2-1 Sensory Grounding</span>
                <span className="text-xs font-sans px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800">
                  Acute Anxiety Reset
                </span>
              </h2>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
                A widely used grounding technique that brings the mind back to the present through the senses.
              </p>
            </div>

            <button
              onClick={() => setGroundingChecks({})}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Checks</span>
            </button>
          </div>

          <div className="space-y-3 max-w-2xl mx-auto">
            {GROUNDING_STEPS.map(step => {
              const isDone = !!groundingChecks[step.id];
              return (
                <button
                  key={step.id}
                  onClick={() => handleToggleGrounding(step.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer flex items-start gap-4 ${
                    isDone
                      ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100 shadow-xs'
                      : 'bg-white/80 dark:bg-stone-900/80 border-stone-200 dark:border-stone-800 hover:border-orange-300'
                  }`}
                >
                  <span className="text-2xl mt-0.5 shrink-0">{step.icon}</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-stone-900 dark:text-stone-100">
                        {step.label}
                      </span>
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <CircleDot className="w-4 h-4 text-stone-300 dark:text-stone-600 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-stone-600 dark:text-stone-400 mt-1 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
