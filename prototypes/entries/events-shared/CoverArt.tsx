'use client';

import { useId } from 'react';

import type { ArtPalette } from './AbstractArt';

/**
 * Event cover art for events with no photo (2026-12-08, "use this style of images for events
 * covers", pointing at the directory-impact collection banners). The same recipe as
 * `directory-impact/AbstractArt`: a two-stop wash, three blurred blobs, one big extruded 3D figure
 * cropped by the edges, film grain on top. Drawn in a 100×100 box that slices to fill the caller's
 * box, so it works for square thumbnails and 16:9 crops alike.
 *
 * Tone on tone, like the banners: the wash, the blobs and the figure all come from the event's
 * focus-area palette (base, plus its light companions). The palette's contrasting shape colour
 * (pink on violet, etc.) is left out — the banners are one hue family per card. With no focus area
 * it falls back to the banners' own brand sets.
 */

// The directory banners' brand sets, as [deep, mid, light] (PL gradient, AI gradient, brand blue).
const BRAND_SETS: [string, string, string][] = [
  ['#005bea', '#1b4dff', '#427dff'],
  ['#0f9d8a', '#44d5bb', '#45d8ff'],
  ['#427dff', '#45d8ff', '#45d8ff'],
  ['#1b4dff', '#44d5bb', '#427dff'],
  ['#005bea', '#427dff', '#45d8ff'],
];

// The banners' figures, drawn in a 100×100 box.
const FIGURES: { d: string; evenOdd?: boolean }[] = [
  { d: 'M0,100 L0,50 A50,50 0 0 1 100,50 L100,100 L68,100 L68,50 A18,18 0 0 0 32,50 L32,100 Z' }, // arch
  { d: 'M50,0 A50,50 0 1 1 49.99,0 Z M50,27 A23,23 0 1 0 50.01,27 Z', evenOdd: true }, // ring
  {
    d: 'M0,26 a26,26 0 1 0 52,0 a26,26 0 1 0 -52,0 Z M48,26 a26,26 0 1 0 52,0 a26,26 0 1 0 -52,0 Z M0,74 a26,26 0 1 0 52,0 a26,26 0 1 0 -52,0 Z M48,74 a26,26 0 1 0 52,0 a26,26 0 1 0 -52,0 Z M26,26 L26,74 L74,74 L74,26 Z',
  }, // four-leaf
  { d: 'M0,100 A100,100 0 0 1 100,0 L100,38 A62,62 0 0 0 38,100 Z' }, // quarter swoosh
  // 2026-12-08: the capsule was replaced by a cluster of cubes ("I don't like this shape, let's do
  // some cubes instead", then "1 cube that is shown from the corner"); see `Cubes`.
];
const SHAPES = FIGURES.length + 1; // the last slot is the cubes

/** An isometric cube's three faces, centred on (x, y) with edge `a`. */
function cubeFaces(x: number, y: number, a: number) {
  const w = a * 0.866;
  const P = (px: number, py: number) => `${(x + px).toFixed(2)},${(y + py).toFixed(2)}`;
  return {
    top: `M${P(0, -a)} L${P(w, -a / 2)} L${P(0, 0)} L${P(-w, -a / 2)} Z`,
    left: `M${P(-w, -a / 2)} L${P(0, 0)} L${P(0, a)} L${P(-w, a / 2)} Z`,
    right: `M${P(0, 0)} L${P(w, -a / 2)} L${P(w, a / 2)} L${P(0, a)} Z`,
  };
}

/**
 * One big cube in the cover's hue, seen from its corner: the near vertical edge faces the viewer,
 * and the cube runs off the right and bottom edges like the other figures ("It should be 1 cube
 * that is shown from the corner", 2026-12-08, after a three-cube cluster). Lit from the top left
 * like the figures: a lit top, a mid left face, a deep right face.
 */
function Cubes({ r, deep, mid, face }: { r: () => number; deep: string; mid: string; face: string }) {
  // "Show even less of the cube": bigger and pushed further into the bottom-right corner.
  const cubes = [{ x: 86 + r() * 5, y: 86 + r() * 5, a: 58 + r() * 6 }];
  return (
    <>
      {cubes.map((c, i) => {
        const f = cubeFaces(c.x, c.y, c.a);
        return (
          <g key={i}>
            <path d={f.right} fill={deep} />
            <path d={f.right} fill="#001a66" opacity={0.25} />
            <path d={f.left} fill={mid} />
            <path d={f.left} fill="#001a66" opacity={0.12} />
            <path d={f.top} fill={mid} />
            <path d={f.top} fill={face} />
          </g>
        );
      })}
    </>
  );
}

function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function CoverArt({ seed, className, palette }: { seed: string; className?: string; palette?: ArtPalette }) {
  const id = useId().replace(/:/g, '');
  const r = rng(seed);
  const pick = Math.floor(r() * 1000);
  // deep = the figure's side and the wash start, mid = the figure's top, light = the wash end.
  const [deep, mid, light] = palette ? [palette[0], palette[2], palette[3]] : BRAND_SETS[pick % BRAND_SETS.length];
  const angle = Math.round(r() * 60 - 30);

  const shape = pick % SHAPES;
  const cubes = shape === FIGURES.length;
  const fig = FIGURES[shape % FIGURES.length];
  const k = 0.85 + r() * 0.25;
  const fx = 30 + r() * 18;
  const fy = 18 + r() * 18;
  const turn = Math.round(r() * 50 - 25);
  const DEPTH = 10;
  const figT = (o: number) => `translate(${fx + o * 0.6} ${fy + o * 0.75}) rotate(${turn} 50 50) scale(${k})`;

  const blobs = [deep, mid, light].map((fill, i) => ({
    fill,
    cx: 100 * (0.15 + i * 0.35 + (r() - 0.5) * 0.2),
    cy: 100 * (0.2 + r() * 0.6),
    rx: 30 + r() * 20,
    ry: 30 + r() * 20,
  }));

  return (
    <span
      className={className}
      aria-hidden
      style={{ position: 'relative', display: 'block', overflow: 'hidden', background: deep }}
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        focusable="false"
      >
        <defs>
          <linearGradient id={`${id}-wash`} gradientTransform={`rotate(${angle} .5 .5)`}>
            <stop offset="0" stopColor={deep} />
            <stop offset="1" stopColor={light} />
          </linearGradient>
          <filter id={`${id}-blur`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="12" />
          </filter>
          <linearGradient id={`${id}-face`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
            <stop offset="0.55" stopColor="#ffffff" stopOpacity="0.25" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0.05" />
          </linearGradient>
          <filter id={`${id}-shadow`} x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="3" dy="4" stdDeviation="3" floodColor="#001a66" floodOpacity="0.35" />
          </filter>
          <filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="2.4"
              numOctaves="3"
              seed={pick % 100}
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.8" />
            </feComponentTransfer>
          </filter>
        </defs>

        <rect width="100" height="100" fill={`url(#${id}-wash)`} />
        <g filter={`url(#${id}-blur)`}>
          {blobs.map((b, i) => (
            <ellipse key={i} cx={b.cx} cy={b.cy} rx={b.rx} ry={b.ry} fill={b.fill} opacity={0.85} />
          ))}
        </g>
        {/* The figure: stacked back along its depth in the deep hue, then the lit top face. */}
        {cubes ? (
          <g filter={`url(#${id}-shadow)`}>
            <Cubes r={r} deep={deep} mid={mid} face={`url(#${id}-face)`} />
          </g>
        ) : (
          <g filter={`url(#${id}-shadow)`} fillRule={fig.evenOdd ? 'evenodd' : 'nonzero'}>
            {Array.from({ length: DEPTH }, (_, i) => DEPTH - i).map((o) => (
              <path key={o} d={fig.d} transform={figT(o)} fill={deep} />
            ))}
            {Array.from({ length: DEPTH }, (_, i) => DEPTH - i).map((o) => (
              <path key={`s${o}`} d={fig.d} transform={figT(o)} fill="#001a66" opacity={0.05} />
            ))}
            <path d={fig.d} transform={figT(0)} fill={mid} />
            <path d={fig.d} transform={figT(0)} fill={`url(#${id}-face)`} />
          </g>
        )}
        <rect width="100" height="100" filter={`url(#${id}-grain)`} style={{ mixBlendMode: 'overlay' }} />
      </svg>
    </span>
  );
}
