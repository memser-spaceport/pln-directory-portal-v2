import { useLayoutEffect, type RefObject } from 'react';

/** Below this width the Filters bar is the one that stays, and the pill rows slide away on the way down. */
export const STICKY_HEAD_DESKTOP_QUERY = '(min-width: 1024px)';
/** Scrolls smaller than this, either way, keep the head as it is (a finger's jitter). */
export const STICKY_HEAD_THRESHOLD = 4;
/** Near the top of the page the pill rows always show. */
export const STICKY_HEAD_TOP_ZONE = 40;

/**
 * Whether the head is collapsed to the Filters bar after a scroll from `lastY` to `y` (LAB-3576, the prototype's review
 * fix 1): down by more than the threshold collapses it, up by more than it or into the top zone brings the rows back,
 * anything smaller keeps it. From 1024px it never collapses.
 */
export function nextCollapsed(collapsed: boolean, lastY: number, y: number, desktop: boolean): boolean {
  if (desktop) return false;
  if (y - lastY > STICKY_HEAD_THRESHOLD) return true;
  if (lastY - y > STICKY_HEAD_THRESHOLD || y < STICKY_HEAD_TOP_ZONE) return false;
  return collapsed;
}

/** The page scrolls in `<body>`, not the window (see the site layout); either can hold the offset. */
const scrollY = () => Math.max(document.body.scrollTop, document.documentElement.scrollTop, window.scrollY || 0);

/**
 * Keeps the All Events sticky head in place (LAB-3576). It writes, with no React state, so a scroll never renders the
 * page:
 *  - the head's `top`: from 1024px the site header's height; below it the site header's height less the When tabs
 *    (they slide under it), and while collapsed less everything above the Filters bar, so only the bar stays;
 *  - `--events-stuck` on `container`: where the head's bottom rests once stuck, for the date labels, the side calendar
 *    and every scroll target under it;
 *  - `stuckClass` on the head while it floats over the events (its drop shadow).
 * Only `top` changes, never the head's height, so nothing under it moves.
 */
export function useStickyHead({
  headRef,
  containerRef,
  tabsSelector,
  barSelector,
  stuckClass,
  enabled,
}: {
  headRef: RefObject<HTMLElement | null>;
  containerRef: RefObject<HTMLElement | null>;
  /** The When tabs' row inside the head. */
  tabsSelector: string;
  /** The Filters bar inside the head (below 1024px). */
  barSelector: string;
  stuckClass: string;
  enabled: boolean;
}) {
  useLayoutEffect(() => {
    const head = headRef.current;
    const container = containerRef.current;
    if (!enabled || !head || !container) return;
    let collapsed = false;
    let lastY = scrollY();
    let frame = 0;

    const measure = () => {
      frame = 0;
      const desktop = window.matchMedia?.(STICKY_HEAD_DESKTOP_QUERY).matches ?? true;
      const y = scrollY();
      collapsed = nextCollapsed(collapsed, lastY, y, desktop);
      lastY = y;
      const headerHeight = parseFloat(getComputedStyle(head).getPropertyValue('--app-header-height')) || 80;
      const tabs = head.querySelector<HTMLElement>(tabsSelector);
      const bar = head.querySelector<HTMLElement>(barSelector);
      const lift = desktop ? 0 : collapsed && bar ? bar.offsetTop : (tabs?.offsetHeight ?? 0);
      const top = headerHeight - lift;
      if (desktop) head.style.removeProperty('top');
      else head.style.top = `${top}px`;
      if (head.offsetHeight) container.style.setProperty('--events-stuck', `${top + head.offsetHeight}px`);
      head.classList.toggle(stuckClass, y > 0 && head.getBoundingClientRect().top <= top + 0.5);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };

    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    observer?.observe(head);
    window.addEventListener('resize', schedule);
    // Capture: the page scrolls in `<body>`, whose scroll events don't reach the window.
    document.addEventListener('scroll', schedule, { capture: true, passive: true });
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', schedule);
      document.removeEventListener('scroll', schedule, { capture: true });
      head.style.removeProperty('top');
      head.classList.remove(stuckClass);
      container.style.removeProperty('--events-stuck');
    };
  }, [headRef, containerRef, tabsSelector, barSelector, stuckClass, enabled]);
}
