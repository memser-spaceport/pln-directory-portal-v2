'use client';

import { ReactNode, useEffect, useRef } from 'react';

import { triggerLoader } from '@/utils/common.utils';
import { useFilterStore } from '@/services/members/store';
import { useMembersListRequest } from '@/services/members/useMembersListRequest';
import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';
import {
  FILTER_RESULTS_SKELETON_DELAY_MS,
  FilterResults,
  FilterResultsLoadProvider,
} from '@/components/common/filters/FilterResultsLoader';

import { useIsMembersListStale } from './hooks/useIsMembersListStale';
import { toTrackedParamsKey } from './utils/toTrackedParamsKey';

/**
 * How long the server may take to render the requested list, with the old results dimmed, before the panel skeleton
 * takes their place (LAB-3650). Counted from the URL write, which comes 700 ms after a filter change (the URL sync's
 * debounce), not from the change itself. The shared value for Members, Teams and Projects (LAB-3653).
 */
export const MEMBERS_SKELETON_DELAY_MS = FILTER_RESULTS_SKELETON_DELAY_MS;

interface Props {
  /** The URL params the server rendered the list for. */
  listSearchParams: Record<string, string>;
  children: ReactNode;
}

/**
 * The loading state of the members list, for `MembersListResults` below it. From a filter change until its list
 * arrives, the old results stay and dim; the skeleton replaces them only when the server takes longer than
 * `MEMBERS_SKELETON_DELAY_MS` after the URL write. The toolbar, search, pills and mobile filter bar never hide, so
 * focus and typing survive a slow load.
 */
export function MembersContentLoader(props: Props) {
  const { listSearchParams, children } = props;

  const isStale = useIsMembersListStale(listSearchParams);
  const storeKey = useFilterStore((state) => toTrackedParamsKey(state.params));
  const requestedKey = useMembersListRequest((state) => state.requestedKey);
  const setRequestedKey = useMembersListRequest((state) => state.setRequestedKey);
  // The server is rendering the filters on screen: the URL sync has written them.
  const isRequested = isStale && requestedKey === storeKey;

  useEffect(() => {
    triggerLoader(isStale);
  }, [isStale]);

  // Forget a request once its list has arrived, and on the first hydrated run when the list already matches (an old key
  // from a remount or demo-day): kept, a later pick of the same filters would count as written at the click. A match
  // with the filters on screen is not enough: a push for other filters, or the hydration's own write, is still on its way.
  const isHydrated = useMembersFilterHydration((state) => state.isHydrated);
  const listKey = toTrackedParamsKey(new URLSearchParams(listSearchParams));
  const checkedOnMount = useRef(false);
  useEffect(() => {
    if (!isHydrated) return;
    const isFirstCheck = !checkedOnMount.current;
    checkedOnMount.current = true;
    if (requestedKey !== null && (requestedKey === listKey || (isFirstCheck && !isStale))) {
      setRequestedKey(null);
    }
  }, [isHydrated, isStale, requestedKey, listKey, setRequestedKey]);

  // The skeleton wait is timed from the URL write of the filters on screen; a newer change waits for its own write.
  return (
    <FilterResultsLoadProvider isStale={isStale} requestKey={isRequested ? requestedKey : null}>
      {children}
    </FilterResultsLoadProvider>
  );
}

/**
 * The part of the members list that dims while new results load, and that the skeleton replaces when they are slow: the
 * cards and the empty state (the shared `FilterResults`, LAB-3653). The members card grid passes tiles in its own grid as
 * `skeleton`; the panel skeleton by default.
 */
export const MembersListResults = FilterResults;
