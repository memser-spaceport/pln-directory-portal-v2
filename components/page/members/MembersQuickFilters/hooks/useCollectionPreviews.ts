import { PillParamsByKey, PreviewsByKey } from '../types';
import { COLLECTION_PREVIEW_LIMIT, COUNT_ONLY_LIMIT } from '../constants';
import { toMembersSearchQuery } from '../utils/toMembersSearchQuery';
import { useGetMembersPreview } from './useGetMembersPreview';

/** One viewer-scoped members-search per pill: the cards' first members and every pill's count. */
export function useCollectionPreviews(pillParamsByKey: PillParamsByKey): PreviewsByKey {
  const founders = useGetMembersPreview({
    query: toMembersSearchQuery(pillParamsByKey.founders),
    limit: COLLECTION_PREVIEW_LIMIT,
  });
  const investors = useGetMembersPreview({
    query: toMembersSearchQuery(pillParamsByKey.investors),
    limit: COLLECTION_PREVIEW_LIMIT,
  });
  const researchers = useGetMembersPreview({
    query: toMembersSearchQuery(pillParamsByKey.researchers),
    limit: COLLECTION_PREVIEW_LIMIT,
  });
  const recent = useGetMembersPreview({ query: toMembersSearchQuery(pillParamsByKey.recent), limit: COUNT_ONLY_LIMIT });

  return { founders: founders.data, investors: investors.data, researchers: researchers.data, recent: recent.data };
}
