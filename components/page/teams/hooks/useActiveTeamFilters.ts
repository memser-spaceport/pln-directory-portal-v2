import { useMemo } from 'react';

import { useTeamAnalytics } from '@/analytics/teams.analytics';
import { useCurrentUserStore } from '@/services/auth/store';
import { type ActiveFilter, clearActiveFilters, removeActiveFilter } from '@/services/filters/activeFilters';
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
  const { params: storeParams, setAllParams } = useTeamFilterStore();
  const params = urlParams ?? storeParams;
  const { onTeamsFiltersChange } = useTeamAnalytics();
  const isDirectoryAdmin = useCurrentUserStore(
    (state) => !!state.currentUser?.rbac?.effectivePermissions?.some((p) => p.code === 'directory.admin.full'),
  );
  const filters = useMemo(() => getActiveTeamFilters(params, { isDirectoryAdmin }), [params, isDirectoryAdmin]);

  // From the store's params, not this render's: two quick presses must both hold.
  const change = (toNext: (params: URLSearchParams) => URLSearchParams) => {
    const next = toNext(useTeamFilterStore.getState().params);
    setAllParams(next);
    onTeamsFiltersChange(next);
  };

  return {
    filters,
    remove: (filter: ActiveFilter) => change((current) => removeActiveFilter(current, filter)),
    /** Keeps sort and the Following tab. Takes the filter params that change nothing now, too: one could start to. */
    clear: () =>
      change((current) => {
        const next = clearActiveFilters(current, filters);
        FILTER_PARAMS.forEach((param) => next.delete(param));
        return next;
      }),
  };
}
