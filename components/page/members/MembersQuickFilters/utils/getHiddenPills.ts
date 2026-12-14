import { isRecentPillHidden } from '@/components/page/DirectoryCollections/utils/isRecentPillHidden';

import { MembersPreview, PillKey } from '../types';

interface Input {
  previews: Partial<Record<PillKey, MembersPreview>>;
}

/** A group with no members is hidden. New this month also stays hidden while its count is unknown or under 10. */
export function getHiddenPills(input: Input): PillKey[] {
  const { previews } = input;

  const hidden: [PillKey, boolean][] = [
    ['founders', previews.founders?.total === 0],
    ['investors', previews.investors?.total === 0],
    ['researchers', previews.researchers?.total === 0],
    ['plStaff', previews.plStaff?.total === 0],
    ['recent', isRecentPillHidden(previews.recent)],
  ];

  return hidden.filter(([, isHidden]) => isHidden).map(([key]) => key);
}
