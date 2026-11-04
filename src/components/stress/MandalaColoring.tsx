import React, { useEffect, useMemo, useState } from 'react';
import { Eraser, Undo2, RotateCcw, Download, Wand2, Paintbrush } from 'lucide-react';
import { fxAudio } from '../../services/fxAudio';

// ---------------------------------------------------------------------------
// Mandala geometry: every design is a stack of rings; each ring is cut into
// tappable regions (petals, wedges or dots) that can be filled with a colour.
// ---------------------------------------------------------------------------

type RingShape = 'petal' | 'round' | 'wedge' | 'dot';

interface Ring {
  shape: RingShape;
  count: number;
  inner: number;
  outer: number;
  /** Rotate by half a step so rings interleave */
  offset?: boolean;
}

interface Design {
  id: string;
  name: string;
  /** Drawn outermost first so inner rings sit on top */
  rings: Ring[];
  center: number;
}

const DESIGNS: Design[] = [
  {
    id: 'lotus',
    name: 'Lotus',
    center: 22,
    rings: [
      { shape: 'wedge', count: 16, inner: 168, outer: 192 },
      { shape: 'petal', count: 16, inner: 92, outer: 168, offset: true },
      { shape: 'round', count: 12, inner: 58, outer: 122 },
      { shape: 'petal', count: 8, inner: 34, outer: 82, offset: true },
      { shape: 'dot', count: 8, inner: 22, outer: 36 },
    ],
  },
  {
    id: 'sun',
    name: 'Sun',
    center: 26,
    rings: [
      { shape: 'dot', count: 24, inner: 178, outer: 196 },
      { shape: 'petal', count: 24, inner: 120, outer: 176 },
      { shape: 'wedge', count: 12, inner: 92, outer: 120, offset: true },
      { shape: 'round', count: 12, inner: 50, outer: 96 },
      { shape: 'petal', count: 6, inner: 26, outer: 58, offset: true },
    ],
  },
  {
    id: 'star',
    name: 'Star flower',
    center: 18,
    rings: [
      { shape: 'round', count: 10, inner: 130, outer: 196 },
      { shape: 'petal', count: 10, inner: 110, outer: 186, offset: true },
      { shape: 'wedge', count: 20, inner: 84, outer: 110 },
      { shape: 'petal', count: 10, inner: 40, outer: 96 },
      { shape: 'round', count: 5, inner: 18, outer: 52, offset: true },
    ],
  },
  {
    id: 'simple',
    name: 'Easy bloom',
    center: 34,
    rings: [
      { shape: 'wedge', count: 8, inner: 150, outer: 192 },
      { shape: 'round', count: 8, inner: 70, outer: 160, offset: true },
      { shape: 'petal', count: 8, inner: 34, outer: 110 },
    ],
  },
];

const PALETTE = [
  '#fde68a', '#fdba74', '#fca5a5', '#f9a8d4', '#d8b4fe', '#a5b4fc',
  '#93c5fd', '#67e8f9', '#5eead4', '#86efac', '#bef264', '#fef3c7',
  '#f59e0b', '#ea580c', '#e11d48', '#c026d3', '#7c3aed', '#2563eb',
  '#0891b2', '#059669', '#65a30d', '#a16207', '#78716c', '#1c1917',
];

/** Harmonious sets for "Surprise me" */
const HARMONIES = [
  ['#fde68a', '#fdba74', '#fca5a5', '#f9a8d4', '#fef3c7'],
  ['#93c5fd', '#a5b4fc', '#d8b4fe', '#67e8f9', '#e0f2fe'],
  ['#86efac', '#5eead4', '#bef264', '#fde68a', '#ecfccb'],
  ['#f59e0b', '#ea580c', '#e11d48', '#fde68a', '#7c2d12'],
  ['#7c3aed', '#c026d3', '#f9a8d4', '#a5b4fc', '#312e81'],
];

const BLANK = '#fffdf8';
const LINE = '#57534e';

const rad = (deg: number) => (deg * Math.PI) / 180;
const pt = (r: number, deg: number) => {
  const a = rad(deg - 90);
  return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
};

function regionPath(ring: Ring, i: number): { d?: string; circle?: { cx: number; cy: number; r: number } } {
  const step = 360 / ring.count;
  const theta = i * step + (ring.offset ? step / 2 : 0);
  const { inner: r1, outer: r2 } = ring;
  const half = step / 2;

  switch (ring.shape) {
    case 'wedge': {
      const a0 = theta - half;
      const a1 = theta + half;
      return {
        d: `M ${pt(r1, a0)} L ${pt(r2, a0)} A ${r2} ${r2} 0 0 1 ${pt(r2, a1)} L ${pt(r1, a1)} A ${r1} ${r1} 0 0 0 ${pt(r1, a0)} Z`,
      };
    }
    case 'petal': {
      const mid = r1 + (r2 - r1) * 0.55;
      const w = half * 0.95;
      return { d: `M ${pt(r1, theta)} Q ${pt(mid, theta - w * 1.5)} ${pt(r2, theta)} Q ${pt(mid, theta + w * 1.5)} ${pt(r1, theta)} Z` };
    }
    case 'round': {
      const w = half * 0.95;
      const mid = r1 + (r2 - r1) * 0.45;
      return {
        d: `M ${pt(r1, theta)} C ${pt(mid, theta - w * 1.3)} ${pt(r2, theta - w * 0.9)} ${pt(r2, theta)} C ${pt(r2, theta + w * 0.9)} ${pt(mid, theta + w * 1.3)} ${pt(r1, theta)} Z`,
      };
    }
    case 'dot': {
      const rr = (r1 + r2) / 2;
      const a = rad(theta - 90);
      return { circle: { cx: rr * Math.cos(a), cy: rr * Math.sin(a), r: Math.min((r2 - r1) / 2, rr * Math.sin(rad(half)) * 0.9) } };
    }
  }
}

interface Region {
  id: string;
  d?: string;
  circle?: { cx: number; cy: number; r: number };
}

function buildRegions(design: Design): Region[] {
  // The disc behind everything, so the gaps between petals can be coloured too
  const regions: Region[] = [{ id: 'bg', circle: { cx: 0, cy: 0, r: 198 } }];
  design.rings.forEach((ring, ri) => {
    for (let i = 0; i < ring.count; i++) regions.push({ id: `r${ri}-${i}`, ...regionPath(ring, i) });
  });
  regions.push({ id: 'center', circle: { cx: 0, cy: 0, r: design.center } });
  return regions;
}

type Fills = Record<string, string>;

const storageKey = (designId: string) => `prana_coloring_v1:${designId}`;

function loadFills(designId: string): Fills {
  try {
    return JSON.parse(localStorage.getItem(storageKey(designId)) || '{}');
  } catch {
    return {};
  }
}

function saveFills(designId: string, fills: Fills) {
  try {
    localStorage.setItem(storageKey(designId), JSON.stringify(fills));
  } catch {
    /* storage unavailable */
  }
}

export const MandalaColoring: React.FC = () => {
  const [designId, setDesignId] = useState(DESIGNS[0].id);
  const design = DESIGNS.find(d => d.id === designId) ?? DESIGNS[0];
  const regions = useMemo(() => buildRegions(design), [design]);

  const [fills, setFills] = useState<Fills>(() => loadFills(DESIGNS[0].id));
  const [history, setHistory] = useState<Fills[]>([]);
  const [color, setColor] = useState(PALETTE[0]);
  const [eraser, setEraser] = useState(false);

  useEffect(() => {
    setFills(loadFills(designId));
    setHistory([]);
  }, [designId]);

  const commit = (next: Fills) => {
    setHistory(h => [...h.slice(-49), fills]);
    setFills(next);
    saveFills(designId, next);
  };

  const paint = (id: string) => {
    const current = fills[id];
    if (eraser) {
      if (!current) return;
      const next = { ...fills };
      delete next[id];
      commit(next);
      return;
    }
    if (current === color) return;
    fxAudio.playWaterDrop();
    commit({ ...fills, [id]: color });
  };

  const undo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory(history.slice(0, -1));
    setFills(prev);
    saveFills(designId, prev);
  };

  const clearAll = () => {
    if (Object.keys(fills).length === 0) return;
    commit({});
  };

  const surprise = () => {
    const set = HARMONIES[Math.floor(Math.random() * HARMONIES.length)];
    const next: Fills = {};
    // Same colour around each ring keeps the result symmetrical
    design.rings.forEach((ring, ri) => {
      const c = set[(ri + Math.floor(Math.random() * set.length)) % set.length];
      const alt = set[(ri + 2) % set.length];
      const alternate = ring.count % 2 === 0 && Math.random() < 0.4;
      for (let i = 0; i < ring.count; i++) next[`r${ri}-${i}`] = alternate && i % 2 ? alt : c;
    });
    next.bg = set[set.length - 1];
    next.center = set[0];
    fxAudio.playBowl(432, 2.5);
    commit(next);
  };

  const download = () => {
    const size = 1200;
    const svg = document.getElementById('mandala-svg');
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('width', String(size));
    clone.setAttribute('height', String(size));
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }));
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, 0, 0, size, size);
        const a = document.createElement('a');
        a.download = `prana-mandala-${design.id}.png`;
        a.href = canvas.toDataURL('image/png');
        a.click();
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const filledCount = regions.filter(r => fills[r.id]).length;

  return (
    <div className="p-6 sm:p-8 rounded-3xl glass-card border border-stone-200/80 dark:border-stone-800/80 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-serif font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
            <span>🎨 Mandala Colouring</span>
            <span className="text-xs font-sans px-2.5 py-0.5 rounded-full bg-fuchsia-100 dark:bg-fuchsia-950/60 text-fuchsia-800 dark:text-fuchsia-200 border border-fuchsia-200 dark:border-fuchsia-800">
              Mindful Art
            </span>
          </h2>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-1">
            Pick a colour, then tap any shape to fill it. There is no right way — let your hand slow down. Your colouring is saved on this device.
          </p>
        </div>
        <div className="text-xs font-semibold text-stone-600 dark:text-stone-400 shrink-0">
          Coloured: <strong className="text-orange-600 dark:text-amber-400">{filledCount} / {regions.length}</strong>
        </div>
      </div>

      {/* Design picker */}
      <div className="flex flex-wrap items-center gap-2">
        {DESIGNS.map(d => (
          <button
            key={d.id}
            onClick={() => setDesignId(d.id)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all cursor-pointer ${
              d.id === designId
                ? 'btn-sunrise text-white border-transparent'
                : 'bg-white/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700 hover:border-orange-300'
            }`}
          >
            {d.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_260px] gap-6 items-start">
        {/* Drawing */}
        <div className="w-full max-w-[560px] mx-auto rounded-2xl bg-[#fffdf8] border border-stone-200 dark:border-stone-700 shadow-inner p-2">
          <svg
            id="mandala-svg"
            viewBox="-200 -200 400 400"
            className="w-full h-auto block select-none"
            role="img"
            aria-label={`${design.name} mandala for colouring`}
          >
            <rect x="-200" y="-200" width="400" height="400" fill={BLANK} />
            {regions.map(r => {
              const common = {
                fill: fills[r.id] || BLANK,
                stroke: LINE,
                strokeWidth: 1.1,
                strokeLinejoin: 'round' as const,
                onClick: () => paint(r.id),
                style: { cursor: 'pointer' },
              };
              return r.circle ? (
                <circle key={r.id} cx={r.circle.cx} cy={r.circle.cy} r={r.circle.r} {...common} />
              ) : (
                <path key={r.id} d={r.d} {...common} />
              );
            })}
          </svg>
        </div>

        {/* Tools */}
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">Colours</span>
              <span
                className="w-6 h-6 rounded-full border-2 border-white shadow ring-1 ring-stone-300"
                style={{ background: eraser ? 'repeating-linear-gradient(45deg,#e7e5e4 0 4px,#fff 4px 8px)' : color }}
                title={eraser ? 'Eraser' : color}
              />
            </div>
            <div className="grid grid-cols-8 lg:grid-cols-6 gap-1.5">
              {PALETTE.map(c => (
                <button
                  key={c}
                  onClick={() => {
                    setColor(c);
                    setEraser(false);
                  }}
                  aria-label={`Colour ${c}`}
                  aria-pressed={!eraser && color === c}
                  className={`aspect-square rounded-full border-2 cursor-pointer transition-transform ${
                    !eraser && color === c ? 'border-stone-900 dark:border-white scale-110' : 'border-white/80 dark:border-stone-700 hover:scale-105'
                  }`}
                  style={{ background: c }}
                />
              ))}
            </div>
            <label className="mt-2 flex items-center gap-2 text-xs text-stone-600 dark:text-stone-400 cursor-pointer">
              <input
                type="color"
                value={color}
                onChange={e => {
                  setColor(e.target.value);
                  setEraser(false);
                }}
                className="w-8 h-8 rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent cursor-pointer"
              />
              Any colour you like
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setEraser(false)}
              className={`flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border cursor-pointer ${
                !eraser ? 'btn-sunrise text-white border-transparent' : 'bg-white/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" /> Fill
            </button>
            <button
              onClick={() => setEraser(true)}
              className={`flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border cursor-pointer ${
                eraser ? 'btn-sunrise text-white border-transparent' : 'bg-white/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" /> Eraser
            </button>
            <button
              onClick={undo}
              disabled={history.length === 0}
              className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-700 disabled:opacity-40 cursor-pointer disabled:cursor-default"
            >
              <Undo2 className="w-3.5 h-3.5" /> Undo
            </button>
            <button
              onClick={clearAll}
              className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-700 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Start over
            </button>
            <button
              onClick={surprise}
              className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-violet-100 dark:bg-violet-950/50 text-violet-800 dark:text-violet-200 hover:bg-violet-200 dark:hover:bg-violet-900/50 cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" /> Surprise me
            </button>
            <button
              onClick={download}
              className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-200 dark:hover:bg-emerald-900/50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Save image
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
