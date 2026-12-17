import { useFilterStore } from '@/services/members/store';
import { ALL_PILL } from '@/components/page/DirectoryCollections/constants';
import { buildPills } from '@/components/page/DirectoryCollections/utils/buildPills';

import { QuickFilterKey } from '../types';
import { PILL_LABELS, PILL_ORDER } from '../constants';
import { applyPill } from '../utils/applyPill';
import { getPillParams } from '../utils/getPillParams';
import { getActivePill } from '../utils/getActivePill';
import { getHiddenPills } from '../utils/getHiddenPills';
import { buildCollections } from '../utils/buildCollections';
import { dropUnofferedFilters } from '../../utils/dropUnofferedFilters';
import { useCollectionPreviews } from './useCollectionPreviews';
import { useCollectionSummary } from './useCollectionSummary';

const pillParamsByKey = getPillParams();

/**
 * @param listSearchParams The URL params the list on screen was rendered for. The pill's header follows them, like the
 *   cards and the "All members" heading, so it changes with the results and not at the press (LAB-3650).
 */
export function useMembersQuickFilters(listSearchParams: Record<string, string>) {
  const { params, setAllParams } = useFilterStore();
  const { previews, loading } = useCollectionPreviews(pillParamsByKey, params.get('sort'));
  const hiddenKeys = getHiddenPills({ previews });
  // The pressed pill follows the store, so a press shows at once.
  const activePill = getActivePill({ params, pillParamsByKey, hiddenKeys });
  const listPill = getActivePill({ params: new URLSearchParams(listSearchParams), pillParamsByKey, hiddenKeys });
  const summary = useCollectionSummary({ activePill: listPill, pillParamsByKey });

  // Pressing the active pill goes back to All.
  const choose = (key: QuickFilterKey) => {
    const pillParams = key === ALL_PILL || key === activePill ? {} : pillParamsByKey[key];
    if (!pillParams) {
      return;
    }
    setAllParams(dropUnofferedFilters(applyPill({ params, pillParams })));
  };

  return {
    pills: buildPills({
      order: PILL_ORDER,
      labels: PILL_LABELS,
      activePill,
      pillParamsByKey,
      previews,
      hiddenKeys,
    }),
    collections: buildCollections({ previews, hiddenKeys, loading }),
    summary,
    choose,
  };
}
