import { DirectoryCollection } from '@/components/page/DirectoryCollections/types';

import { CollectionKey, PreviewsByKey } from '../types';
import { COLLECTIONS } from '../constants';

export function buildCollections(
  previews: PreviewsByKey,
  loading: Partial<Record<CollectionKey, boolean>>,
): DirectoryCollection<CollectionKey>[] {
  return COLLECTIONS.map((collection) => ({
    ...collection,
    total: previews[collection.key]?.total,
    entries: previews[collection.key]?.entries ?? [],
    isLoading: loading[collection.key] ?? false,
    isSquare: true,
  }));
}
