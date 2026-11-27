import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  Eraser,
  Undo2,
  Redo2,
  RotateCcw,
  Download,
  Wand2,
  Paintbrush,
  Sparkles,
  Shuffle,
  Layers,
  Palette,
  Check,
  Plus,
} from 'lucide-react';
import { fxAudio } from '../../services/fxAudio';

// ---------------------------------------------------------------------------
// Mandala Sacred Geometry Engine
// ---------------------------------------------------------------------------

type RingShape = 'petal' | 'round' | 'wedge' | 'dot' | 'diamond' | 'leaf' | 'scallop' | 'star-point';

interface Ring {
  shape: RingShape;
  count: number;
  inner: number;
  outer: number;
  /** Rotate by half a step so rings interleave */
  offset?: boolean;
}

export interface Design {
  id: string;
  name: string;
  category?: string;
  isProcedural?: boolean;
  center: number;
  rings: Ring[];
}

// Curated Sacred Mandala Presets
const PRESET_DESIGNS: Design[] = [
  {
    id: 'lotus',
    name: 'Sacred Lotus',
    category: 'Floral',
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
    name: 'Surya Radiance',
    category: 'Solar',
    center: 26,
    rings: [
      { shape: 'star-point', count: 24, inner: 160, outer: 196 },
      { shape: 'dot', count: 24, inner: 140, outer: 160 },
      { shape: 'petal', count: 24, inner: 92, outer: 140, offset: true },
      { shape: 'wedge', count: 12, inner: 60, outer: 92 },
      { shape: 'diamond', count: 12, inner: 36, outer: 60, offset: true },
      { shape: 'petal', count: 6, inner: 26, outer: 42 },
    ],
  },
  {
    id: 'cosmic-star',
    name: 'Cosmic Star',
    category: 'Astral',
    center: 20,
    rings: [
      { shape: 'star-point', count: 16, inner: 148, outer: 196 },
      { shape: 'diamond', count: 16, inner: 110, outer: 150, offset: true },
      { shape: 'petal', count: 16, inner: 74, outer: 112 },
      { shape: 'wedge', count: 16, inner: 46, outer: 76, offset: true },
      { shape: 'dot', count: 8, inner: 20, outer: 46 },
    ],
  },
  {
    id: 'flower-of-life',
    name: 'Flower of Life',
    category: 'Sacred',
    center: 24,
    rings: [
      { shape: 'scallop', count: 12, inner: 154, outer: 194 },
      { shape: 'petal', count: 12, inner: 112, outer: 168, offset: true },
      { shape: 'petal', count: 12, inner: 76, outer: 124 },
      { shape: 'diamond', count: 12, inner: 44, outer: 80, offset: true },
      { shape: 'round', count: 6, inner: 24, outer: 48 },
    ],
  },
  {
    id: 'chakra-wheel',
    name: 'Chakra Wheel',
    category: 'Chakra',
    center: 28,
    rings: [
      { shape: 'wedge', count: 16, inner: 160, outer: 194 },
      { shape: 'dot', count: 16, inner: 140, outer: 160 },
      { shape: 'leaf', count: 16, inner: 94, outer: 142, offset: true },
      { shape: 'diamond', count: 12, inner: 58, outer: 96 },
      { shape: 'round', count: 12, inner: 28, outer: 60, offset: true },
    ],
  },
  {
    id: 'peacock-eye',
    name: 'Peacock Feathers',
    category: 'Nature',
    center: 22,
    rings: [
      { shape: 'scallop', count: 18, inner: 148, outer: 194 },
      { shape: 'dot', count: 18, inner: 130, outer: 152 },
      { shape: 'petal', count: 18, inner: 86, outer: 132, offset: true },
      { shape: 'diamond', count: 9, inner: 52, outer: 88 },
      { shape: 'round', count: 9, inner: 22, outer: 54, offset: true },
    ],
  },
  {
    id: 'zen-dahlia',
    name: 'Zen Dahlia',
    category: 'Floral',
    center: 22,
    rings: [
      { shape: 'petal', count: 24, inner: 144, outer: 194 },
      { shape: 'petal', count: 24, inner: 104, outer: 152, offset: true },
      { shape: 'petal', count: 16, inner: 68, outer: 112 },
      { shape: 'leaf', count: 16, inner: 38, outer: 74, offset: true },
      { shape: 'dot', count: 8, inner: 22, outer: 40 },
    ],
  },
  {
    id: 'diamond-web',
    name: 'Sacred Diamond',
    category: 'Geometric',
    center: 24,
    rings: [
      { shape: 'diamond', count: 16, inner: 148, outer: 195 },
      { shape: 'diamond', count: 16, inner: 106, outer: 152, offset: true },
      { shape: 'wedge', count: 16, inner: 70, outer: 110 },
      { shape: 'diamond', count: 8, inner: 36, outer: 74, offset: true },
      { shape: 'dot', count: 8, inner: 24, outer: 38 },
    ],
  },
  {
    id: 'celestial-moon',
    name: 'Celestial Astral',
    category: 'Astral',
    center: 24,
    rings: [
      { shape: 'star-point', count: 12, inner: 150, outer: 196 },
      { shape: 'dot', count: 24, inner: 132, outer: 152 },
      { shape: 'petal', count: 12, inner: 86, outer: 134, offset: true },
      { shape: 'scallop', count: 12, inner: 50, outer: 90 },
      { shape: 'diamond', count: 6, inner: 24, outer: 54, offset: true },
    ],
  },
  {
    id: 'bodhi-tree',
    name: 'Bodhi Sanctuary',
    category: 'Nature',
    center: 20,
    rings: [
      { shape: 'leaf', count: 16, inner: 144, outer: 194 },
      { shape: 'scallop', count: 16, inner: 104, outer: 150, offset: true },
      { shape: 'petal', count: 12, inner: 66, outer: 108 },
      { shape: 'leaf', count: 12, inner: 34, outer: 70, offset: true },
      { shape: 'dot', count: 6, inner: 20, outer: 36 },
    ],
  },
  {
    id: 'simple',
    name: 'Easy Bloom',
    category: 'Relaxed',
    center: 34,
    rings: [
      { shape: 'wedge', count: 8, inner: 150, outer: 192 },
      { shape: 'round', count: 8, inner: 70, outer: 160, offset: true },
      { shape: 'petal', count: 8, inner: 34, outer: 110 },
    ],
  },
];

// Poetic name parts for generative designs
const SACRED_PREFIXES = [
  'Surya', 'Anahata', 'Sahasrara', 'Chandra', 'Prana', 'Mandala', 'Padma',
  'Siddhi', 'Bodhi', 'Cosmic', 'Golden', 'Eternal', 'Serene', 'Harmonic',
  'Zen', 'Nirvana', 'Moksha', 'Aura', 'Vedic', 'Amrita',
];
const SACRED_SUFFIXES = [
  'Bloom', 'Radiance', 'Sanctuary', 'Star', 'Vortex', 'Lotus', 'Wheel',
  'Chakra', 'Crystal', 'Glow', 'Portal', 'Matrix', 'Blossom', 'Crown',
  'Harmony', 'Aegis', 'Light', 'Rhythm',
];

/** Procedurally generate an aesthetically balanced, mathematically coherent sacred mandala */
export function generateProceduralMandala(seedId?: string): Design {
  const id = seedId || `gen-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;
  const pIndex = Math.floor(Math.random() * SACRED_PREFIXES.length);
  const sIndex = Math.floor(Math.random() * SACRED_SUFFIXES.length);
  const numCode = Math.floor(Math.random() * 900 + 100);
  const name = `${SACRED_PREFIXES[pIndex]} ${SACRED_SUFFIXES[sIndex]} #${numCode}`;

  // Symmetries that divide 360 cleanly
  const symmetryOptions = [8, 12, 16, 24];
  const primarySymmetry = symmetryOptions[Math.floor(Math.random() * symmetryOptions.length)];

  // Rings count: 4 to 6 concentric layers
  const ringCount = Math.floor(Math.random() * 3) + 4; // 4, 5, or 6
  const centerRadius = Math.floor(Math.random() * 14) + 18; // 18 to 32

  const maxOuter = 196;
  const totalSpan = maxOuter - centerRadius;
  const bandStep = totalSpan / ringCount;

  const outerShapeChoices: RingShape[] = ['star-point', 'wedge', 'scallop', 'petal'];
  const midShapeChoices: RingShape[] = ['petal', 'diamond', 'leaf', 'round'];
  const innerShapeChoices: RingShape[] = ['petal', 'diamond', 'round', 'dot'];

  const rings: Ring[] = [];

  for (let r = 0; r < ringCount; r++) {
    // Drawn outermost first: r = 0 is outer layer, r = ringCount - 1 is innermost layer
    const outerR = Math.round(maxOuter - r * bandStep);
    // Slight overlap for graceful sacred geometry transitions
    const innerR = Math.round(Math.max(centerRadius, maxOuter - (r + 1) * bandStep - (r < ringCount - 1 ? 12 : 0)));

    let shape: RingShape;
    let count: number;

    if (r === 0) {
      shape = outerShapeChoices[Math.floor(Math.random() * outerShapeChoices.length)];
      count = primarySymmetry;
    } else if (r === 1 && Math.random() < 0.4) {
      // Optional pearl/dot accent ring
      shape = 'dot';
      count = primarySymmetry;
    } else if (r === ringCount - 1) {
      shape = innerShapeChoices[Math.floor(Math.random() * innerShapeChoices.length)];
      count = Math.max(6, primarySymmetry / 2);
    } else {
      shape = midShapeChoices[Math.floor(Math.random() * midShapeChoices.length)];
      // Alternate symmetry or maintain
      count = Math.random() < 0.5 ? primarySymmetry : Math.max(6, primarySymmetry / 2);
    }

    rings.push({
      shape,
      count,
      inner: innerR,
      outer: outerR,
      offset: r % 2 === 1,
    });
  }

  return {
    id,
    name,
    category: 'Procedural',
    isProcedural: true,
    center: centerRadius,
    rings,
  };
}

// ---------------------------------------------------------------------------
// Thematic Palettes
// ---------------------------------------------------------------------------

interface PaletteTheme {
  id: string;
  name: string;
  colors: string[];
}

const THEME_PALETTES: PaletteTheme[] = [
  {
    id: 'sunrise',
    name: 'Surya Sunrise',
    colors: ['#fef3c7', '#fde68a', '#fcd34d', '#fbbf24', '#f59e0b', '#d97706', '#ea580c', '#c2410c'],
  },
  {
    id: 'forest',
    name: 'Anahata Forest',
    colors: ['#ecfdf5', '#d1fae5', '#a7f3d0', '#6ee7b7', '#34d399', '#10b981', '#059669', '#047857'],
  },
  {
    id: 'ocean',
    name: 'Oceanic Calm',
    colors: ['#f0fdf4', '#e0f2fe', '#bae6fd', '#7dd3fc', '#38bdf8', '#0284c7', '#0369a1', '#1e3a8a'],
  },
  {
    id: 'amethyst',
    name: 'Crown Amethyst',
    colors: ['#faf5ff', '#f3e8ff', '#e9d5ff', '#d8b4fe', '#c084fc', '#a855f7', '#7e22ce', '#581c87'],
  },
  {
    id: 'lotus',
    name: 'Rose Lotus',
    colors: ['#fff1f2', '#ffe4e6', '#fecdd3', '#fda4af', '#fb7185', '#f43f5e', '#e11d48', '#9f1239'],
  },
  {
    id: 'chakra',
    name: '7 Chakra Aura',
    colors: ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'],
  },
];

const FULL_COLOR_GRID = [
  '#fef3c7', '#fde68a', '#fdba74', '#fca5a5', '#f9a8d4', '#f472b6',
  '#d8b4fe', '#c084fc', '#a5b4fc', '#93c5fd', '#67e8f9', '#5eead4',
  '#86efac', '#bef264', '#fcd34d', '#fb923c', '#f87171', '#fb7185',
  '#f59e0b', '#ea580c', '#e11d48', '#c026d3', '#7c3aed', '#2563eb',
  '#0891b2', '#059669', '#65a30d', '#a16207', '#78716c', '#1c1917',
];

const BLANK = '#fffdf8';
const LINE = '#57534e';

const rad = (deg: number) => (deg * Math.PI) / 180;
const pt = (r: number, deg: number) => {
  const a = rad(deg - 90);
  return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
};

/** Computes the geometric path for an individual mandala petal/cell */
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
      return {
        d: `M ${pt(r1, theta)} Q ${pt(mid, theta - w * 1.5)} ${pt(r2, theta)} Q ${pt(mid, theta + w * 1.5)} ${pt(r1, theta)} Z`,
      };
    }
    case 'round': {
      const w = half * 0.95;
      const mid = r1 + (r2 - r1) * 0.45;
      return {
        d: `M ${pt(r1, theta)} C ${pt(mid, theta - w * 1.3)} ${pt(r2, theta - w * 0.9)} ${pt(r2, theta)} C ${pt(r2, theta + w * 0.9)} ${pt(mid, theta + w * 1.3)} ${pt(r1, theta)} Z`,
      };
    }
    case 'diamond': {
      const midR = (r1 + r2) / 2;
      const w = half * 0.85;
      return {
        d: `M ${pt(r1, theta)} L ${pt(midR, theta - w)} L ${pt(r2, theta)} L ${pt(midR, theta + w)} Z`,
      };
    }
    case 'leaf': {
      const mid = r1 + (r2 - r1) * 0.5;
      const w = half * 1.1;
      return {
        d: `M ${pt(r1, theta)} Q ${pt(mid, theta - w * 1.3)} ${pt(r2, theta)} Q ${pt(mid, theta + w * 1.3)} ${pt(r1, theta)} Z`,
      };
    }
    case 'scallop': {
      const a0 = theta - half;
      const a1 = theta + half;
      return {
        d: `M ${pt(r1, a0)} Q ${pt(r2 * 1.05, theta)} ${pt(r1, a1)} A ${r1} ${r1} 0 0 0 ${pt(r1, a0)} Z`,
      };
    }
    case 'star-point': {
      const a0 = theta - half;
      const a1 = theta + half;
      return {
        d: `M ${pt(r1, a0)} L ${pt(r2, theta)} L ${pt(r1, a1)} A ${r1} ${r1} 0 0 0 ${pt(r1, a0)} Z`,
      };
    }
    case 'dot': {
      const rr = (r1 + r2) / 2;
      const a = rad(theta - 90);
      const maxR = Math.min((r2 - r1) / 2, rr * Math.sin(rad(half)) * 0.9);
      return {
        circle: {
          cx: rr * Math.cos(a),
          cy: rr * Math.sin(a),
          r: Math.max(2.5, maxR),
        },
      };
    }
  }
}

interface Region {
  id: string;
  ringIndex?: number;
  petalIndex?: number;
  d?: string;
  circle?: { cx: number; cy: number; r: number };
}

function buildRegions(design: Design): Region[] {
  const regions: Region[] = [{ id: 'bg', circle: { cx: 0, cy: 0, r: 198 } }];
  design.rings.forEach((ring, ri) => {
    for (let i = 0; i < ring.count; i++) {
      regions.push({
        id: `r${ri}-${i}`,
        ringIndex: ri,
        petalIndex: i,
        ...regionPath(ring, i),
      });
    }
  });
  regions.push({ id: 'center', circle: { cx: 0, cy: 0, r: design.center } });
  return regions;
}

type Fills = Record<string, string>;

const storageKey = (designId: string) => `prana_coloring_v2:${designId}`;
const customDesignsKey = 'prana_mandala_custom_designs_v1';
const surprisePrefKey = 'prana_mandala_surprise_on_refresh';

function loadCustomDesigns(): Design[] {
  try {
    const raw = localStorage.getItem(customDesignsKey);
    const list: unknown = raw ? JSON.parse(raw) : [];
    // Skip anything malformed instead of crashing when the design is drawn
    return Array.isArray(list)
      ? list.filter((d): d is Design => !!d && typeof d.id === 'string' && Array.isArray(d.rings))
      : [];
  } catch {
    return [];
  }
}

function saveCustomDesigns(designs: Design[]) {
  try {
    localStorage.setItem(customDesignsKey, JSON.stringify(designs.slice(-8))); // keep last 8
  } catch {
    /* storage unavailable */
  }
}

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
  // Stored or generated designs
  const [customDesigns, setCustomDesigns] = useState<Design[]>(() => loadCustomDesigns());
  const allDesigns = useMemo(() => [...PRESET_DESIGNS, ...customDesigns], [customDesigns]);

  // Remove colouring saved for generated designs that are no longer in the list
  useEffect(() => {
    try {
      const keep = new Set(customDesigns.map(d => storageKey(d.id)));
      const prefix = storageKey('gen-');
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && key.startsWith(prefix) && !keep.has(key)) localStorage.removeItem(key);
      }
    } catch {
      /* storage unavailable */
    }
  }, [customDesigns]);

  // Initial design selection
  const [designId, setDesignId] = useState<string>(() => {
    try {
      const surpriseOnVisit = localStorage.getItem(surprisePrefKey) === 'true';
      if (surpriseOnVisit) {
        // pick random preset or generate
        const randomPreset = PRESET_DESIGNS[Math.floor(Math.random() * PRESET_DESIGNS.length)];
        return randomPreset.id;
      }
    } catch {
      /* ignore */
    }
    return PRESET_DESIGNS[0].id;
  });

  const design = useMemo(() => {
    return allDesigns.find(d => d.id === designId) || PRESET_DESIGNS[0];
  }, [allDesigns, designId]);

  const regions = useMemo(() => buildRegions(design), [design]);

  const [fills, setFills] = useState<Fills>(() => loadFills(designId));
  const [history, setHistory] = useState<Fills[]>([]);
  const [redoStack, setRedoStack] = useState<Fills[]>([]);

  // Palette & tools
  const [selectedThemeId, setSelectedThemeId] = useState<string>('sunrise');
  const activeTheme = useMemo(() => {
    return THEME_PALETTES.find(t => t.id === selectedThemeId) || THEME_PALETTES[0];
  }, [selectedThemeId]);

  const [color, setColor] = useState<string>(THEME_PALETTES[0].colors[2]);
  const [eraser, setEraser] = useState(false);
  // Symmetry mode: when true, clicking one petal symmetrically fills all petals in that ring!
  const [symmetryMode, setSymmetryMode] = useState<boolean>(true);
  const [notice, setNotice] = useState<string | null>(null);

  // Load fills on design change. A layout effect runs before paint, so the new design is
  // never drawn with the previous design's colours (region ids repeat across designs).
  useLayoutEffect(() => {
    setFills(loadFills(designId));
    setHistory([]);
    setRedoStack([]);
  }, [designId]);

  // One timer for the toast, so a new message isn't hidden early by the previous one's timer
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback((msg: string) => {
    setNotice(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setNotice(null), 2400);
  }, []);
  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const commit = (next: Fills) => {
    setHistory(h => [...h.slice(-30), fills]);
    setRedoStack([]);
    setFills(next);
    saveFills(designId, next);
  };

  /** Handles region click */
  const paint = (r: Region) => {
    if (eraser) {
      if (!fills[r.id]) return;
      const next = { ...fills };
      if (symmetryMode && r.ringIndex !== undefined) {
        const ring = design.rings[r.ringIndex];
        for (let i = 0; i < ring.count; i++) {
          delete next[`r${r.ringIndex}-${i}`];
        }
      } else {
        delete next[r.id];
      }
      fxAudio.playPop(1.2);
      commit(next);
      return;
    }

    if (fills[r.id] === color && !symmetryMode) return;

    fxAudio.playWaterDrop();

    const next = { ...fills };
    if (symmetryMode && r.ringIndex !== undefined) {
      const ring = design.rings[r.ringIndex];
      for (let i = 0; i < ring.count; i++) {
        next[`r${r.ringIndex}-${i}`] = color;
      }
    } else {
      next[r.id] = color;
    }

    commit(next);
  };

  const undo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setRedoStack(r => [...r, fills]);
    setHistory(history.slice(0, -1));
    setFills(prev);
    saveFills(designId, prev);
    fxAudio.playPop(0.9);
  };

  const redo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setHistory(h => [...h, fills]);
    setRedoStack(redoStack.slice(0, -1));
    setFills(next);
    saveFills(designId, next);
    fxAudio.playPop(1.1);
  };

  const clearAll = () => {
    if (Object.keys(fills).length === 0) return;
    commit({});
    showToast('Canvas cleared');
  };

  /** Generate a brand-new, unique procedural mandala structure */
  const generateNewMandala = () => {
    const newDesign = generateProceduralMandala();
    const updated = [newDesign, ...customDesigns.slice(0, 7)];
    setCustomDesigns(updated);
    saveCustomDesigns(updated);
    setDesignId(newDesign.id);
    fxAudio.playBowl(432, 3);
    showToast(`✨ Generated: ${newDesign.name}`);
  };

  /** Random surprise: switches to another unique or generated mandala */
  const surpriseSwitch = () => {
    if (Math.random() < 0.6) {
      // Generate a fresh one
      generateNewMandala();
    } else {
      // Pick random preset
      const otherPresets = PRESET_DESIGNS.filter(d => d.id !== designId);
      const picked = otherPresets[Math.floor(Math.random() * otherPresets.length)];
      setDesignId(picked.id);
      fxAudio.playBowl(528, 2.5);
      showToast(`Selected: ${picked.name}`);
    }
  };

  /** Automatically color with harmonious palette */
  const autoHarmonize = () => {
    const palette = activeTheme.colors;
    const next: Fills = {};

    design.rings.forEach((ring, ri) => {
      const baseColor = palette[(ri * 2 + Math.floor(Math.random() * 2)) % palette.length];
      const altColor = palette[(ri * 2 + 3) % palette.length];
      const alternate = ring.count % 2 === 0 && Math.random() < 0.5;

      for (let i = 0; i < ring.count; i++) {
        next[`r${ri}-${i}`] = alternate && i % 2 === 1 ? altColor : baseColor;
      }
    });

    next.bg = palette[0];
    next.center = palette[palette.length - 1];
    fxAudio.playBowl(528, 3.2);
    commit(next);
    showToast('✨ Harmonious Palette Applied');
  };

  /** High-resolution PNG export */
  const download = () => {
    const size = 1400;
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
        ctx.fillStyle = '#fffdfa';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, 0, 0, size, size);
        const a = document.createElement('a');
        a.download = `prana-mandala-${design.id}.png`;
        a.href = canvas.toDataURL('image/png');
        a.click();
        showToast('Mandala saved as high-res PNG');
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const filledCount = regions.filter(r => fills[r.id]).length;
  const completionPercent = Math.round((filledCount / regions.length) * 100);

  return (
    <div className="p-5 sm:p-7 rounded-3xl glass-card border border-stone-200/80 dark:border-stone-800/80 space-y-6">
      {/* Header with Generate Button */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2.5">
              <span>🎨 Mandala Colouring Sanctuary</span>
            </h2>
            <span className="text-xs font-sans px-2.5 py-0.5 rounded-full bg-fuchsia-100 dark:bg-fuchsia-950/60 text-fuchsia-800 dark:text-fuchsia-200 border border-fuchsia-200 dark:border-fuchsia-800 font-medium">
              Mindful Flow
            </span>
          </div>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 mt-1">
            Immerse in sacred geometry. Choose from curated mandalas or generate endless new designs on click.
          </p>
        </div>

        {/* Surprise & Generate Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={generateNewMandala}
            className="flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:from-amber-600 hover:via-orange-600 hover:to-rose-600 text-white shadow-md shadow-orange-500/20 active:scale-95 transition-all cursor-pointer"
            title="Generate a brand new sacred mandala with unique geometry"
          >
            <Sparkles className="w-4 h-4 animate-spin-slow" />
            <span>✨ Generate New Mandala</span>
          </button>

          <button
            onClick={surpriseSwitch}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-violet-100 dark:bg-violet-950/50 text-violet-800 dark:text-violet-200 border border-violet-200 dark:border-violet-800 hover:bg-violet-200 dark:hover:bg-violet-900/50 cursor-pointer transition-colors"
            title="Surprise me with a random or fresh design"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Surprise Me</span>
          </button>
        </div>
      </div>

      {/* Notice Toast */}
      {notice && (
        <div className="px-4 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 text-amber-900 dark:text-amber-200 text-xs font-medium flex items-center gap-2 animate-fadeIn">
          <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Design Selector Tabs */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-stone-600 dark:text-stone-400">
          <span className="flex items-center gap-1.5 font-semibold text-stone-700 dark:text-stone-300">
            <Layers className="w-3.5 h-3.5 text-orange-500" />
            Choose Mandala Pattern ({allDesigns.length} Available)
          </span>
          <span className="text-xs">
            Coloured: <strong className="text-orange-600 dark:text-amber-400">{completionPercent}%</strong> ({filledCount}/{regions.length})
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-thin">
          {allDesigns.map(d => {
            const isSelected = d.id === designId;
            return (
              <button
                key={d.id}
                onClick={() => setDesignId(d.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 border ${
                  isSelected
                    ? 'btn-sunrise text-white border-transparent shadow-sm'
                    : 'bg-white/90 dark:bg-stone-800/90 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700 hover:border-orange-300'
                }`}
              >
                {d.isProcedural && <Sparkles className="w-3 h-3 text-amber-300" />}
                <span>{d.name}</span>
                {d.isProcedural && (
                  <span className="text-[10px] px-1 py-0.2 rounded bg-amber-200/80 dark:bg-amber-900/60 text-amber-900 dark:text-amber-100 font-mono">
                    New
                  </span>
                )}
              </button>
            );
          })}

          <button
            onClick={generateNewMandala}
            className="px-3 py-1.5 text-xs font-semibold rounded-xl whitespace-nowrap bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 border border-dashed border-stone-300 dark:border-stone-600 hover:border-orange-400 hover:text-orange-600 dark:hover:text-amber-400 flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Generate More</span>
          </button>
        </div>
      </div>

      {/* Main Workspace: SVG Mandala + Floating / Side Tools */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-6 items-start">
        {/* Canvas Display */}
        <div className="flex flex-col items-center">
          <div className="w-full max-w-[540px] rounded-3xl bg-[#fffdfa] border-2 border-stone-200 dark:border-stone-700 shadow-xl p-3 relative group">
            <svg
              id="mandala-svg"
              viewBox="-200 -200 400 400"
              className="w-full h-auto block select-none rounded-2xl touch-manipulation"
              role="img"
              aria-label={`${design.name} mandala for mindful colouring`}
            >
              <rect x="-200" y="-200" width="400" height="400" fill={BLANK} />
              {regions.map(r => {
                const isCenter = r.id === 'center';
                const isBg = r.id === 'bg';
                const fillColor = fills[r.id] || BLANK;

                const common = {
                  fill: fillColor,
                  stroke: isBg ? 'transparent' : LINE,
                  strokeWidth: isCenter ? 1.4 : 1.15,
                  strokeLinejoin: 'round' as const,
                  strokeLinecap: 'round' as const,
                  onClick: () => paint(r),
                  className: 'transition-colors duration-150 cursor-pointer hover:opacity-90',
                };

                return r.circle ? (
                  <circle key={r.id} cx={r.circle.cx} cy={r.circle.cy} r={r.circle.r} {...common} />
                ) : (
                  <path key={r.id} d={r.d} {...common} />
                );
              })}
            </svg>

            {/* Symmetry Mode Indicator Pill over Canvas */}
            <div className="absolute top-5 left-5 pointer-events-none">
              <span className="px-2.5 py-1 text-[11px] font-semibold rounded-full bg-white/90 dark:bg-stone-900/90 text-stone-700 dark:text-stone-300 shadow-sm border border-stone-200/80 dark:border-stone-700 backdrop-blur-sm flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${symmetryMode ? 'bg-emerald-500 animate-pulse' : 'bg-stone-400'}`} />
                {symmetryMode ? 'Symmetry Mode: Ring (Full Harmony)' : 'Single Shape Mode'}
              </span>
            </div>
          </div>

          {/* Quick Sub-Canvas Help */}
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-2 text-center">
            {symmetryMode
              ? '✨ In Symmetry Mode, tapping any petal colors the entire ring symmetrically!'
              : '🖌️ Single shape mode: only the exact tapped petal is colored.'}
          </p>
        </div>

        {/* Sidebar Controls & Palettes */}
        <div className="space-y-5 bg-white/70 dark:bg-stone-850/60 p-4 sm:p-5 rounded-2xl border border-stone-200/80 dark:border-stone-800/80">
          {/* Mode Switcher: Symmetry vs Single */}
          <div>
            <label className="text-xs font-bold text-stone-700 dark:text-stone-300 mb-1.5 block">
              Coloring Symmetry
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  setSymmetryMode(true);
                  showToast('Radial symmetry enabled');
                }}
                className={`px-3 py-2 text-xs font-semibold rounded-xl border flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  symmetryMode
                    ? 'btn-sunrise text-white border-transparent shadow-sm'
                    : 'bg-stone-50 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700 hover:border-orange-300'
                }`}
              >
                <span>✨ Symmetrical</span>
              </button>
              <button
                onClick={() => {
                  setSymmetryMode(false);
                  showToast('Single shape mode enabled');
                }}
                className={`px-3 py-2 text-xs font-semibold rounded-xl border flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  !symmetryMode
                    ? 'btn-sunrise text-white border-transparent shadow-sm'
                    : 'bg-stone-50 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700 hover:border-orange-300'
                }`}
              >
                <span>🖌️ Single Petal</span>
              </button>
            </div>
          </div>

          {/* Thematic Palettes */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-stone-700 dark:text-stone-300 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-orange-500" />
                Thematic Palettes
              </span>
              <span
                className="w-5 h-5 rounded-full border-2 border-white shadow ring-1 ring-stone-300"
                style={{ background: eraser ? 'repeating-linear-gradient(45deg,#e7e5e4 0 4px,#fff 4px 8px)' : color }}
                title={eraser ? 'Eraser' : color}
              />
            </div>

            {/* Theme Selector Pills */}
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {THEME_PALETTES.map(theme => {
                const isActive = theme.id === selectedThemeId;
                return (
                  <button
                    key={theme.id}
                    onClick={() => {
                      setSelectedThemeId(theme.id);
                      setColor(theme.colors[Math.floor(theme.colors.length / 2)]);
                      setEraser(false);
                    }}
                    className={`px-2 py-1 text-[11px] font-semibold rounded-lg border cursor-pointer transition-all ${
                      isActive
                        ? 'bg-orange-100 dark:bg-orange-950/60 text-orange-800 dark:text-orange-200 border-orange-300 dark:border-orange-700 font-bold'
                        : 'bg-stone-100/80 dark:bg-stone-800/80 text-stone-600 dark:text-stone-400 border-stone-200 dark:border-stone-700 hover:border-stone-400'
                    }`}
                  >
                    {theme.name}
                  </button>
                );
              })}
            </div>

            {/* Current Theme Swatches */}
            <div className="grid grid-cols-8 gap-1.5 p-2 rounded-xl bg-stone-100/70 dark:bg-stone-800/50 border border-stone-200/60 dark:border-stone-700/60">
              {activeTheme.colors.map(c => {
                const isCurrent = !eraser && color.toLowerCase() === c.toLowerCase();
                return (
                  <button
                    key={c}
                    onClick={() => {
                      setColor(c);
                      setEraser(false);
                    }}
                    aria-label={`Color ${c}`}
                    className={`aspect-square rounded-lg border-2 cursor-pointer transition-transform flex items-center justify-center ${
                      isCurrent
                        ? 'border-stone-900 dark:border-white scale-110 shadow-sm'
                        : 'border-white/80 dark:border-stone-700 hover:scale-105'
                    }`}
                    style={{ background: c }}
                  >
                    {isCurrent && <Check className="w-3 h-3 text-white drop-shadow" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Full Sacred Spectrum Grid & Color Picker */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-stone-600 dark:text-stone-400">All Colours</span>
              <label className="flex items-center gap-1.5 text-xs text-orange-600 dark:text-amber-400 hover:underline cursor-pointer font-medium">
                <input
                  type="color"
                  value={color}
                  onChange={e => {
                    setColor(e.target.value);
                    setEraser(false);
                  }}
                  className="w-5 h-5 rounded-md border border-stone-300 dark:border-stone-600 bg-transparent cursor-pointer"
                />
                Custom Color
              </label>
            </div>
            <div className="grid grid-cols-10 gap-1">
              {FULL_COLOR_GRID.map(c => {
                const isCurrent = !eraser && color.toLowerCase() === c.toLowerCase();
                return (
                  <button
                    key={c}
                    onClick={() => {
                      setColor(c);
                      setEraser(false);
                    }}
                    className={`aspect-square rounded-md border cursor-pointer transition-transform ${
                      isCurrent
                        ? 'border-stone-900 dark:border-white scale-115 shadow-sm'
                        : 'border-white/80 dark:border-stone-700 hover:scale-110'
                    }`}
                    style={{ background: c }}
                  />
                );
              })}
            </div>
          </div>

          {/* Action Tools */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-stone-200/80 dark:border-stone-800/80">
            <button
              onClick={() => setEraser(false)}
              className={`flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border cursor-pointer ${
                !eraser
                  ? 'btn-sunrise text-white border-transparent'
                  : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" /> Fill
            </button>

            <button
              onClick={() => setEraser(true)}
              className={`flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border cursor-pointer ${
                eraser
                  ? 'btn-sunrise text-white border-transparent'
                  : 'bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" /> Eraser
            </button>

            <button
              onClick={undo}
              disabled={history.length === 0}
              className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-700 disabled:opacity-40 cursor-pointer disabled:cursor-default"
              title="Undo last stroke"
            >
              <Undo2 className="w-3.5 h-3.5" /> Undo
            </button>

            <button
              onClick={redo}
              disabled={redoStack.length === 0}
              className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-700 disabled:opacity-40 cursor-pointer disabled:cursor-default"
              title="Redo stroke"
            >
              <Redo2 className="w-3.5 h-3.5" /> Redo
            </button>

            <button
              onClick={autoHarmonize}
              className="col-span-2 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-violet-100 to-fuchsia-100 dark:from-violet-950/60 dark:to-fuchsia-950/60 text-violet-800 dark:text-violet-200 border border-violet-200 dark:border-violet-800 hover:from-violet-200 hover:to-fuchsia-200 cursor-pointer"
              title="Fill this mandala with a harmonious palette based on sacred ratios"
            >
              <Wand2 className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
              <span>✨ Auto-Harmonize Colors</span>
            </button>

            <button
              onClick={clearAll}
              className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-700 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Clear
            </button>

            <button
              onClick={download}
              className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-200 dark:hover:bg-emerald-900/50 cursor-pointer"
              title="Save printable high-resolution PNG"
            >
              <Download className="w-3.5 h-3.5" /> Save PNG
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
