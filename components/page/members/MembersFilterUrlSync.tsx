'use client';

import { ReactNode, useEffect } from 'react';

import { useMemberAnalytics } from '@/analytics/members.analytics';
import { setFilterAnalyticsCallback } from '@/services/members/store';
import { useFilterStore } from '@/services/members/store';
import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';

import { FilterStoreUrlSync } from '@/components/common/filters/FilterStoreUrlSync';
import { FilterHydrationMark } from '@/components/common/filters/FilterHydrationMark';

import { MEMBERS_TRACKED_PARAMS } from './constants';

interface Props {
  children: ReactNode;
  debounceTime?: number;
}

export function MembersFilterUrlSync({ children, debounceTime = 700 }: Props) {
  const { onMembersFiltersChange } = useMemberAnalytics();

  useEffect(() => {
    setFilterAnalyticsCallback(onMembersFiltersChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <FilterStoreUrlSync
      store={useFilterStore}
      trackedParams={MEMBERS_TRACKED_PARAMS}
      debounceTime={debounceTime}
      refreshOnClear
    >
      <FilterHydrationMark store={useMembersFilterHydration} />
      {children}
    </FilterStoreUrlSync>
  );
}
