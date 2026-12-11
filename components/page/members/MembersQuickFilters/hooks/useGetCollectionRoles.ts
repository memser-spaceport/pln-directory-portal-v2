import { useQuery } from '@tanstack/react-query';

import { MembersQueryKeys } from '@/services/members/constants';
import { customFetch } from '@/utils/fetch-wrapper';

import { ROLES_LIMIT } from '../constants';

export function useGetCollectionRoles(query: string) {
  return useQuery<string[]>({
    queryKey: [MembersQueryKeys.GET_COLLECTION_ROLES, query],
    queryFn: () => fetchRoles(query),
    staleTime: 1000 * 60 * 60,
  });
}

async function fetchRoles(query: string): Promise<string[]> {
  const params = new URLSearchParams({ q: query, limit: String(ROLES_LIMIT) });
  const res = await customFetch(
    `${process.env.DIRECTORY_API_URL}/v1/members/autocomplete/roles?${params.toString()}`,
    {},
    false,
  );

  if (!res?.ok) {
    throw new Error('Failed to fetch roles');
  }

  const data: { results: { role: string }[] } = await res.json();

  return data.results.map((item) => item.role);
}
