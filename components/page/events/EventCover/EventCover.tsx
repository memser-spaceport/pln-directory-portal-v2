import clsx from 'clsx';
import { useId, type ReactNode } from 'react';

import s from './EventCover.module.scss';

/**
 * The generated cover for an event with no picture, and a city header's art (LAB-3540 sections 4 and 5). Ported from
 * the prototype's `events-shared/AbstractArt`: two seeded, blurred shapes on a coloured base, with a fine grain. The
 * seed (the event's uid or the city) keeps the same art on every visit, and neighbours differ. `colors` is the focus
 * area's base and shape colour; without it the art takes one of the brand blue and green pairs. `className` sizes it.
 */

// Blues and greens: brand blue, cyan, Demo Day green and success green. Each pair is a base and a shape colour.
const BRAND_COVERS: [string, string][] = [
  ['#1b4dff', '#4cee8c'],
  ['#0b5bd3', '#5fd3f3'],
  ['#0f7a6b', '#4cee8c'],
  ['#1b4dff', '#36d6e6'],
  ['#0a9952', '#5fd3f3'],
  ['#0b3fd6', '#4cee8c'],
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
  let n = hash(seed) || 1;
  return () => {
    n ^= n << 13;
    n ^= n >>> 17;
    n ^= n << 5;
    return ((n >>> 0) % 10000) / 10000;
  };
}

/** A closed organic shape: n points round a centre at seeded radii, joined by curves through their midpoints. */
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

export function EventCover({
  seed,
  colors,
  className,
  children,
}: {
  seed: string;
  colors?: [string, string];
  className?: string;
  /** A white mark in the middle: a city's code. */
  children?: ReactNode;
}) {
  const id = useId().replace(/:/g, '');
  const rnd = stream(seed);
  const [base, shape] = colors ?? BRAND_COVERS[hash(seed) % BRAND_COVERS.length];
  // A big shape from a seeded corner and a smaller one across from it.
  const corner = Math.floor(rnd() * 4);
  const [ax, ay] = [corner % 2 ? 72 : 28, corner < 2 ? 70 : 30];
  const big = blobPath(rnd, ax + (rnd() - 0.5) * 16, ay + (rnd() - 0.5) * 16, 50 + rnd() * 12);
  const small = blobPath(rnd, 100 - ax + (rnd() - 0.5) * 20, 100 - ay + (rnd() - 0.5) * 20, 24 + rnd() * 10, 6);
  return (
    <span
      className={clsx(s.cover, className)}
      style={{ background: base }}
      aria-hidden
      data-testid="event-cover"
      data-cover={base}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className={s.art}>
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
      {children && <span className={s.mark}>{children}</span>}
    </span>
  );
}
