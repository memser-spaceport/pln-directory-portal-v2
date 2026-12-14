'use client';

import { useEffect, useRef } from 'react';

/** How long the target is held in place while the page around it settles. */
export const HASH_ARRIVAL_SETTLE_MS = 5000;

/** Anything the reader does to scroll ends the hold: their scroll wins. */
const USER_SCROLL_EVENTS = ['wheel', 'touchmove', 'keydown', 'pointerdown'] as const;

/**
 * Scroll the element with `id` into view when the page was opened with `#id` (LAB-3534: the F1 email's Events link,
 * `/teams/{uid}#events`). The browser's own jump can't be relied on here:
 *
 * - The target may not be in the server HTML. A section that loads its data on the client mounts later, after the
 *   browser has already looked for the fragment. So this runs once `present` is true.
 * - The page keeps moving after hydration: sections above the target grow, and the header stack grows when the LabOS
 *   banner arrives (56px to 162px on a phone), which raises the target's `scroll-margin-top`. Scroll anchoring keeps
 *   the target where it was, now under the header. So for `HASH_ARRIVAL_SETTLE_MS`, every frame the target is not at
 *   its scroll margin it is scrolled there again, until the reader scrolls themselves.
 *
 * `<body>` is the page's scroller and has `scroll-behavior: smooth` (the global `[id]` rule), so the scroll is
 * `instant`: a smooth one would still be under way on the next frame.
 */
export function useScrollToHashOnArrival(id: string, present: boolean) {
  /* Set once the hold is over, so a later re-render (or `present` flipping) never yanks the page back. */
  const finished = useRef(false);

  useEffect(() => {
    if (!present || finished.current) return;
    if (typeof window === 'undefined' || window.location.hash !== `#${id}`) return;
    const target = document.getElementById(id);
    if (!target) return;

    const scroll = () => target.scrollIntoView({ block: 'start', behavior: 'instant' });
    const isOffTarget = () => {
      const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      return Math.abs(target.getBoundingClientRect().top - margin) > 1;
    };

    scroll();

    let frame = 0;
    const hold = () => {
      if (isOffTarget()) scroll();
      frame = window.requestAnimationFrame(hold);
    };
    frame = window.requestAnimationFrame(hold);

    const stop = () => {
      finished.current = true;
      cleanup();
    };
    const timer = window.setTimeout(stop, HASH_ARRIVAL_SETTLE_MS);
    USER_SCROLL_EVENTS.forEach((type) => window.addEventListener(type, stop, { passive: true }));

    function cleanup() {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
      USER_SCROLL_EVENTS.forEach((type) => window.removeEventListener(type, stop));
    }

    return cleanup;
  }, [id, present]);
}
