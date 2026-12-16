/**
 * One shared lock on page scroll.
 *
 * body is the page's scroll container (html and body are 100dvh tall; see
 * app/globals.scss), so the lock hides overflow on body. Locking html would not
 * stop the page scrolling, and a gutter on html would add a second strip next to
 * body's own stable gutter.
 *
 * The lock is counted. The first `lockBodyScroll()` saves body's inline
 * overflow, scrollbar-gutter and padding-right and locks; the last unlock puts
 * them back. Locks in between only change the count, so overlapping dialogs and
 * drawers may close in any order (or in one commit) and the page scrolls again
 * only after the last one closes. Each unlock counts once, however often it is
 * called.
 */

interface SavedBodyStyle {
  overflow: string;
  scrollbarGutter: string;
  paddingRight: string;
}

let lockCount = 0;
let saved: SavedBodyStyle | null = null;

function applyLock(body: HTMLElement): SavedBodyStyle {
  const previous: SavedBodyStyle = {
    overflow: body.style.overflow,
    scrollbarGutter: body.style.scrollbarGutter,
    paddingRight: body.style.paddingRight,
  };
  // `scrollbar-gutter: stable` keeps the gutter reserved while overflow is
  // hidden, so layout doesn't change at all — including centered max-width
  // containers, which body-padding compensation would still nudge by half the
  // scrollbar width. The stylesheet already sets it on body; the inline value
  // keeps the lock right on its own.
  const supportsGutter = typeof CSS !== 'undefined' && CSS.supports?.('scrollbar-gutter: stable');
  if (supportsGutter) {
    body.style.scrollbarGutter = 'stable';
  } else {
    // Fallback (pre-2024 Safari): pad body by its scrollbar's width.
    // No-op with overlay scrollbars (measured width is 0).
    const computed = getComputedStyle(body);
    const borders = (parseFloat(computed.borderLeftWidth) || 0) + (parseFloat(computed.borderRightWidth) || 0);
    const scrollbarWidth = body.offsetWidth - body.clientWidth - borders;
    if (scrollbarWidth > 0) {
      const computedPaddingRight = parseFloat(computed.paddingRight) || 0;
      body.style.paddingRight = `${computedPaddingRight + scrollbarWidth}px`;
    }
  }
  body.style.overflow = 'hidden';
  return previous;
}

function restore(body: HTMLElement, previous: SavedBodyStyle) {
  body.style.overflow = previous.overflow;
  body.style.scrollbarGutter = previous.scrollbarGutter;
  body.style.paddingRight = previous.paddingRight;
}

/** Locks page scroll and returns the matching unlock. */
export function lockBodyScroll(): () => void {
  if (typeof document === 'undefined') return () => {};
  const body = document.body;
  if (lockCount === 0) {
    saved = applyLock(body);
  }
  lockCount += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    lockCount -= 1;
    if (lockCount === 0 && saved) {
      restore(body, saved);
      saved = null;
    }
  };
}
