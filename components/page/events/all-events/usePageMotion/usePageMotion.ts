import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react';

/**
 * The page's motion: the content glides when the filter rail opens or closes, and the events fade in when the filters
 * change. Transform and opacity only (a long list is never laid out again per frame), never for reduced motion, and
 * never in the way: a new change starts from where the last one is.
 */
export const PAGE_MOTION = {
  /** The rail opening: the content's glide (the rail's own slide is CSS, the same length). */
  railOpen: 200,
  /** Closing is quicker than opening. */
  railClose: 150,
  /** The events after a filter change. */
  fade: 160,
} as const;

const EASE_OUT = 'cubic-bezier(0.2, 0, 0, 1)';

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

function canAnimate(el: HTMLElement | null): el is HTMLElement {
  return !!el && typeof el.animate === 'function' && !reducedMotion();
}

/**
 * Glides `ref`'s element sideways from where it was to where a layout change put it (FLIP). Call the returned `capture`
 * just before the change; the glide runs when `key` changes, for `duration` ms (given with the key that set it).
 */
export function useGlideOnChange(ref: RefObject<HTMLElement | null>, key: unknown, duration: number) {
  const from = useRef<number | null>(null);
  const capture = useCallback(() => {
    from.current = ref.current ? ref.current.getBoundingClientRect().left : null;
  }, [ref]);

  useLayoutEffect(() => {
    const before = from.current;
    from.current = null;
    const el = ref.current;
    if (before === null || !canAnimate(el)) return;
    const dx = before - el.getBoundingClientRect().left;
    if (Math.abs(dx) < 1) return;
    el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], {
      duration,
      easing: EASE_OUT,
    });
  }, [ref, key, duration]);

  return capture;
}

/** Fades `ref`'s element in each time `key` changes after the first render, while `enabled`. */
export function useFadeOnChange(ref: RefObject<HTMLElement | null>, key: string, enabled = true) {
  const last = useRef(key);
  useLayoutEffect(() => {
    if (last.current === key) return;
    last.current = key;
    const el = ref.current;
    if (!enabled || !canAnimate(el)) return;
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: PAGE_MOTION.fade, easing: 'ease-out' });
  }, [ref, key, enabled]);
}
