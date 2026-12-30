import { useEffect } from 'react';
import { toast } from '@/components/core/ToastContainer';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';

import { MembersListQueryParams } from '@/services/members/types';
import { MembersQueryKeys } from '@/services/members/constants';
import { toMembersListQuery } from '@/services/members/utils/toMembersListQuery';
import { IMember, IMemberListOptions } from '@/types/members.types';
import { getMemberListForQuery } from '@/app/actions/members.actions';
import { getCookiesFromClient } from '@/utils/third-party.helper';
import { ITEMS_PER_PAGE, TOAST_MESSAGES } from '@/utils/constants';

async function infiniteFetcher(searchParams: MembersListQueryParams['searchParams'], page: number) {
  const { authToken } = getCookiesFromClient();

  return await getMemberListForQuery(toMembersListQuery(searchParams), page, ITEMS_PER_PAGE, authToken);
}

type QueryData = {
  total?: undefined;
  items?: undefined;
};

export function useInfiniteMembersList(
  queryParams: MembersListQueryParams,
  {
    initialData,
  }: {
    initialData: QueryData;
  },
) {
  const {
    isRefetching,
    data,
    error,
    isError,
    fetchNextPage,
    hasNextPage,
    isLoading,
    isFetchingNextPage,
    status,
    refetch,
  } = useInfiniteQuery({
    queryKey: [MembersQueryKeys.GET_MEMBERS_LIST, queryParams.searchParams],
    initialPageParam: 1,
    queryFn: async ({ pageParam = 1 }) => {
      return infiniteFetcher(queryParams.searchParams, pageParam);
    },
    getNextPageParam: (data, allPages, lastPageParam) => {
      return data?.items?.length < ITEMS_PER_PAGE ? undefined : lastPageParam + 1;
    },
    initialData: {
      pages: [{ items: initialData.items, total: initialData.total }],
      pageParams: [1],
    },
    refetchOnMount: 'always',
    staleTime: 0,
  });

  useEffect(() => {
    if (isError && error) {
      toast.error(TOAST_MESSAGES.SOMETHING_WENT_WRONG);
    }
  }, [error, isError]);

  const items: IMember[] = data?.pages?.flatMap((page) => page.items) ?? [];

  return {
    data: items,
    error,
    fetchNextPage,
    hasNextPage,
    isLoading,
    isFetchingNextPage,
    status,
    refetch,
    isRefetching,
  };
}
