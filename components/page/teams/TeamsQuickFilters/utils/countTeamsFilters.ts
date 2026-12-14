import type { FilterStoreHook } from '@/services/filters/types';
import { useTeamFilterStore } from '@/services/teams';

import { TEAMS_NON_FILTER_PARAMS } from '../constants';

const teamFilterStore: FilterStoreHook = useTeamFilterStore;

/** Filters applied to the teams list, counted as the rail counts them but without the Following tab. */
export function countTeamsFilters(params: URLSearchParams): number {
  const trackedParams = teamFilterStore.trackedParams ?? [];

  return trackedParams.filter((key) => {
    const value = params.get(key)?.trim();
    return !TEAMS_NON_FILTER_PARAMS.includes(key) && !!value && value !== 'false';
  }).length;
}
