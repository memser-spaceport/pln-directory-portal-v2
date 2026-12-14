import { toMembersApiSort } from '@/services/members/utils/toMembersApiSort';
import { COLLECTION_PREVIEW_LIMIT, COUNT_ONLY_LIMIT } from '@/components/page/DirectoryCollections/constants';

import { PillParamsByKey } from '../types';
import { toMembersSearchQuery } from '../utils/toMembersSearchQuery';
import { useGetMembersPreview } from './useGetMembersPreview';

/** One viewer-scoped members-search per pill, in the page's sort: the cards' first members and every pill's count. */
export function useCollectionPreviews(pillParamsByKey: PillParamsByKey, urlSort: string | null) {
  const sort = toMembersApiSort(urlSort);
  const founders = useGetMembersPreview({
    query: toMembersSearchQuery(pillParamsByKey.founders),
    limit: COLLECTION_PREVIEW_LIMIT,
    sort,
  });
  const investors = useGetMembersPreview({
    query: toMembersSearchQuery(pillParamsByKey.investors),
    limit: COLLECTION_PREVIEW_LIMIT,
    sort,
  });
  const researchers = useGetMembersPreview({
    query: toMembersSearchQuery(pillParamsByKey.researchers),
    limit: COLLECTION_PREVIEW_LIMIT,
    sort,
  });
  const plStaff = useGetMembersPreview({
    query: toMembersSearchQuery(pillParamsByKey.plStaff),
    limit: COLLECTION_PREVIEW_LIMIT,
    sort,
  });
  // Only its count shows, and the count is the same in every order: a fixed sort keeps it cached across sort changes.
  const recent = useGetMembersPreview({
    query: toMembersSearchQuery(pillParamsByKey.recent),
    limit: COUNT_ONLY_LIMIT,
    sort: toMembersApiSort(null),
  });

  return {
    previews: {
      founders: founders.data,
      investors: investors.data,
      researchers: researchers.data,
      plStaff: plStaff.data,
      recent: recent.data,
    },
    loading: {
      founders: isPreviewLoading(founders),
      investors: isPreviewLoading(investors),
      researchers: isPreviewLoading(researchers),
      plStaff: isPreviewLoading(plStaff),
    },
  };
}

function isPreviewLoading(query: { data?: unknown; isError?: boolean }) {
  return query.data === undefined && !query.isError;
}
