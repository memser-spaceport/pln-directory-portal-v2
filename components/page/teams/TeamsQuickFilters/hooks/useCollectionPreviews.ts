import { toTeamsApiSort } from '@/services/teams/utils/toTeamsApiSort';
import { COLLECTION_PREVIEW_LIMIT } from '@/components/page/DirectoryCollections/constants';

import { PILL_PARAMS } from '../constants';
import { toTeamsSearchQuery } from '../utils/toTeamsSearchQuery';
import { useGetRecentTeamsPreview } from './useGetRecentTeamsPreview';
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
  const recent = useGetRecentTeamsPreview();

  return {
    previews: { startups: startups.data, funds: funds.data, research: research.data, recent: recent.data },
    loading: {
      startups: isPreviewLoading(startups),
      funds: isPreviewLoading(funds),
      research: isPreviewLoading(research),
      recent: isPreviewLoading(recent),
    },
  };
}

function isPreviewLoading(query: { data?: unknown; isError?: boolean }) {
  return query.data === undefined && !query.isError;
}
