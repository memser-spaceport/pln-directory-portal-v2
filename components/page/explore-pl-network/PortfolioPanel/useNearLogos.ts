import { useEffect, useState, type RefObject } from 'react';

/** About a screen and a half: the logos are in before a normal scroll reaches the map. */
const MARGIN = '1200px 0px';
/** The rest wait this long, so the pictures on screen are not queued behind some 200 that are not. */
const REST_DELAY_MS = 1_500;

/** On a tile, so the observer can tell which logo it is. */
export const LOGO_ATTRIBUTE = 'data-logo-id';

/**
 * Which logos of the map to load; an SVG `<image>` has no `loading="lazy"`. First the tiles near the screen, then all:
 * on a phone Home cuts the map at 640px, and "Show the whole map" must not open on empty tiles. Every logo from the
 * start when `enabled` is false.
 *
 * @param tiles The tiles drawn now: another set has other elements to watch.
 */
export function useNearLogos(ref: RefObject<Element | null>, tiles: unknown, enabled: boolean) {
  const [all, setAll] = useState(!enabled);
  const [near, setNear] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    if (all || !ref.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const ids = entries.filter((e) => e.isIntersecting).map((e) => e.target.getAttribute(LOGO_ATTRIBUTE)!);
        if (ids.length) setNear((previous) => new Set([...previous, ...ids]));
      },
      // The page scrolls inside <body>, and a margin counts only from the scroller itself.
      { root: document.body, rootMargin: MARGIN },
    );
    ref.current.querySelectorAll(`[${LOGO_ATTRIBUTE}]`).forEach((tile) => observer.observe(tile));
    return () => observer.disconnect();
  }, [ref, tiles, all]);

  const hasStarted = near.size > 0;
  useEffect(() => {
    if (all || !hasStarted) return;
    const timer = setTimeout(() => setAll(true), REST_DELAY_MS);
    return () => clearTimeout(timer);
  }, [all, hasStarted]);

  return (id: string) => all || near.has(id);
}
