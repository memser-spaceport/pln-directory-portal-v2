import { useTeamFilterStore } from '@/services/teams';
import { ALL_PILL } from '@/components/page/DirectoryCollections/constants';
import { applyPill } from '@/components/page/DirectoryCollections/utils/applyPill';
import { buildPills } from '@/components/page/DirectoryCollections/utils/buildPills';
import { getActivePill } from '@/components/page/DirectoryCollections/utils/getActivePill';

import { QuickFilterKey } from '../types';
import { PILL_LABELS, PILL_ORDER, PILL_OWNED_PARAMS, PILL_PARAMS, SET_PILL_PARAMS } from '../constants';
import { countTeamsFilters } from '../utils/countTeamsFilters';
import { buildCollections } from '../utils/buildCollections';
import { useCollectionSummary } from './useCollectionSummary';
import { useCollectionPreviews } from './useCollectionPreviews';

export function useTeamsQuickFilters() {
  const { params, setAllParams } = useTeamFilterStore();
  const previews = useCollectionPreviews(params.get('sort'));
  const activePill = getActivePill({
    params,
    pillParamsByKey: PILL_PARAMS,
    ownedParams: PILL_OWNED_PARAMS,
    setParams: SET_PILL_PARAMS,
  });
  const summary = useCollectionSummary(activePill);

  // Pressing the active pill goes back to All.
  const choose = (key: QuickFilterKey) => {
    const pillParams = key === ALL_PILL || key === activePill ? {} : PILL_PARAMS[key];
    setAllParams(applyPill({ params, pillParams, ownedParams: PILL_OWNED_PARAMS }));
  };

  return {
    pills: buildPills({ order: PILL_ORDER, labels: PILL_LABELS, activePill, pillParamsByKey: PILL_PARAMS, previews }),
    collections: buildCollections(previews),
    isAtRest: countTeamsFilters(params) === 0,
    summary,
    choose,
  };
}
