'use client';

import { createFilterStore } from '@/services/filters';

/** Rail keys, plus `sort` and `open`. Clear keeps the last two. */
export const useCandidatePoolFilterStore = createFilterStore({
  namespace: 'candidate-pool',
  trackedParams: ['q', 'role', 'skill', 'status', 'cv', 'country', 'sort', 'open'],
});

const KEPT_ON_CLEAR = ['sort', 'open'];

/** Clears the rail. Sort and the open profile are not filters. */
export function clearCandidatePoolFilters() {
  const { params, setAllParams } = useCandidatePoolFilterStore.getState();
  const next = new URLSearchParams();
  for (const key of KEPT_ON_CLEAR) {
    const value = params.get(key);
    if (value) next.set(key, value);
  }
  setAllParams(next);
}
