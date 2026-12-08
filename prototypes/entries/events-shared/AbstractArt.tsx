import { useId, type ReactNode } from 'react';

/**
 * Abstract cover art for things with no picture: events without a cover image, and cities.
 *
 * 2026-12-03, "make them more modern" (after DiceBear shapes read as busy and dated). Mobbin
 * references: Partiful's and Uxcel's soft gradient covers for events, Luma's Discover page for
 * cities (one solid tile per city with a small white mark). So: a mesh gradient, blurred blobs on
 * a tinted base, a fine grain, and an optional white mark on top (a city's code). Seeded, so the
 * same event or city always gets the same art and neighbours differ.
 *
 * 2026-12-04, later: gradient shapes (the user's reference: two bold colours, big organic forms
 * with soft edges, grain). The base fills the tile; two seeded blobs in the second colour sit on it.
 *
 * 2026-12-04: back to this mesh after a one-day horizon-glow pass ("go back to the gradient design
 * as it was before … just use more green and blue colors"). The violet, pink and orange palettes
 * are gone; every palette is now brand blue, cyan and the Demo Day / success greens. No format
 * glyphs on events (removed 2026-12-03, "remove microphone and other icons").
 *
 * It is an SVG that slices to fill whatever box the caller sizes, square or 16:9.
 */

// Blues and greens only: brand blue, cyan, Demo Day green, success green, and their light tints.
// Each palette is a base and three blob colours.
const PALETTES: [string, string, string, string][] = [
  ['#1b4dff', '#4cee8c', '#5fd3f3', '#8aa4ff'],
  ['#0b5bd3', '#5fd3f3', '#4cee8c', '#a6f3c9'],
  ['#0f7a6b', '#4cee8c', '#1b4dff', '#a6f3c9'],
  ['#1b4dff', '#36d6e6', '#4cee8c', '#c7d6ff'],
  ['#0a9952', '#5fd3f3', '#1b4dff', '#4cee8c'],
  ['#0b3fd6', '#4cee8c', '#5fd3f3', '#bff8df'],
];

function hash(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** A small deterministic random stream from the seed. */
function stream(seed: string) {
  let s = hash(seed) || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 10000) / 10000;
  };
}

/**
 * A closed organic shape: n points around a centre at seeded radii, joined by quadratic curves
 * through their midpoints, so it has no corners.
 */
function blobPath(rnd: () => number, cx: number, cy: number, radius: number, n = 7) {
  const start = rnd() * Math.PI * 2;
  const pts = Array.from({ length: n }, (_, i) => {
    const t = start + (i / n) * Math.PI * 2;
    const r = radius * (0.6 + rnd() * 0.6);
    return [cx + Math.cos(t) * r, cy + Math.sin(t) * r];
  });
  const mid = (i: number) => {
    const [x1, y1] = pts[i % n];
    const [x2, y2] = pts[(i + 1) % n];
    return [(x1 + x2) / 2, (y1 + y2) / 2];
  };
  const f = (v: number) => v.toFixed(1);
  let d = `M${f(mid(0)[0])} ${f(mid(0)[1])}`;
  for (let i = 1; i <= n; i++) {
    const [px, py] = pts[i % n];
    const [mx, my] = mid(i);
    d += ` Q${f(px)} ${f(py)} ${f(mx)} ${f(my)}`;
  }
  return `${d}Z`;
}

export type ArtPalette = [string, string, string, string];

export function AbstractArt({
  seed,
  className,
  palette,
  children,
}: {
  seed: string;
  className?: string;
  /** A base and three blob colours to use instead of the seeded blue-green one (an event's focus area). */
  palette?: ArtPalette;
  /** Optional white mark in the middle (a city's code). */
  children?: ReactNode;
}) {
  const id = useId().replace(/:/g, '');
  const rnd = stream(seed);
  const [base, shape] = palette ?? PALETTES[hash(seed) % PALETTES.length];
  // Two shapes in the second colour on the base (2026-12-04, "gradient shapes"): a big one from a
  // seeded corner, a smaller one across from it, edges softened but the forms still readable.
  const corner = Math.floor(rnd() * 4);
  const [ax, ay] = [corner % 2 ? 72 : 28, corner < 2 ? 70 : 30];
  const big = blobPath(rnd, ax + (rnd() - 0.5) * 16, ay + (rnd() - 0.5) * 16, 50 + rnd() * 12);
  const small = blobPath(rnd, 100 - ax + (rnd() - 0.5) * 20, 100 - ay + (rnd() - 0.5) * 20, 24 + rnd() * 10, 6);
  return (
    <span
      className={className}
      aria-hidden
      style={{ position: 'relative', display: 'block', overflow: 'hidden', background: base }}
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      >
        <defs>
          <filter id={`b${id}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
          <filter id={`g${id}`}>
            <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" stitchTiles="stitch" />
            <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 0" />
            <feComposite operator="in" in2="SourceGraphic" />
          </filter>
        </defs>
        <g filter={`url(#b${id})`} fill={shape}>
          <path d={big} />
          <path d={small} />
        </g>
        <rect width="100" height="100" filter={`url(#g${id})`} opacity="0.14" />
      </svg>
      {children && (
        <span
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
          }}
        >
          {children}
        </span>
      )}
    </span>
  );
}
