import { JOB_ASPIRANT_POLICY_CODE } from '@/services/jobs/job-board-viewer';
import type { IMember } from '@/types/members.types';
import { memberSkillTitles } from '@/utils/member/memberSkillTags';

/**
 * Whether this member is a Job Aspirant to the Candidates page, listed right now or not. Reads the policy itself, not
 * `isJobAspirant`: its sign-up source fallback also matches people without the policy, and the page never lists them.
 */
export const hasJobAspirantPolicy = (member: Pick<IMember, 'rbac'>): boolean =>
  Boolean(member.rbac?.policies?.some((policy) => policy.code === JOB_ASPIRANT_POLICY_CODE));

/**
 * Whether the Candidates page lists this member: the frontend twin of `eligibleAspirantWhere` in the backend's
 * `candidate-pool.logic.ts`. A Job Aspirant awaiting approval IS listed; a rejected one, and one who is not looking,
 * is not.
 */
export const isListedOnCandidates = (member: Pick<IMember, 'rbac' | 'jobSearchStatus'>): boolean =>
  hasJobAspirantPolicy(member) && member.rbac?.status !== 'REJECTED' && member.jobSearchStatus !== 'not-looking';

/** The parts of the member's Candidates row that the notice previews, built the way the backend builds the row. */
export function candidateRowPreview(
  member: Pick<IMember, 'name' | 'role' | 'location' | 'profile' | 'skills' | 'customSkills'>,
) {
  const seen = new Set<string>();
  const skills = memberSkillTitles(member)
    .map((title) => title.trim())
    .filter((title) => {
      const key = title.toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  const location = [member.location?.city?.trim(), member.location?.country?.trim()].filter(Boolean).join(', ');

  return { name: member.name, imageUrl: member.profile || null, role: member.role?.trim() ?? '', location, skills };
}

/** The one line that names what is missing. `hasCv` is `undefined` while unknown: then it says nothing about the CV. */
export function candidatesVisibilityTip(args: { hasCv: boolean | undefined; hasSkills: boolean }): string | null {
  if (args.hasCv === false) {
    return args.hasSkills
      ? 'Add your CV below: founders can read it from your row.'
      : 'Add your CV and skills below: founders filter by skills and read your CV.';
  }
  return args.hasSkills ? null : 'Add your skills below: founders filter by skills.';
}
