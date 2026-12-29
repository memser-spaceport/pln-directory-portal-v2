import { toTeamsApiSort } from '@/services/teams/utils/toTeamsApiSort';
import { COUNT_ONLY_LIMIT } from '@/components/page/DirectoryCollections/constants';

import { PILL_PARAMS } from '../constants';
import { toTeamsSearchQuery } from '../utils/toTeamsSearchQuery';
import { useGetTeamsPreview } from './useGetTeamsPreview';

/** The count behind New this month: the same in every order, so a fixed sort keeps it cached across sort changes. */
export function useGetRecentTeamsPreview(input: { enabled: boolean } = { enabled: true }) {
  return useGetTeamsPreview({
    query: toTeamsSearchQuery(PILL_PARAMS.recent),
    limit: COUNT_ONLY_LIMIT,
    sort: toTeamsApiSort(null),
    enabled: input.enabled,
  });
}
