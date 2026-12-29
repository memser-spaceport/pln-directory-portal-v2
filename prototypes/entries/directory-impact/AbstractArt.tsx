'use client';

import { useId } from 'react';

/**
 * The cover of a collection card: a grained gradient with extruded 3D shapes,
 * after the Slush ticket covers. Three soft colour blobs blurred into each other
 * over a two-stop wash; three shapes at three depths (a large one cropped on the
 * right, a medium one further back, a small one in front); fractal noise over
 * everything as film grain.
 *
 * Brand colours only: production's PL gradient (#427dff → #44d5bb — the Protocol
 * Labs card border, the team-lead ring), its AI gradient (#005bea → #45d8ff) and
 * the brand blue (#1b4dff). Each set leans on one of them, so cards side by side
 * read as two colours, not the same blend reordered. Illustration fills, not UI
 * tokens.
 */
/*
 * Conditioned brand hues (taste-engine slop check, 2026-12-09): the raw brand
 * colours sit at the corner of the gamut ("screen light"), and the teal/sky
 * sets were far brighter than the blue ones beside them. Each is mixed with
 * the covers' shadow navy #001a66 — the blues 8%, the teal and sky 15% — so
 * the hues stay brand and the covers share one brightness range.
 *   #005bea → #0056e0   #1b4dff → #1949f3   #427dff → #3d75f3
 *   #45d8ff → #3bbce8   #44d5bb → #3ab9ae
 */
const DEEP = '#0056e0';
const BLUE = '#1949f3';
const PL_BLUE = '#3d75f3';
const SKY = '#3bbce8';
const TEAL = '#3ab9ae';

const SETS = [
  [DEEP, BLUE, PL_BLUE], // deep brand blue
  [TEAL, SKY, TEAL], // teal
  [SKY, PL_BLUE, SKY], // sky
  [BLUE, TEAL, PL_BLUE], // the PL gradient, blue into teal
  [PL_BLUE, SKY, DEEP], // the AI gradient
];

/** The shapes, each drawn in a 100×100 box. */
const FIGURES: { d: string; evenOdd?: boolean; cube?: boolean }[] = [
  // Arch
  { d: 'M0,100 L0,50 A50,50 0 0 1 100,50 L100,100 L68,100 L68,50 A18,18 0 0 0 32,50 L32,100 Z' },
  // Ring
  { d: 'M50,0 A50,50 0 1 1 49.99,0 Z M50,27 A23,23 0 1 0 50.01,27 Z', evenOdd: true },
  // Four-leaf
  {
    d: 'M0,26 a26,26 0 1 0 52,0 a26,26 0 1 0 -52,0 Z M48,26 a26,26 0 1 0 52,0 a26,26 0 1 0 -52,0 Z M0,74 a26,26 0 1 0 52,0 a26,26 0 1 0 -52,0 Z M48,74 a26,26 0 1 0 52,0 a26,26 0 1 0 -52,0 Z M26,26 L26,74 L74,74 L74,26 Z',
  },
  // Quarter swoosh
  { d: 'M0,100 A100,100 0 0 1 100,0 L100,38 A62,62 0 0 0 38,100 Z' },
  // Cube — drawn as three faces (see CUBE), not an extruded outline.
  { d: '', cube: true },
  // Sphere-ish disc
  { d: 'M50,8 A42,42 0 1 1 49.99,8 Z' },
];

/** The cube's faces in its 100×100 box: an isometric top, left and right. */
const CUBE = {
  top: '50,4 96,28 50,52 4,28',
  left: '4,28 50,52 50,100 4,76',
  right: '50,52 96,28 96,76 50,100',
};
const CUBE_INDEX = FIGURES.findIndex((f) => f.cube);

/** Tone 0 (the first card: Portfolio, Founders…): a large cube and a small one, an arch behind. */
const ALL_CUBES = 0;

function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

interface Placed {
  fig: (typeof FIGURES)[number];
  x: number;
  y: number;
  k: number;
  turn: number;
  depth: number;
  /** 0 = in focus; higher = further back (smaller, dimmer, softer). */
  far: number;
}

/**
 * `tone` picks the colour set and the lead shape, so cards side by side never share either.
 * `tile` frames the same cover's lead shape alone, for a small square: a plain
 * crop of the wide cover can land between shapes.
 */
export function AbstractArt({
  seed,
  tone,
  tile,
  className,
}: {
  seed: string;
  tone?: number;
  tile?: boolean;
  className?: string;
}) {
  const id = useId().replace(/:/g, '');
  const r = rng(seed);
  const t = tone ?? Math.floor(r() * SETS.length);
  const [a, b, c] = SETS[t % SETS.length];
  const W = 600;
  const H = 120;
  const angle = Math.round(r() * 60 - 30);

  const blobs = [a, b, c].map((fill, i) => ({
    fill,
    cx: W * (0.15 + i * 0.35 + (r() - 0.5) * 0.2),
    cy: H * (0.2 + r() * 0.6),
    rx: W * (0.22 + r() * 0.15),
    ry: H * (0.6 + r() * 0.5),
  }));

  // Three shapes, drawn back to front: a medium one far back in the middle, the
  // large lead shape cropped on the right, a small one floating in front of it.
  const shapes: Placed[] = [
    {
      // Behind: on the cube cover an arch, so cubes are not the only shape.
      fig: FIGURES[t % SETS.length === ALL_CUBES ? 0 : (t + 2) % FIGURES.length],
      x: W * (0.3 + r() * 0.12),
      y: 10 + r() * 30,
      k: 0.7 + r() * 0.2,
      turn: Math.round(r() * 80 - 40),
      depth: 8,
      far: 2,
    },
    {
      fig: FIGURES[t % SETS.length === ALL_CUBES ? CUBE_INDEX : t % FIGURES.length],
      x: W * (0.55 + r() * 0.15),
      y: -20 + r() * 25,
      k: 1.5 + r() * 0.3,
      turn: Math.round(r() * 50 - 25),
      depth: 16,
      far: 0,
    },
    {
      fig: FIGURES[t % SETS.length === ALL_CUBES ? CUBE_INDEX : (t + 4) % FIGURES.length],
      x: W * (0.84 + r() * 0.06),
      y: 50 + r() * 20,
      k: 0.42 + r() * 0.12,
      turn: Math.round(r() * 90 - 45),
      depth: 6,
      far: 0,
    },
  ];

  const lead = shapes[1];
  const side = 100 * lead.k * 1.5;
  const leadX = lead.x + 50 * lead.k - side / 2;
  const leadY = lead.y + 50 * lead.k - side / 2;
  const view = tile ? { x: leadX, y: leadY, w: side, h: side } : { x: 0, y: 0, w: W, h: H };
  const drawn = tile ? [lead] : shapes;

  const at = (sh: Placed, o: number) =>
    `translate(${sh.x + o * 0.9} ${sh.y + o * 1.1}) rotate(${sh.turn} ${50 * sh.k} ${50 * sh.k}) scale(${sh.k})`;

  return (
    <svg className={className} viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-wash`} gradientTransform={`rotate(${angle} .5 .5)`}>
          <stop offset="0" stopColor={b} />
          <stop offset="1" stopColor={c} />
        </linearGradient>
        <filter id={`${id}-blur`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="30" />
        </filter>
        {/* Lit top face: light from the top left, falling off into the cover's own hue. */}
        <linearGradient id={`${id}-face`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
          <stop offset="0.55" stopColor="#ffffff" stopOpacity="0.25" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.05" />
        </linearGradient>
        <filter id={`${id}-shadow`} x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="10" dy="14" stdDeviation="10" floodColor="#001a66" floodOpacity="0.35" />
        </filter>
        {/* Further back: a softer shadow and a little blur, for depth of field. */}
        <filter id={`${id}-far`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.6" result="soft" />
          <feDropShadow in="soft" dx="5" dy="7" stdDeviation="6" floodColor="#001a66" floodOpacity="0.25" />
        </filter>
        {/* Film grain: fine fractal noise, greyscale, at low alpha. */}
        <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed={Math.floor(r() * 100)} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.8" />
          </feComponentTransfer>
        </filter>
      </defs>

      <rect x={view.x} y={view.y} width={view.w} height={view.h} fill={`url(#${id}-wash)`} />
      <g filter={`url(#${id}-blur)`}>
        {blobs.map((bl, i) => (
          <ellipse key={i} cx={bl.cx} cy={bl.cy} rx={bl.rx} ry={bl.ry} fill={bl.fill} opacity={0.85} />
        ))}
      </g>

      {/* Each shape: its side is the shape stacked back along its depth in the
          cover's hue, darkened; then the top face in a lighter hue under a light. */}
      {drawn.map((sh, i) => {
        if (sh.fig.cube) {
          const tr = at(sh, 0);
          return (
            <g key={i} filter={`url(#${id}-${sh.far ? 'far' : 'shadow'})`} opacity={sh.far ? 0.7 : 1}>
              <polygon points={CUBE.left} transform={tr} fill={a} />
              <polygon points={CUBE.right} transform={tr} fill={a} />
              <polygon points={CUBE.right} transform={tr} fill="#001a66" opacity={0.3} />
              <polygon points={CUBE.top} transform={tr} fill={b} />
              <polygon points={CUBE.top} transform={tr} fill={`url(#${id}-face)`} />
              <polygon points={CUBE.left} transform={tr} fill={`url(#${id}-face)`} opacity={0.35} />
            </g>
          );
        }
        const steps = Array.from({ length: sh.depth }, (_, j) => sh.depth - j);
        return (
          <g
            key={i}
            filter={`url(#${id}-${sh.far ? 'far' : 'shadow'})`}
            fillRule={sh.fig.evenOdd ? 'evenodd' : 'nonzero'}
            opacity={sh.far ? 0.7 : 1}
          >
            {steps.map((o) => (
              <path key={o} d={sh.fig.d} transform={at(sh, o)} fill={a} />
            ))}
            {steps.map((o) => (
              <path key={`s${o}`} d={sh.fig.d} transform={at(sh, o)} fill="#001a66" opacity={0.04} />
            ))}
            <path d={sh.fig.d} transform={at(sh, 0)} fill={b} />
            <path d={sh.fig.d} transform={at(sh, 0)} fill={`url(#${id}-face)`} />
          </g>
        );
      })}

      <rect x={view.x} y={view.y} width={view.w} height={view.h} filter={`url(#${id}-grain)`} style={{ mixBlendMode: 'overlay' }} />
    </svg>
  );
}
