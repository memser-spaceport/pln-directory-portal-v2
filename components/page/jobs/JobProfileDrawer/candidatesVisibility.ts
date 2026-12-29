import { JOB_ASPIRANT_POLICY_CODE } from '@/services/jobs/job-board-viewer';
import type { IMember } from '@/types/members.types';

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

/**
 * What a listed Job Aspirant is told about the Candidates page (LAB-3747). One text for every surface that says it, and
 * only for people `isListedOnCandidates` accepts: nobody else is seen there.
 */
export const CANDIDATES_VISIBILITY_SUMMARY =
  'Founders, team leads and recruiters see your profile among others on the Candidates page. We use AI to match you to their open roles.';

/** The summary, and what to do about it. The one-time modal says that part in its steps instead. */
export const CANDIDATES_VISIBILITY_COPY = `${CANDIDATES_VISIBILITY_SUMMARY} Add more details to jump higher on the list of qualified candidates.`;
