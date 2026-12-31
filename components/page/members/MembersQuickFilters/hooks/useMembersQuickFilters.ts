import { useFilterStore } from '@/services/members/store';
import { ALL_PILL } from '@/components/page/DirectoryCollections/constants';
import { buildPills } from '@/components/page/DirectoryCollections/utils/buildPills';

import { QuickFilterKey } from '../types';
import { PILL_LABELS, PILL_ORDER } from '../constants';
import { applyPill } from '../utils/applyPill';
import { buildCollections } from '../utils/buildCollections';
import { dropUnofferedFilters } from '../../utils/dropUnofferedFilters';
import { useCollectionSummary } from './useCollectionSummary';
import { useMembersPills } from './useMembersPills';

/**
 * @param listSearchParams The URL params the list on screen was rendered for. The pill's header follows them, like the
 *   cards and the "All members" heading, so it changes with the results and not at the press (LAB-3650).
 * @param urlParams Stand in for the store's params while the store has not read the URL yet.
 */
export function useMembersQuickFilters(listSearchParams: Record<string, string>, urlParams?: URLSearchParams) {
  const { params, setAllParams } = useFilterStore();
  const { pillParamsByKey, previews, loading, hiddenKeys, pressedPill, shownPill } = useMembersPills(
    listSearchParams,
    urlParams,
  );
  const summary = useCollectionSummary({ activePill: shownPill, pillParamsByKey });

  // Pressing the active pill goes back to All.
  const choose = (key: QuickFilterKey) => {
    const pillParams = key === ALL_PILL || key === pressedPill ? {} : pillParamsByKey[key];
    if (!pillParams) {
      return;
    }
    setAllParams(dropUnofferedFilters(applyPill({ params, pillParams })));
  };

  return {
    pills: buildPills({
      order: PILL_ORDER,
      labels: PILL_LABELS,
      activePill: pressedPill,
      pillParamsByKey,
      previews,
      hiddenKeys,
      loading,
    }),
    collections: buildCollections({ previews, hiddenKeys, loading }),
    summary,
    choose,
  };
}
