import { useQuery } from '@tanstack/react-query';
import { MembersQueryKeys } from '@/services/members/constants';
import { getMembersWithRoles } from '@/services/members.service';

async function fetcher() {
  return getMembersWithRoles();
}

/** Every member of the directory, over 1 MB. Pass `enabled: false` for a viewer who can't open the form that needs it. */
export function useAllMembers({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: [MembersQueryKeys.GET_ALL_MEMBERS],
    queryFn: fetcher,
    enabled,
  });
}
