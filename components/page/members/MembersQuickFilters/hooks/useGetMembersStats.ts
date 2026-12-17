import { useQuery } from '@tanstack/react-query';

import { MembersQueryKeys } from '@/services/members/constants';
import { customFetch } from '@/utils/fetch-wrapper';
import { hasSession } from '@/utils/third-party.helper';

import { MembersStats } from '../types';

export function useGetMembersStats(query: string | undefined) {
  return useQuery<MembersStats>({
    queryKey: [MembersQueryKeys.GET_MEMBERS_STATS, query],
    queryFn: () => fetchStats(query ?? ''),
    enabled: query !== undefined,
    staleTime: 1000 * 60 * 5,
    // The figures sit in placeholders while a retry waits; one retry keeps a failure short.
    retry: 1,
  });
}

// As the previews: from the browser, with the viewer's token only when there is a session.
async function fetchStats(query: string): Promise<MembersStats> {
  const res = await customFetch(`${process.env.DIRECTORY_API_URL}/v1/members-search/stats?${query}`, {}, hasSession());

  if (!res?.ok) {
    throw new Error('Failed to fetch members stats');
  }

  return res.json();
}
