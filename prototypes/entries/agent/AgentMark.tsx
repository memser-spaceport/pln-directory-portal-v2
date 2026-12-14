'use client';

import { useId, useSyncExternalStore } from 'react';

/**
 * The agent's mark (user, 2026-12-01, from a black-and-white reference: "something like this but gradient
 * fill"): an isometric cube in the blue → cyan gradient, its three faces parted by thin gaps meeting at the
 * front corner, and the agent's pointer cut out of the top face. Gaps and pointer are one mask, so the
 * surface shows through on any background; a round-joined stroke of the same gradient softens the corners.
 *
 * Decorative: the label beside it names the action. Ids come from useId, so several marks on one page
 * don't share (and lose) each other's gradients and masks.
 */
function CubeMark({ size = 20, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  const gradient = `agent-mark-gradient-${id}`;
  const cut = `agent-mark-cut-${id}`;

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="3.6 3.6 16.8 16.8"
      fill="none"
      aria-hidden
      style={{ flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0.2" x2="1" y2="0.8">
          <stop offset="0" stopColor="#0040ff" />
          <stop offset="1" stopColor="#00f0ff" />
        </linearGradient>
        <mask id={cut} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect width="24" height="24" fill="#fff" />
          {/* The gaps between the faces, from the front corner out past each edge. */}
          <path d="M12 12.3L3.5 7.3M12 12.3L20.5 7.3M12 12.3V21" stroke="#000" strokeWidth="0.5" />
          {/* The pointer on the top face. */}
          <path
            d="M9.5 7.1H14.5C13.5 8.2 12.6 9.5 11.75 10.8V8.85C11.75 8.6 11.6 8.45 11.4 8.35Z"
            fill="#000"
            stroke="#000"
            strokeWidth="0.3"
            strokeLinejoin="round"
          />
        </mask>
      </defs>
      <path
        d="M12 4.1L19 8.2V15.6L12 19.9L5 15.6V8.2Z"
        fill={`url(#${gradient})`}
        stroke={`url(#${gradient})`}
        strokeWidth="1"
        strokeLinejoin="round"
        mask={`url(#${cut})`}
      />
    </svg>
  );
}

/**
 * The previous try, kept to compare: a filled pointer with a four-point sparkle cut out of its body, turned
 * 20° the way the pointer leans ("agent icon only, the star put inside"). Not used; swap it in for AgentMark
 * to go back.
 */
export function AgentMarkPointer({ size = 20, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  const gradient = `agent-mark-gradient-${id}`;
  const cut = `agent-mark-cut-${id}`;

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="1.85 2.15 21 21"
      fill="none"
      aria-hidden
      style={{ flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0.3" x2="1" y2="0.45">
          <stop offset="0" stopColor="#0040ff" />
          <stop offset="1" stopColor="#00f0ff" />
        </linearGradient>
        {/* The sparkle, cut out of the pointer's body and turned 20° the way the pointer leans (user: "turn it
            a bit in the same direction as agent"), nudged right so its lower-left arm clears the edge. */}
        <mask id={cut} maskUnits="userSpaceOnUse" x="0" y="0" width="25" height="25">
          <rect x="0" y="0" width="25" height="25" fill="#fff" />
          <path
            d="M10.4 7.4C10.8 9.3 11.5 10 13.4 10.4C11.5 10.8 10.8 11.5 10.4 13.4C10 11.5 9.3 10.8 7.4 10.4C9.3 10 10 9.3 10.4 7.4Z"
            fill="#000"
            stroke="#000"
            strokeWidth="0.4"
            strokeLinejoin="round"
            transform="translate(0.3 -0.1) rotate(-20 10.4 10.4)"
          />
        </mask>
      </defs>
      <path
        d="M4.04 4.69a.5.5 0 0 1 .65-.65l16 6.5a.5.5 0 0 1-.06.95l-6.13 1.58a2 2 0 0 0-1.43 1.43l-1.58 6.13a.5.5 0 0 1-.95.06z"
        fill={`url(#${gradient})`}
        stroke={`url(#${gradient})`}
        strokeWidth="2"
        strokeLinejoin="round"
        mask={`url(#${cut})`}
      />
    </svg>
  );
}

/* ---------- Which mark: the review band's Icon switch (user, 2026-12-01) ---------- */

export type AgentMarkVariant = 'cube' | 'simple' | 'pointer';

/* Kept in localStorage, not the URL, so the AI agent chat pages the agent opens in a new tab follow it. */
const VARIANT_KEY = 'prototype-agent-mark';
const listeners = new Set<() => void>();

function readVariant(): AgentMarkVariant {
  try {
    const stored = window.localStorage.getItem(VARIANT_KEY);
    return stored === 'simple' || stored === 'pointer' ? stored : 'cube';
  } catch {
    return 'cube';
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener('storage', onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function useAgentMarkVariant(): AgentMarkVariant {
  return useSyncExternalStore(subscribe, readVariant, () => 'cube');
}

export function setAgentMarkVariant(variant: AgentMarkVariant) {
  try {
    if (variant === 'cube') window.localStorage.removeItem(VARIANT_KEY);
    else window.localStorage.setItem(VARIANT_KEY, variant);
  } catch {
    /* Storage blocked: the switch still works for this page's listeners. */
  }
  listeners.forEach((l) => l());
}

/**
 * The agent's mark, in whichever version the Icon switch picked: the cube (default), the sparkles, or the
 * plain pointer. Decorative: the label beside it names the action.
 */
export function AgentMark({ size = 20, className }: { size?: number; className?: string }) {
  const variant = useAgentMarkVariant();
  if (variant === 'simple') return <SimpleMark size={size} className={className} />;
  if (variant === 'pointer') return <PointerLineMark size={size} className={className} />;
  return <CubeMark size={size} className={className} />;
}

/**
 * The plain pointer (user, 2026-12-01: "third tab with just this one in our gradient colors", from a
 * screenshot of the outlined agent pointer): AgentCorner's AgentGlyph path, filled with the blue → cyan
 * gradient ("gradient fill but not so bright"): stops softened from the neon #0040ff → #00c8ff to
 * #3a6bff → #4fc6e6, the lightest pair that still reads as that gradient at 16px. A thin stroke of the same
 * gradient rounds the corners. Its own viewBox is cropped to the pointer so it fills the square like the
 * other marks.
 */
function PointerLineMark({ size = 20, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  const gradient = `agent-mark-pointer-line-${id}`;

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="2 2.3 20.6 20.6"
      fill="none"
      aria-hidden
      style={{ flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1="4" y1="4" x2="20" y2="19">
          <stop offset="0" stopColor="#3a6bff" />
          <stop offset="1" stopColor="#4fc6e6" />
        </linearGradient>
      </defs>
      <path
        d="M4.04 4.69a.5.5 0 0 1 .65-.65l16 6.5a.5.5 0 0 1-.06.95l-6.13 1.58a2 2 0 0 0-1.43 1.43l-1.58 6.13a.5.5 0 0 1-.95.06z"
        fill={`url(#${gradient})`}
        stroke={`url(#${gradient})`}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* The big sparkle: its outline in two strokes, broken on the upper-left and lower-right sides; and its fill. */
const BIG_LINE =
  'M7.95 6.26C8.73 5.23 9.33 4 9.8 2.5C11.04 6.44 13.16 8.56 17.1 9.8C15.52 10.3 14.24 10.93 13.18 11.77 ' +
  'M11.65 13.34C10.87 14.37 10.27 15.6 9.8 17.1C8.56 13.16 6.44 11.04 2.5 9.8C4.08 9.3 5.36 8.67 6.42 7.83';
const BIG_FILL =
  'M9.8 2.5C11.04 6.44 13.16 8.56 17.1 9.8C13.16 11.04 11.04 13.16 9.8 17.1C8.56 13.16 6.44 11.04 2.5 9.8C6.44 8.56 8.56 6.44 9.8 2.5Z';
/* The small sparkle at the lower right, closed. */
const SMALL =
  'M18.8 15.3C19.39 17.19 20.41 18.21 22.3 18.8C20.41 19.39 19.39 20.41 18.8 22.3C18.21 20.41 17.19 19.39 15.3 18.8C17.19 18.21 18.21 17.19 18.8 15.3Z';

/**
 * The simple version (user, 2026-12-01: "just some pretty standard agent icon but in our style"; a bot head
 * was turned down, then a reference was given: "something like this but in our colors"). Two sparkles drawn
 * as a thick round-capped line — the big one's line broken on two opposite sides — each over a pale filled
 * copy of itself, offset down-right like a print slipped out of register. Line: the blue → cyan gradient;
 * fill: a pale tint of the same hues. One gradient spans the whole glyph (userSpaceOnUse), so both
 * sparkles read as one mark. Paths generated from a parametric four-point star (sides split for the breaks).
 */
function SimpleMark({ size = 20, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  const line = `agent-mark-simple-line-${id}`;
  const tint = `agent-mark-simple-tint-${id}`;

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      style={{ flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={line} gradientUnits="userSpaceOnUse" x1="2" y1="3" x2="22" y2="21">
          <stop offset="0" stopColor="#0040ff" />
          <stop offset="1" stopColor="#00c8ff" />
        </linearGradient>
        <linearGradient id={tint} gradientUnits="userSpaceOnUse" x1="2" y1="3" x2="22" y2="21">
          <stop offset="0" stopColor="#b8c8ff" />
          <stop offset="1" stopColor="#b0f0ff" />
        </linearGradient>
      </defs>
      {/* The pale fills, offset down-right. */}
      <g fill={`url(#${tint})`}>
        <path d={BIG_FILL} transform="translate(1.6 1.6)" />
        <path d={SMALL} transform="translate(1 1)" />
      </g>
      {/* The lines. */}
      <g stroke={`url(#${line})`} strokeLinecap="round" strokeLinejoin="round">
        <path d={BIG_LINE} strokeWidth="1.9" />
        <path d={SMALL} strokeWidth="1.6" />
      </g>
    </svg>
  );
}
