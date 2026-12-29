import { useFilterStore } from '@/services/members/store';

import { getActivePill } from '../utils/getActivePill';
import { getHiddenPills } from '../utils/getHiddenPills';
import { getPillParams } from '../utils/getPillParams';
import { useCollectionPreviews } from './useCollectionPreviews';

const pillParamsByKey = getPillParams();

/**
 * The pill pressed now, which follows the store so a press shows at once, and the one the list on screen is for.
 * `urlParams` stand in for the store's while the store has not read the URL yet.
 */
export function useMembersPills(listSearchParams: Record<string, string>, urlParams?: URLSearchParams) {
  const storeParams = useFilterStore((state) => state.params);
  const params = urlParams ?? storeParams;
  const { previews, loading } = useCollectionPreviews(pillParamsByKey, params.get('sort'));
  const hiddenKeys = getHiddenPills({ previews });

  return {
    pillParamsByKey,
    previews,
    loading,
    hiddenKeys,
    pressedPill: getActivePill({ params, pillParamsByKey, hiddenKeys }),
    shownPill: getActivePill({ params: new URLSearchParams(listSearchParams), pillParamsByKey, hiddenKeys }),
  };
}
