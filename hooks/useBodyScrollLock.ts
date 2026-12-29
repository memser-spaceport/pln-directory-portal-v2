import { useEffect } from 'react';

import { lockBodyScroll } from '@/utils/body-scroll-lock';

/** Locks page scroll while `active` is true, through the shared counted lock. */
export function useBodyScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    return lockBodyScroll();
  }, [active]);
}
