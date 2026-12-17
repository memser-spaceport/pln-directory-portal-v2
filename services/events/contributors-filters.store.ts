import { createFilterStore } from '@/services/filters';

/**
 * The Event contributors page's filters (LAB-3646): search, Contributed as, Focus area and Region. The page's own
 * store, so they never touch All Events' filters, and not in the address (no `FilterStoreUrlSync`): only `?tab=` is.
 * The page clears it on each visit.
 */
export const useContributorsFilterStore = createFilterStore({
  namespace: 'event-contributors',
  trackedParams: [],
});
