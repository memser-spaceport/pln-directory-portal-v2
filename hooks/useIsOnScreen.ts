import { useCallback, useSyncExternalStore, type RefObject } from 'react';

/** The page scrolls in `<body>`, whose scroll events don't reach the window: hence the capture. */
const SCROLL = { capture: true, passive: true };

function isOnScreen(element: HTMLElement | null): boolean {
  if (!element) return false;
  const { top, bottom } = element.getBoundingClientRect();
  const header = parseFloat(getComputedStyle(element).getPropertyValue('--app-header-height')) || 80;
  return top >= header && bottom <= window.innerHeight;
}

/**
 * Whether the whole height of an element is in view under the sticky site header, live as the page scrolls or resizes.
 * False while `enabled` is off, and then nothing is listened to or measured.
 */
export function useIsOnScreen(ref: RefObject<HTMLElement | null>, enabled: boolean): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!enabled) return () => {};
      document.addEventListener('scroll', onChange, SCROLL);
      window.addEventListener('resize', onChange);
      return () => {
        document.removeEventListener('scroll', onChange, SCROLL);
        window.removeEventListener('resize', onChange);
      };
    },
    [enabled],
  );
  return useSyncExternalStore(
    subscribe,
    () => enabled && isOnScreen(ref.current),
    () => false,
  );
}
