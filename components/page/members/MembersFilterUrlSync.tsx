'use client';

import { ReactNode, useEffect } from 'react';

import { useMemberAnalytics } from '@/analytics/members.analytics';
import { setFilterAnalyticsCallback } from '@/services/members/store';
import { useFilterStore } from '@/services/members/store';
import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';
import { useMembersListRequest } from '@/services/members/useMembersListRequest';

import { FilterStoreUrlSync } from '@/components/common/filters/FilterStoreUrlSync';
import { FilterHydrationMark } from '@/components/common/filters/FilterHydrationMark';

import { MEMBERS_TRACKED_PARAMS } from './constants';
import { dropUnofferedFilters } from './utils/dropUnofferedFilters';
import { toTrackedParamsKey } from './MembersContentLoader/utils/toTrackedParamsKey';

/** The URL is written, so the server is rendering the list for these params: the loader's skeleton wait starts. */
function onUrlWrite(search: string) {
  useMembersListRequest.getState().setRequestedKey(toTrackedParamsKey(new URLSearchParams(search)));
}

/** The URL changed, so a write still waiting for its list is over: Next drops a pending push on Back. */
function onUrlRead() {
  useMembersListRequest.getState().setRequestedKey(null);
}

interface Props {
  children: ReactNode;
  /** Shown in the rail's place until the URL is read (the server HTML). */
  fallback?: ReactNode;
  debounceTime?: number;
}

export function MembersFilterUrlSync({ children, fallback, debounceTime = 700 }: Props) {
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
      normalizeParams={dropUnofferedFilters}
      onUrlWrite={onUrlWrite}
      onUrlRead={onUrlRead}
      fallback={fallback}
    >
      <FilterHydrationMark store={useMembersFilterHydration} />
      {children}
    </FilterStoreUrlSync>
  );
}
