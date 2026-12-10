import { DirectoryCollection } from '@/components/page/DirectoryCollections/types';

import { CollectionKey, PillKey, PreviewsByKey } from '../types';
import { COLLECTIONS } from '../constants';
import { toCollectionEntry } from './toCollectionEntry';

interface Input {
  previews: PreviewsByKey;
  hiddenKeys: PillKey[];
}

export function buildCollections(input: Input): DirectoryCollection<CollectionKey>[] {
  const { previews, hiddenKeys } = input;

  return COLLECTIONS.filter((collection) => !hiddenKeys.includes(collection.key)).map((collection) => ({
    ...collection,
    total: previews[collection.key]?.total,
    entries: (previews[collection.key]?.items ?? []).map(toCollectionEntry),
  }));
}
