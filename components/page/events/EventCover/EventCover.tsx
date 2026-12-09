import clsx from 'clsx';
import { useId } from 'react';

import s from './EventCover.module.scss';

/**
 * The generated cover for an event with no picture (LAB-3540 section 4), in the 3D-shape style of the directory
 * banners (LAB-3576; ported from the prototype's `events-shared/CoverArt`): a two-stop wash, three blurred blobs, one
 * big extruded figure cropped by the edges, and a fine grain on top. Drawn in a 100×100 box that slices to fill the
 * caller's box, so it works for square thumbnails and wide crops alike.
 *
 * Tone on tone: wash, blobs and figure all come from `colors` (the lead focus area's deep, mid and light), else from
 * one of the banners' brand sets. The seed (the event's uid) picks the figure, its place, turn and size, the wash angle
 * and the brand set, so the cover is the same on every visit, on the server and in the browser, and neighbours differ.
 * `className` sizes it.
 */

/** A cover's colours: deep (the figure's sides, the wash start), mid (the figure's top), light (the wash end). */
export type CoverColors = [deep: string, mid: string, light: string];

// The directory banners' brand sets (PL gradient, AI gradient, brand blue).
const BRAND_SETS: CoverColors[] = [
  ['#005bea', '#1b4dff', '#427dff'],
  ['#0f9d8a', '#44d5bb', '#45d8ff'],
  ['#427dff', '#45d8ff', '#45d8ff'],
  ['#1b4dff', '#44d5bb', '#427dff'],
  ['#005bea', '#427dff', '#45d8ff'],
];

/** The banners' figures, drawn in a 100×100 box. The fifth figure, the cube, is drawn by `Cube`. */
const FIGURES: { name: string; d: string; evenOdd?: boolean }[] = [
  { name: 'arch', d: 'M0,100 L0,50 A50,50 0 0 1 100,50 L100,100 L68,100 L68,50 A18,18 0 0 0 32,50 L32,100 Z' },
  { name: 'ring', d: 'M50,0 A50,50 0 1 1 49.99,0 Z M50,27 A23,23 0 1 0 50.01,27 Z', evenOdd: true },
  {
    name: 'four-leaf',
    d: 'M0,26 a26,26 0 1 0 52,0 a26,26 0 1 0 -52,0 Z M48,26 a26,26 0 1 0 52,0 a26,26 0 1 0 -52,0 Z M0,74 a26,26 0 1 0 52,0 a26,26 0 1 0 -52,0 Z M48,74 a26,26 0 1 0 52,0 a26,26 0 1 0 -52,0 Z M26,26 L26,74 L74,74 L74,26 Z',
  },
  { name: 'swoosh', d: 'M0,100 A100,100 0 0 1 100,0 L100,38 A62,62 0 0 0 38,100 Z' },
];
/** Every figure: the four paths, then the cube. */
export const COVER_FIGURES = [...FIGURES.map((f) => f.name), 'cube'];
const SHAPES = COVER_FIGURES.length;
const DEPTH = 10;
/** The shadows' ink: a dark navy, as the banners. */
const INK = '#001a66';

/** A seeded random stream (FNV-1a, then a murmur-style mix), as the prototype has it. */
function stream(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** An isometric cube's three faces, centred on (x, y) with edge `a`. */
function cubeFaces(x: number, y: number, a: number) {
  const w = a * 0.866;
  const p = (px: number, py: number) => `${(x + px).toFixed(2)},${(y + py).toFixed(2)}`;
  return {
    top: `M${p(0, -a)} L${p(w, -a / 2)} L${p(0, 0)} L${p(-w, -a / 2)} Z`,
    left: `M${p(-w, -a / 2)} L${p(0, 0)} L${p(0, a)} L${p(-w, a / 2)} Z`,
    right: `M${p(0, 0)} L${p(w, -a / 2)} L${p(w, a / 2)} L${p(0, a)} Z`,
  };
}

/** One big cube seen from its corner, pushed into the bottom-right corner; lit from the top left. */
function Cube({
  x,
  y,
  a,
  deep,
  mid,
  face,
}: {
  x: number;
  y: number;
  a: number;
  deep: string;
  mid: string;
  face: string;
}) {
  const f = cubeFaces(x, y, a);
  return (
    <>
      <path d={f.right} fill={deep} />
      <path d={f.right} fill={INK} opacity={0.25} />
      <path d={f.left} fill={mid} />
      <path d={f.left} fill={INK} opacity={0.12} />
      <path d={f.top} fill={mid} />
      <path d={f.top} fill={face} />
    </>
  );
}

export function EventCover({ seed, colors, className }: { seed: string; colors?: CoverColors; className?: string }) {
  const id = useId().replace(/:/g, '');
  const r = stream(seed);
  const pick = Math.floor(r() * 1000);
  const [deep, mid, light] = colors ?? BRAND_SETS[pick % BRAND_SETS.length];
  const angle = Math.round(r() * 60 - 30);

  const shape = pick % SHAPES;
  const cube = shape === FIGURES.length;
  const fig = FIGURES[shape % FIGURES.length];
  const k = 0.85 + r() * 0.25;
  const fx = 30 + r() * 18;
  const fy = 18 + r() * 18;
  const turn = Math.round(r() * 50 - 25);
  const figT = (o: number) => `translate(${fx + o * 0.6} ${fy + o * 0.75}) rotate(${turn} 50 50) scale(${k})`;

  const blobs = [deep, mid, light].map((fill) => ({ fill, x: r(), y: r(), rx: r(), ry: r() }));
  // The cube: "show even less of the cube", big and far into the corner.
  const cubeAt = { x: 86 + r() * 5, y: 86 + r() * 5, a: 58 + r() * 6 };
  const face = `url(#${id}-face)`;

  return (
    <span
      className={clsx(s.cover, className)}
      style={{ background: deep }}
      aria-hidden
      data-testid="event-cover"
      data-cover={deep}
      data-figure={COVER_FIGURES[shape]}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className={s.art} focusable="false">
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
            <feDropShadow dx="3" dy="4" stdDeviation="3" floodColor={INK} floodOpacity="0.35" />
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
            <ellipse
              key={i}
              cx={100 * (0.15 + i * 0.35 + (b.x - 0.5) * 0.2)}
              cy={100 * (0.2 + b.y * 0.6)}
              rx={30 + b.rx * 20}
              ry={30 + b.ry * 20}
              fill={b.fill}
              opacity={0.85}
            />
          ))}
        </g>
        {/* The figure: stacked back along its depth in the deep hue, then the lit top face. */}
        <g filter={`url(#${id}-shadow)`} fillRule={!cube && fig.evenOdd ? 'evenodd' : 'nonzero'}>
          {cube ? (
            <Cube {...cubeAt} deep={deep} mid={mid} face={face} />
          ) : (
            <>
              {Array.from({ length: DEPTH }, (_, i) => DEPTH - i).map((o) => (
                <path key={o} d={fig.d} transform={figT(o)} fill={deep} />
              ))}
              {Array.from({ length: DEPTH }, (_, i) => DEPTH - i).map((o) => (
                <path key={`s${o}`} d={fig.d} transform={figT(o)} fill={INK} opacity={0.05} />
              ))}
              <path d={fig.d} transform={figT(0)} fill={mid} />
              <path d={fig.d} transform={figT(0)} fill={face} />
            </>
          )}
        </g>
        <rect width="100" height="100" filter={`url(#${id}-grain)`} className={s.grain} />
      </svg>
    </span>
  );
}
