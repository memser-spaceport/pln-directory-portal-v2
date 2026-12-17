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
 * never waits for it. Mounted only with the List view, never in the embed.
 */
export function useContributorsSummary() {
  return useQuery({
    queryKey: [EventsQueryKeys.CONTRIBUTORS_SUMMARY],
    queryFn: fetchContributorsSummary,
    staleTime: FIVE_MINUTES_MS,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}
