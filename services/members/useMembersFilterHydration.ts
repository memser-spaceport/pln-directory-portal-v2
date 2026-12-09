import { create } from 'zustand';

interface MembersFilterHydration {
  /** True while the members URL sync is mounted and has read the URL into `useFilterStore`. */
  isHydrated: boolean;
  setHydrated: (isHydrated: boolean) => void;
}

// The filter store is module-level and keeps the last visit's params, so its readers wait for this.
export const useMembersFilterHydration = create<MembersFilterHydration>((set) => ({
  isHydrated: false,
  setHydrated: (isHydrated) => set({ isHydrated }),
}));
