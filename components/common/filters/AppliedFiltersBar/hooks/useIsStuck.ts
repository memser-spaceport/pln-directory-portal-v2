import { useEffect, useState, type RefObject } from 'react';

interface Stuck {
  isStuck: boolean;
  /** It has changed since the page showed, so by a scroll: where a page opens is no change to animate. */
  hasChanged: boolean;
}

/** Whether the bar has reached its sticky place: its sentinel, held that far above it, has left the top of the screen. */
export function useIsStuck(sentinelRef: RefObject<HTMLElement | null>): Stuck {
  const [stuck, setStuck] = useState<Stuck>({ isStuck: false, hasChanged: false });

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    let isFirst = true;
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      setStuck({ isStuck: !entry.isIntersecting && entry.boundingClientRect.top < 0, hasChanged: !isFirst });
      isFirst = false;
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [sentinelRef]);

  return stuck;
}
