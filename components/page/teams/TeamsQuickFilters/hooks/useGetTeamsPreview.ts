import { useQuery } from '@tanstack/react-query';

import { CollectionPreview } from '@/components/page/DirectoryCollections/types';
import { TeamsQueryKeys } from '@/services/teams/constants';
import { customFetch } from '@/utils/fetch-wrapper';
import { hasSession } from '@/utils/third-party.helper';

import { TeamsSearchTeam } from '../types';
import { toCollectionEntry } from '../utils/toCollectionEntry';

interface Input {
  query: string;
  limit: number;
  /** The API sort, as the list sends it, so a card's first teams are the ones "See all" shows first. */
  sort: string | undefined;
  enabled?: boolean;
}

export function useGetTeamsPreview(input: Input) {
  const { query, limit, sort, enabled } = input;

  return useQuery<CollectionPreview>({
    queryKey: [TeamsQueryKeys.GET_TEAMS_PREVIEW, query, limit, sort],
    queryFn: () => fetchPreview(input),
    staleTime: 1000 * 60 * 5,
    enabled,
  });
}

// Straight from the browser, not through the list's server action: client calls to server actions run one at a time.
// With no session it sends no token, as the list does: `customFetch` with a token signs out a viewer without one.
async function fetchPreview(input: Input): Promise<CollectionPreview> {
  const { query, limit, sort } = input;
  const sortParam = sort ? `&sort=${sort}` : '';
  const res = await customFetch(
    `${process.env.DIRECTORY_API_URL}/v1/teams-search?page=1&limit=${limit}${sortParam}&${query}`,
    {},
    hasSession(),
  );

  if (!res?.ok) {
    throw new Error('Failed to fetch teams');
  }

  const data: { teams?: TeamsSearchTeam[]; total?: number } = await res.json();

  return { entries: (data.teams ?? []).map(toCollectionEntry), total: data.total ?? 0 };
}
