import { useEffect, useState, type RefObject } from 'react';

/** Whether the bar has reached its sticky place: its sentinel, held that far above it, has left the top of the screen. */
export function useIsStuck(sentinelRef: RefObject<HTMLElement | null>): boolean {
  const [isStuck, setIsStuck] = useState(false);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      setIsStuck(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [sentinelRef]);

  return isStuck;
}
