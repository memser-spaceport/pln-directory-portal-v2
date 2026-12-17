import { isRecentPillHidden } from '@/components/page/DirectoryCollections/utils/isRecentPillHidden';

import { MembersPreview, PillKey } from '../types';
import { MEMBERS_RECENT_MIN_TOTAL } from '../constants';

interface Input {
  previews: Partial<Record<PillKey, MembersPreview>>;
}

/** A group with no members is hidden. New this month also stays hidden while its count is unknown or under 2. */
export function getHiddenPills(input: Input): PillKey[] {
  const { previews } = input;

  const hidden: [PillKey, boolean][] = [
    ['founders', previews.founders?.total === 0],
    ['investors', previews.investors?.total === 0],
    ['researchers', previews.researchers?.total === 0],
    ['recent', isRecentPillHidden(previews.recent, MEMBERS_RECENT_MIN_TOTAL)],
  ];

  return hidden.filter(([, isHidden]) => isHidden).map(([key]) => key);
}
