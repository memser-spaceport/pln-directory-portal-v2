import { useEffect } from 'react';
import { toast } from '@/components/core/ToastContainer';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';

import { MembersListQueryParams } from '@/services/members/types';
import { MembersQueryKeys, MEMBERS_SEARCH_QS_OPTIONS } from '@/services/members/constants';
import { toMembersApiSort } from '@/services/members/utils/toMembersApiSort';
import { uniqueMembersById } from '@/services/members/utils/uniqueMembersById';
import { IMember, IMemberListOptions } from '@/types/members.types';
import { getMemberListForQuery } from '@/app/actions/members.actions';
import { getCookiesFromClient } from '@/utils/third-party.helper';
import { ITEMS_PER_PAGE, TOAST_MESSAGES } from '@/utils/constants';
import qs from 'qs';

async function infiniteFetcher(searchParams: MembersListQueryParams['searchParams'], page: number) {
  const { authToken } = getCookiesFromClient();

  const invType = searchParams.investorType?.split('|') || [];

  if (invType.length > 0) {
    invType.push('ANGEL_AND_FUND');
  }

  // When any investor type is selected, set isInvestor to true
  const isInvestor = invType.length > 0 ? 'true' : searchParams.isInvestor;

  const query = qs.stringify(
    {
      ...searchParams,
      isInvestor,
      roles: searchParams.roles?.split('|'),
      topics: searchParams.topics?.split('|') || '',
      investorType: invType,
      sort: toMembersApiSort(searchParams.sort),
      investmentFocus: searchParams.investmentFocus?.split('|').filter(Boolean),
    },
    MEMBERS_SEARCH_QS_OPTIONS,
  );

  return await getMemberListForQuery(query, page, ITEMS_PER_PAGE, authToken);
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

  const items: IMember[] = uniqueMembersById(data?.pages?.flatMap((page) => page.items) ?? []);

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
