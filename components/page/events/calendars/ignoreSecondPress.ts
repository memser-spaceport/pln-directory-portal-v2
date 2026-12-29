import type { MouseEvent } from 'react';

const DOUBLE_PRESS_MS = 500;
const DOUBLE_PRESS_PX = 24;

/**
 * For a button that goes at its own press, with something else taking its place (LAB-3808): a second click this soon
 * and this close to `event` does nothing, wherever on the page it lands. On `document`, ahead of React, so it also
 * covers what moved up from under the card. A key press (detail 0) neither starts it nor meets it. The calendar modal
 * has the same rule for its search.
 */
export function ignoreSecondPress(event: MouseEvent) {
  if (event.detail === 0) return;
  const { clientX, clientY } = event;
  const swallow = (next: globalThis.MouseEvent) => {
    if (next.detail === 0) return;
    if (Math.hypot(next.clientX - clientX, next.clientY - clientY) > DOUBLE_PRESS_PX) return;
    next.preventDefault();
    next.stopPropagation();
  };
  document.addEventListener('click', swallow, true);
  setTimeout(() => document.removeEventListener('click', swallow, true), DOUBLE_PRESS_MS);
}
