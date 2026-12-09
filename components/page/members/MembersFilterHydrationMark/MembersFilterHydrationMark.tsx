'use client';

import { useLayoutEffect } from 'react';

import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';

/** Rendered inside the URL sync, which mounts its children only after it has read the URL into the filter store. */
export function MembersFilterHydrationMark() {
  const setHydrated = useMembersFilterHydration((state) => state.setHydrated);

  useLayoutEffect(() => {
    setHydrated(true);
    return () => setHydrated(false);
  }, [setHydrated]);

  return null;
}
