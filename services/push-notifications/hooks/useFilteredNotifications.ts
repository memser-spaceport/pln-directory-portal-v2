'use client';

import { useMemo } from 'react';
import { useInfiniteQuery, type InfiniteData, type QueryClient } from '@tanstack/react-query';
import Cookies from 'js-cookie';

import { getNotifications } from '@/services/push-notifications.service';
import { PushNotification } from '@/types/push-notifications.types';
import { getParsedValue } from '@/utils/common.utils';

import { UPDATES_SEARCH_MAX_LENGTH } from '../constants';

const FILTERED_NOTIFICATIONS_KEY = 'filtered-notifications';
export const FILTERED_PAGE_SIZE = 20;

interface Options {
  enabled: boolean;
  view: 'all' | 'unread' | 'read';
  search: string;
}

/** The updates of one view and search text, filtered by the API over all updates of the member (LAB-3838). */
export function useFilteredNotifications({ enabled, view, search: rawSearch }: Options) {
  const search = rawSearch.trim().slice(0, UPDATES_SEARCH_MAX_LENGTH);

  const query = useInfiniteQuery({
    queryKey: [FILTERED_NOTIFICATIONS_KEY, view, search],
    enabled,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const page = await getNotifications(getParsedValue(Cookies.get('authToken')), {
        limit: FILTERED_PAGE_SIZE,
        offset: pageParam,
        unreadOnly: view === 'unread',
        readOnly: view === 'read',
        search,
      });
      return { ...page, offset: pageParam };
    },
    getNextPageParam: ({ notifications, offset, total }) => {
      const next = offset + notifications.length;
      return notifications.length > 0 && next < total ? next : undefined;
    },
    // The rows of the last text stay while the next one loads.
    placeholderData: (previous, previousQuery) => (search && previousQuery?.queryKey[2] ? previous : undefined),
  });

  // By id: an update that was read or came in since the first page moves the rows of the next one.
  const notifications = useMemo(() => {
    const byId = new Map<string, PushNotification>();
    for (const row of query.data?.pages.flatMap((page) => page.notifications) ?? []) {
      const id = row.uid ?? row.id;
      if (!byId.has(id)) byId.set(id, { ...row, id });
    }
    return [...byId.values()];
  }, [query.data]);

  // A refresh that runs is finished first: the next page starts after its rows, and asking for it would stop it.
  const fetchNextPage = async () => {
    if (query.isFetching && !query.isFetchingNextPage) await query.refetch({ cancelRefetch: false });
    return query.fetchNextPage();
  };

  const firstPage = query.data?.pages[0];

  return {
    /** False also when an older API answered with the whole list: then its rows are not the ones asked for. */
    isActive: enabled && (!firstPage || !!firstPage.applied),
    notifications,
    total: firstPage?.total ?? 0,
    /** The answer, or the failure, is for this view and text. An empty list that is asked again can be an old answer. */
    isSettled:
      (query.isSuccess && !query.isPlaceholderData && !(query.isFetching && notifications.length === 0)) ||
      (query.isError && !query.isFetching),
    isError: query.isError,
    isFetchNextPageError: query.isFetchNextPageError,
    hasNextPage: query.hasNextPage,
    fetchNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
    refetch: query.refetch,
  };
}

/** Shows one row of the filtered lists as read, or as unread again when it was not saved. */
export function patchFilteredNotificationRead(queryClient: QueryClient, id: string, isRead: boolean) {
  queryClient.setQueriesData<InfiniteData<{ notifications: PushNotification[] }>>(
    { queryKey: [FILTERED_NOTIFICATIONS_KEY] },
    (data) =>
      data && {
        ...data,
        pages: data.pages.map((page) => ({
          ...page,
          notifications: page.notifications.map((n) => ((n.uid ?? n.id) === id ? { ...n, isRead } : n)),
        })),
      },
  );
}

/** After rows were saved as read: they have another place in the filtered lists, so the next page would skip some. */
export function refreshFilteredNotifications(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: [FILTERED_NOTIFICATIONS_KEY] });
}
