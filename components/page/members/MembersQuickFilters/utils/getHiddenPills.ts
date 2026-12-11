import { isRecentPillHidden } from '@/components/page/DirectoryCollections/utils/isRecentPillHidden';

import { MembersPreview, PillKey } from '../types';

interface RolesResult {
  data?: string[];
  isError: boolean;
}

interface Input {
  founderRoles: RolesResult;
  researchRoles: RolesResult;
  recent: MembersPreview | undefined;
}

export function getHiddenPills(input: Input): PillKey[] {
  const { founderRoles, researchRoles, recent } = input;

  const hidden: [PillKey, boolean][] = [
    ['founders', hasNoRoles(founderRoles)],
    ['researchers', hasNoRoles(researchRoles)],
    ['recent', isRecentPillHidden(recent)],
  ];

  return hidden.filter(([, isHidden]) => isHidden).map(([key]) => key);
}

/** A role pill whose roles failed to load or match nothing has no set to show, so it and its card go. */
function hasNoRoles(roles: RolesResult): boolean {
  return roles.isError || roles.data?.length === 0;
}
