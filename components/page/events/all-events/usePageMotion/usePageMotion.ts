import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react';

/**
 * The page's motion: the content glides when the filter rail opens or closes, the events fade in when the filters
 * change, the view fades in on a List / Calendar / Map switch, and the Calendar's period slides in after its arrows
 * (LAB-3649). Transform and opacity only (a long list is never laid out again per frame), never for reduced motion,
 * and never in the way: a new change starts from where the last one is.
 */
export const PAGE_MOTION = {
  /** The rail opening: the content's glide (the rail's own slide is CSS, the same length). */
  railOpen: 200,
  /** Closing is quicker than opening. */
  railClose: 150,
  /** The events after a filter change. */
  fade: 160,
  /** The view after a List / Calendar / Map switch (LAB-3649). */
  viewFade: 150,
  /** The Calendar's month or week after a pointer press on its arrows (LAB-3649), with a slide of `calendarSlide`px. */
  calendarStep: 180,
  calendarSlide: 12,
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

/** Fades `ref`'s element in each time `key` changes after the first render, while `enabled`, over `duration` ms. */
export function useFadeOnChange(
  ref: RefObject<HTMLElement | null>,
  key: string,
  enabled = true,
  duration: number = PAGE_MOTION.fade,
) {
  const last = useRef(key);
  useLayoutEffect(() => {
    if (last.current === key) return;
    last.current = key;
    const el = ref.current;
    if (!enabled || !canAnimate(el)) return;
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration, easing: 'ease-out' });
  }, [ref, key, enabled, duration]);
}

/**
 * Fades `ref`'s element in and slides it `PAGE_MOTION.calendarSlide`px in from the side it travelled to, each time
 * `key` changes with a `direction` (1: later, in from the right; -1: earlier, in from the left). A change with no
 * direction (the keyboard, Today, a picked month) shows in place.
 */
export function useSlideOnChange(ref: RefObject<HTMLElement | null>, key: string, direction: 1 | -1 | null) {
  const last = useRef(key);
  useLayoutEffect(() => {
    if (last.current === key) return;
    last.current = key;
    const el = ref.current;
    if (!direction || !canAnimate(el)) return;
    el.animate(
      [
        { opacity: 0, transform: `translateX(${direction * PAGE_MOTION.calendarSlide}px)` },
        { opacity: 1, transform: 'none' },
      ],
      { duration: PAGE_MOTION.calendarStep, easing: 'ease-out' },
    );
  }, [ref, key, direction]);
}
