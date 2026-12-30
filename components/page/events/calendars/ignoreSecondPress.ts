import type { MouseEvent } from 'react';

const DOUBLE_PRESS_MS = 500;
const DOUBLE_PRESS_PX = 24;

/**
 * For a button that goes at its own press, with something else taking its place (LAB-3808): the same press made twice
 * does its work once. After a click, a second one this soon and this close does nothing, wherever on the page it
 * lands. After a key press, which hands the focus to a link, a second key press this soon opens no link, nor do the
 * repeats of a key held down. A click never blocks a key press, nor a key press a click. On `document`, ahead of React,
 * so it also covers what moved up from under the card. The calendar modal has the same rule for its search.
 */
export function ignoreSecondPress(event: MouseEvent) {
  const byKey = event.detail === 0;
  const { clientX, clientY } = event;
  const swallow = (next: globalThis.MouseEvent) => {
    if ((next.detail === 0) !== byKey) return;
    const again = byKey
      ? next.target instanceof Element && !!next.target.closest('a')
      : Math.hypot(next.clientX - clientX, next.clientY - clientY) <= DOUBLE_PRESS_PX;
    if (!again) return;
    next.preventDefault();
    next.stopPropagation();
  };
  document.addEventListener('click', swallow, true);
  setTimeout(() => document.removeEventListener('click', swallow, true), DOUBLE_PRESS_MS);
  if (byKey) ignoreHeldKey();
}

/** Enter held on a link presses it again and again: not until the key has been up once. */
function ignoreHeldKey() {
  const swallowRepeat = (next: KeyboardEvent) => {
    if (next.repeat && next.key === 'Enter') next.preventDefault();
  };
  document.addEventListener('keydown', swallowRepeat, true);
  document.addEventListener('keyup', () => document.removeEventListener('keydown', swallowRepeat, true), {
    capture: true,
    once: true,
  });
}
