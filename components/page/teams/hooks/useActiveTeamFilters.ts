import { useMemo } from 'react';

import { useTeamAnalytics } from '@/analytics/teams.analytics';
import { useCurrentUserStore } from '@/services/auth/store';
import { createFilterActions } from '@/services/filters/createFilterActions';
import type { FilterStoreHook } from '@/services/filters/types';
import { useTeamFilterStore } from '@/services/teams';

import { TEAMS_NON_FILTER_PARAMS } from '../TeamsQuickFilters/constants';
import { getActiveTeamFilters } from '../utils/getActiveTeamFilters';

const teamFilterStore: FilterStoreHook = useTeamFilterStore;

const FILTER_PARAMS = (teamFilterStore.trackedParams ?? []).filter((param) => !TEAMS_NON_FILTER_PARAMS.includes(param));

/**
 * The filters that narrow the teams list: the chips, the "Filters (n)" badges and every Clear read this one list.
 * `urlParams` stand in for the store's while the store has not read the URL yet.
 */
export function useActiveTeamFilters(urlParams?: URLSearchParams) {
  const storeParams = useTeamFilterStore((state) => state.params);
  const params = urlParams ?? storeParams;
  const { onTeamsFiltersChange } = useTeamAnalytics();
  const isDirectoryAdmin = useCurrentUserStore(
    (state) => !!state.currentUser?.rbac?.effectivePermissions?.some((p) => p.code === 'directory.admin.full'),
  );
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
