import { useQuery } from '@tanstack/react-query';

import { MembersQueryKeys } from '@/services/members/constants';
import { customFetch } from '@/utils/fetch-wrapper';
import { hasSession } from '@/utils/third-party.helper';

import { MembersPreview, MembersSearchMember } from '../types';
import { toPreviewMember } from '../utils/toPreviewMember';

interface Input {
  query: string | undefined;
  limit: number;
  /** The API sort, as the list sends it, so a card's first members are the ones "See all" shows first. */
  sort: string;
}

export function useGetMembersPreview(input: Input) {
  const { query, limit, sort } = input;

  return useQuery<MembersPreview>({
    queryKey: [MembersQueryKeys.GET_MEMBERS_PREVIEW, query, limit, sort],
    queryFn: () => fetchPreview({ query: query ?? '', limit, sort }),
    enabled: query !== undefined,
    staleTime: 1000 * 60 * 5,
  });
}

// Straight from the browser, not through the list's server action: client calls to server actions run one at a time.
// With no session it sends no token, as the list does: `customFetch` with a token signs out a viewer without one.
async function fetchPreview(input: Input & { query: string }): Promise<MembersPreview> {
  const { query, limit, sort } = input;
  const res = await customFetch(
    `${process.env.DIRECTORY_API_URL}/v1/members-search?page=1&limit=${limit}&sort=${sort}&${query}`,
    {},
    hasSession(),
  );

  if (!res?.ok) {
    throw new Error('Failed to fetch members');
  }

  const data: { members?: MembersSearchMember[]; total?: number } = await res.json();

  return { items: (data.members ?? []).map(toPreviewMember), total: data.total ?? 0 };
}
