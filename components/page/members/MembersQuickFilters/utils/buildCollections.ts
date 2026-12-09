import { MemberCollection, PillKey, PreviewsByKey } from '../types';
import { COLLECTIONS } from '../constants';

interface Input {
  previews: PreviewsByKey;
  hiddenKeys: PillKey[];
}

export function buildCollections(input: Input): MemberCollection[] {
  const { previews, hiddenKeys } = input;

  return COLLECTIONS.filter((collection) => !hiddenKeys.includes(collection.key)).map((collection) => ({
    ...collection,
    total: previews[collection.key]?.total,
    members: previews[collection.key]?.items ?? [],
  }));
}
