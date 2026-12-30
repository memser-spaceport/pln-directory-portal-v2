import { useQuery } from '@tanstack/react-query';

import { JobsQueryKey } from '@/services/jobs/constants';
import { fetchJobByUid } from '@/services/jobs/jobs.service';
import type { IJobRole } from '@/types/jobs.types';

/**
 * A role's description: its own `descriptionHtml`, or, for a role from the board's list, which has none
 * (`descriptionOmitted`, LAB-3254), the body fetched by uid. `isError` keeps a failed read apart from a role with no
 * description.
 */
export function useRoleDescriptionHtml(role: IJobRole | null | undefined): {
  html: string | null;
  isLoading: boolean;
  isError: boolean;
} {
  const uid = role?.uid;
  const omitted = Boolean(role?.descriptionOmitted && uid);

  const query = useQuery({
    queryKey: [JobsQueryKey.RoleDescription, uid],
    queryFn: async () => {
      const group = await fetchJobByUid(uid as string);
      return group?.roles.find((item) => item.uid === uid)?.descriptionHtml ?? null;
    },
    enabled: omitted,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });

  if (!omitted) return { html: role?.descriptionHtml ?? null, isLoading: false, isError: false };
  const html = typeof query.data === 'string' ? query.data : null;
  return { html, isLoading: query.isPending, isError: query.isLoadingError };
}
