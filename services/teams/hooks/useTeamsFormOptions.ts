import { useQuery } from '@tanstack/react-query';
import { getTeamsFormOptions } from '@/services/registration.service';
import { TeamsQueryKeys } from '@/services/teams/constants';

async function fetcher() {
  return getTeamsFormOptions();
}

/** The six option lists of the team forms. Pass `enabled: false` for a viewer who can't open such a form. */
export function useTeamsFormOptions({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: [TeamsQueryKeys.GET_TEAMS_FORM_OPTIONS],
    queryFn: fetcher,
    enabled,
  });
}
