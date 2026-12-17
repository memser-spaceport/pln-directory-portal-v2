'use client';

import { useLayoutEffect } from 'react';

import type { FilterHydrationStore } from '@/services/filters/types';

interface Props {
  store: FilterHydrationStore;
}

/** Rendered inside a URL sync, which mounts its children only after it has read the URL into the filter store. */
export function FilterHydrationMark(props: Props) {
  const { store } = props;

  const setHydrated = store((state) => state.setHydrated);

  useLayoutEffect(() => {
    setHydrated(true);
    return () => setHydrated(false);
  }, [setHydrated]);

  return null;
}
