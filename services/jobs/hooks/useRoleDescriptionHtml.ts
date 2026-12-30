import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';

import { JobsQueryKey } from '@/services/jobs/constants';
import { fetchJobByUid } from '@/services/jobs/jobs.service';
import type { IJobRole } from '@/types/jobs.types';

const roleDescriptionQuery = (uid: string | undefined) =>
  queryOptions({
    queryKey: [JobsQueryKey.RoleDescription, uid],
    queryFn: async () => {
      const group = await fetchJobByUid(uid as string);
      const found = group?.roles.find((item) => item.uid === uid);
      return { isOpen: Boolean(found), html: found?.descriptionHtml ?? null };
    },
    staleTime: 5 * 60_000,
  });

/**
 * Reads a role's description before its drawer opens, into the cache the drawer reads. One request per role: a cached
 * or running read is not repeated. The drawer joins a running one, so it keeps the retries `prefetchQuery` leaves out.
 */
export function usePrefetchRoleDescription() {
  const queryClient = useQueryClient();
  return (uid: string) => void queryClient.prefetchQuery({ ...roleDescriptionQuery(uid), retry: 3 });
}

/**
 * A role's description: its own `descriptionHtml`, or, for a role from the board's list, which has none
 * (`descriptionOmitted`, LAB-3254), the body fetched by uid. `isError` (the read failed) and `isClosed` (the role
 * has left the board since the list loaded) keep those apart from a role with no description.
 */
export function useRoleDescriptionHtml(role: IJobRole | null | undefined): {
  html: string | null;
  isLoading: boolean;
  isError: boolean;
  isClosed: boolean;
} {
  const uid = role?.uid;
  const omitted = Boolean(role?.descriptionOmitted && uid);

  const query = useQuery({
    ...roleDescriptionQuery(uid),
    enabled: omitted,
    refetchOnWindowFocus: false,
  });

  if (!omitted) return { html: role?.descriptionHtml ?? null, isLoading: false, isError: false, isClosed: false };
  return {
    html: query.data?.html ?? null,
    isLoading: query.isPending,
    isError: query.isLoadingError,
    isClosed: query.data?.isOpen === false,
  };
}
