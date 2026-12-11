import { useQuery } from '@tanstack/react-query';

import { TeamsQueryKeys } from '@/services/teams/constants';
import { customFetch } from '@/utils/fetch-wrapper';
import { hasSession } from '@/utils/third-party.helper';

import { TeamsStats } from '../types';

export function useGetTeamsStats(query: string | undefined) {
  return useQuery<TeamsStats>({
    queryKey: [TeamsQueryKeys.GET_TEAMS_STATS, query],
    queryFn: () => fetchStats(query ?? ''),
    enabled: query !== undefined,
    staleTime: 1000 * 60 * 5,
    // The figures sit in placeholders while a retry waits; one retry keeps a failure short.
    retry: 1,
  });
}

// As the previews: from the browser, with the viewer's token only when there is a session.
async function fetchStats(query: string): Promise<TeamsStats> {
  const res = await customFetch(`${process.env.DIRECTORY_API_URL}/v1/teams-search/stats?${query}`, {}, hasSession());

  if (!res?.ok) {
    throw new Error('Failed to fetch teams stats');
  }

  return res.json();
}
