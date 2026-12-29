import { useMemo } from 'react';

import { useMemberAnalytics } from '@/analytics/members.analytics';
import { createFilterActions } from '@/services/filters/createFilterActions';
import { useFilterStore } from '@/services/members/store';

import { MEMBERS_NON_FILTER_PARAMS, MEMBERS_TRACKED_PARAMS } from '../constants';
import { dropUnofferedFilters } from '../utils/dropUnofferedFilters';
import { getActiveMemberFilters } from '../utils/getActiveMemberFilters';

const FILTER_PARAMS = MEMBERS_TRACKED_PARAMS.filter((param) => !MEMBERS_NON_FILTER_PARAMS.includes(param));

/**
 * The filters that narrow the members list: the chips, the "Filters (n)" badges and every Clear read this one list.
 * `urlParams` stand in for the store's while the store has not read the URL yet.
 */
export function useActiveMemberFilters(urlParams?: URLSearchParams) {
  const storeParams = useFilterStore((state) => state.params);
  const params = urlParams ?? storeParams;
  const { onMembersFiltersChange } = useMemberAnalytics();
  const filters = useMemo(() => getActiveMemberFilters(params), [params]);

  return {
    filters,
    ...createFilterActions({
      store: useFilterStore,
      filters,
      filterParams: FILTER_PARAMS,
      // Without its collection, a filter only that collection's rail offers would be left with no control.
      normalize: dropUnofferedFilters,
      onChange: onMembersFiltersChange,
    }),
  };
}
