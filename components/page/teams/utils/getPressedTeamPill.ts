import { ALL_PILL } from '@/components/page/DirectoryCollections/constants';
import { getActivePill } from '@/components/page/DirectoryCollections/utils/getActivePill';

import { PILL_OWNED_PARAMS, PILL_PARAMS, SET_PILL_PARAMS } from '../TeamsQuickFilters/constants';
import type { PillKey } from '../TeamsQuickFilters/types';

/** The collection pill these params press, or null for All and for params that match no pill. */
export function getPressedTeamPill(params: URLSearchParams): PillKey | null {
  const pill = getActivePill({
    params,
    pillParamsByKey: PILL_PARAMS,
    ownedParams: PILL_OWNED_PARAMS,
    setParams: SET_PILL_PARAMS,
  });

  return pill === ALL_PILL ? null : pill;
}
