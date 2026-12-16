import { useFilterStore } from '@/services/members/store';
import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';

import { toTrackedParamsKey } from '../utils/toTrackedParamsKey';

/**
 * Whether the filter store has moved on from the params the server rendered the list for. The URL follows the store
 * after a debounce, and the server renders the list after the URL, so the list lags every filter change.
 */
export function useIsMembersListStale(listSearchParams: Record<string, string>): boolean {
  const isHydrated = useMembersFilterHydration((state) => state.isHydrated);
  const storeParams = useFilterStore((state) => state.params);

  // Before the URL sync has read the URL, the store holds the last visit's params.
  if (!isHydrated) {
    return false;
  }

  return toTrackedParamsKey(storeParams) !== toTrackedParamsKey(new URLSearchParams(listSearchParams));
}
