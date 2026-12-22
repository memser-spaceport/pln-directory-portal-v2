import { useCallback, useEffect, useState, type RefObject } from 'react';

/**
 * Which sides of a sideways scroller have more to reveal, for its edge fades: Home's Quick Actions row
 * (`components/page/home/QuickActions`), as a hook. Off, it measures nothing and both are false.
 */
export function useScrollEdges(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  const [edges, setEdges] = useState({ left: false, right: false });
  const update = useCallback(() => {
    const el = ref.current;
    if (!enabled || !el) return;
    const left = el.scrollLeft > 1;
    const right = el.scrollLeft < el.scrollWidth - el.clientWidth - 1;
    setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, [ref, enabled]);

  // After every render: the room changes with what is beside the row (the picked city, the filter rail), not only with
  // the window.
  useEffect(() => {
    update();
  });
  useEffect(() => {
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [update]);

  return { ...edges, onScroll: update };
}
