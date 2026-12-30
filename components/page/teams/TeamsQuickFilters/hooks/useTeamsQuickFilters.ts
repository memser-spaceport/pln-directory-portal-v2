import { useTeamFilterStore } from '@/services/teams';
import { ALL_PILL } from '@/components/page/DirectoryCollections/constants';
import { applyPill } from '@/components/page/DirectoryCollections/utils/applyPill';
import { buildPills } from '@/components/page/DirectoryCollections/utils/buildPills';
import { getActivePill } from '@/components/page/DirectoryCollections/utils/getActivePill';
import { isRecentPillHidden } from '@/components/page/DirectoryCollections/utils/isRecentPillHidden';

import { useActiveTeamFilters } from '../../hooks/useActiveTeamFilters';
import { PillKey, QuickFilterKey } from '../types';
import {
  PILL_LABELS,
  PILL_ORDER,
  PILL_OWNED_PARAMS,
  PILL_PARAMS,
  SET_PILL_PARAMS,
  TEAMS_RECENT_MIN_TOTAL,
} from '../constants';
import { buildCollections } from '../utils/buildCollections';
import { useCollectionSummary } from './useCollectionSummary';
import { useCollectionPreviews } from './useCollectionPreviews';

export function useTeamsQuickFilters() {
  const { params, setAllParams } = useTeamFilterStore();
  const { filters } = useActiveTeamFilters();
  const { previews, loading } = useCollectionPreviews(params.get('sort'));
  const hiddenKeys: PillKey[] = isRecentPillHidden(previews.recent, TEAMS_RECENT_MIN_TOTAL) ? ['recent'] : [];
  const activePill = getActivePill({
    params,
    pillParamsByKey: PILL_PARAMS,
    ownedParams: PILL_OWNED_PARAMS,
    setParams: SET_PILL_PARAMS,
    hiddenKeys,
  });
  const summary = useCollectionSummary(activePill);

  // Pressing the active pill goes back to All.
  const choose = (key: QuickFilterKey) => {
    const pillParams = key === ALL_PILL || key === activePill ? {} : PILL_PARAMS[key];
    setAllParams(applyPill({ params, pillParams, ownedParams: PILL_OWNED_PARAMS }));
  };

  return {
    pills: buildPills({
      order: PILL_ORDER,
      labels: PILL_LABELS,
      activePill,
      pillParamsByKey: PILL_PARAMS,
      previews,
      hiddenKeys,
    }),
    collections: buildCollections(previews, loading),
    isAtRest: filters.length === 0,
    summary,
    choose,
  };
}
