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
import { countMembersFilters } from '../../utils/countMembersFilters';
import { dropUnofferedFilters } from '../../utils/dropUnofferedFilters';
import { useCollectionPreviews } from './useCollectionPreviews';
import { useCollectionSummary } from './useCollectionSummary';

const pillParamsByKey = getPillParams();

export function useMembersQuickFilters() {
  const { params, setAllParams } = useFilterStore();
  const { previews, loading } = useCollectionPreviews(pillParamsByKey, params.get('sort'));
  const hiddenKeys = getHiddenPills({ previews });
  const activePill = getActivePill({ params, pillParamsByKey, hiddenKeys });
  const summary = useCollectionSummary({ activePill, pillParamsByKey });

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
    isAtRest: countMembersFilters(params) === 0,
    summary,
    choose,
  };
}
