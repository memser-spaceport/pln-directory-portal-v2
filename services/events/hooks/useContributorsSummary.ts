import { useQuery } from '@tanstack/react-query';

import { EventsQueryKeys } from '@/services/events/constants';
import type { ContributorsSummary } from '@/services/events/contributors.types';

const FIVE_MINUTES_MS = 5 * 60_000;

async function fetchContributorsSummary(): Promise<ContributorsSummary> {
  const response = await fetch('/api/events/contributors');
  if (!response.ok) throw new Error(`Contributors responded with ${response.status}`);
  return response.json();
}

/**
 * The All Events "Event contributors" tiles (LAB-3646). Asked for after the page has loaded, so the page's own HTML
 * never waits for it. Mounted only with the List view, never in the embed. The header's lede (LAB-3654) reads the same
 * query when the server's counts did not come in time, so the two share one request and always agree.
 */
export function useContributorsSummary({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: [EventsQueryKeys.CONTRIBUTORS_SUMMARY],
    queryFn: fetchContributorsSummary,
    enabled,
    staleTime: FIVE_MINUTES_MS,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}
