import { IMember } from '@/types/members.types';

/** Impact order is recomputed for each page, so a member can move between pages; the first copy stays. */
export function uniqueMembersById(members: IMember[]): IMember[] {
  const seen = new Set<string>();

  return members.filter((member) => {
    if (seen.has(member.id)) {
      return false;
    }
    seen.add(member.id);
    return true;
  });
}
