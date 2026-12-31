import { useMemo } from 'react';

import { useTeamAnalytics } from '@/analytics/teams.analytics';
import { useCurrentUserStore } from '@/services/auth/store';
import { createFilterActions } from '@/services/filters/createFilterActions';
import type { FilterStoreHook } from '@/services/filters/types';
import { useTeamFilterStore } from '@/services/teams';
import type { IUserInfo } from '@/types/shared.types';
import { isAdminUser } from '@/utils/user/isAdminUser';

import { TEAMS_NON_FILTER_PARAMS } from '../TeamsQuickFilters/constants';
import { getActiveTeamFilters } from '../utils/getActiveTeamFilters';

const teamFilterStore: FilterStoreHook = useTeamFilterStore;

const FILTER_PARAMS = (teamFilterStore.trackedParams ?? []).filter((param) => !TEAMS_NON_FILTER_PARAMS.includes(param));

/**
 * The filters that narrow the teams list: the chips, the "Filters (n)" badges and every Clear read this one list.
 * `urlParams` stand in for the store's while the store has not read the URL yet, and `userInfo` for the stored viewer,
 * whom the server HTML and the first render do not have.
 */
export function useActiveTeamFilters(urlParams?: URLSearchParams, userInfo?: IUserInfo) {
  const storeParams = useTeamFilterStore((state) => state.params);
  const params = urlParams ?? storeParams;
  const { onTeamsFiltersChange } = useTeamAnalytics();
  const isDirectoryAdmin = useCurrentUserStore((state) => isAdminUser(state.currentUser ?? userInfo));
  const filters = useMemo(() => getActiveTeamFilters(params, { isDirectoryAdmin }), [params, isDirectoryAdmin]);

  return {
    filters,
    ...createFilterActions({
      store: useTeamFilterStore,
      filters,
      filterParams: FILTER_PARAMS,
      onChange: onTeamsFiltersChange,
    }),
  };
}
