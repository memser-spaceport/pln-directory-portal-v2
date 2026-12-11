import { toTeamsApiSort } from '@/services/teams/utils/toTeamsApiSort';
import { COLLECTION_PREVIEW_LIMIT, COUNT_ONLY_LIMIT } from '@/components/page/DirectoryCollections/constants';

import { PILL_PARAMS } from '../constants';
import { toTeamsSearchQuery } from '../utils/toTeamsSearchQuery';
import { useGetTeamsPreview } from './useGetTeamsPreview';

/** One viewer-scoped teams-search per pill, in the page's sort: the cards' first teams and every pill's count. */
export function useCollectionPreviews(urlSort: string | null) {
  const sort = toTeamsApiSort(urlSort);
  const startups = useGetTeamsPreview({
    query: toTeamsSearchQuery(PILL_PARAMS.startups),
    limit: COLLECTION_PREVIEW_LIMIT,
    sort,
  });
  const funds = useGetTeamsPreview({
    query: toTeamsSearchQuery(PILL_PARAMS.funds),
    limit: COLLECTION_PREVIEW_LIMIT,
    sort,
  });
  const research = useGetTeamsPreview({
    query: toTeamsSearchQuery(PILL_PARAMS.research),
    limit: COLLECTION_PREVIEW_LIMIT,
    sort,
  });
  // Only its count shows, and the count is the same in every order: a fixed sort keeps it cached across sort changes.
  const recent = useGetTeamsPreview({
    query: toTeamsSearchQuery(PILL_PARAMS.recent),
    limit: COUNT_ONLY_LIMIT,
    sort: toTeamsApiSort(null),
  });

  return {
    previews: { startups: startups.data, funds: funds.data, research: research.data, recent: recent.data },
    loading: {
      startups: isPreviewLoading(startups),
      funds: isPreviewLoading(funds),
      research: isPreviewLoading(research),
    },
  };
}

function isPreviewLoading(query: { data?: unknown; isError?: boolean }) {
  return query.data === undefined && !query.isError;
}
