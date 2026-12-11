import { useMemo } from 'react';

import { useFilterStore } from '@/services/members/store';
import { ALL_PILL } from '@/components/page/DirectoryCollections/constants';
import { buildPills } from '@/components/page/DirectoryCollections/utils/buildPills';

import { QuickFilterKey } from '../types';
import { FOUNDER_ROLE_QUERY, PILL_LABELS, PILL_ORDER, RESEARCH_ROLE_QUERY } from '../constants';
import { applyPill } from '../utils/applyPill';
import { getPillParams } from '../utils/getPillParams';
import { getActivePill } from '../utils/getActivePill';
import { getHiddenPills } from '../utils/getHiddenPills';
import { buildCollections } from '../utils/buildCollections';
import { isRolePillPending } from '../utils/isRolePillPending';
import { countMembersFilters } from '../../utils/countMembersFilters';
import { useCollectionPreviews } from './useCollectionPreviews';
import { useGetCollectionRoles } from './useGetCollectionRoles';
import { useCollectionSummary } from './useCollectionSummary';

export function useMembersQuickFilters() {
  const { params, setAllParams } = useFilterStore();
  const founderRoles = useGetCollectionRoles(FOUNDER_ROLE_QUERY);
  const researchRoles = useGetCollectionRoles(RESEARCH_ROLE_QUERY);
  const pillParamsByKey = useMemo(
    () => getPillParams({ founderRoles: founderRoles.data, researchRoles: researchRoles.data }),
    [founderRoles.data, researchRoles.data],
  );
  const { previews, loading } = useCollectionPreviews(pillParamsByKey, params.get('sort'));
  const hiddenKeys = getHiddenPills({ founderRoles, researchRoles, recent: previews.recent });
  const activePill = getActivePill({ params, pillParamsByKey, hiddenKeys });
  const isPillPending = isRolePillPending({
    params,
    isRolesLoading: founderRoles.isLoading || researchRoles.isLoading,
  });
  const summary = useCollectionSummary({ activePill, pillParamsByKey, isPillPending });

  // Pressing the active pill goes back to All. A role pill pressed (from its card) before its roles load does nothing.
  const choose = (key: QuickFilterKey) => {
    const pillParams = key === ALL_PILL || key === activePill ? {} : pillParamsByKey[key];
    if (!pillParams) {
      return;
    }
    setAllParams(applyPill({ params, pillParams }));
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
