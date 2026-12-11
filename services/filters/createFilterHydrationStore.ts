import { create } from 'zustand';

import { FilterHydration } from './types';

// A filter store is module-level and keeps the last visit's params, so its readers wait for its URL sync.
export function createFilterHydrationStore() {
  return create<FilterHydration>((set) => ({
    isHydrated: false,
    setHydrated: (isHydrated) => set({ isHydrated }),
  }));
}
