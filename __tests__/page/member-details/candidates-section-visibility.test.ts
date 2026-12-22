import {
  MEMBER_SECTION_VISIBILITY,
  cvUploadNote,
  memberSectionVisibility,
} from '@/components/page/member-details/constants/sectionVisibility';
import { isListedOnCandidates } from '@/services/jobs/job-board-viewer';

/**
 * LAB-3776: the Candidates page shows a Job Aspirant's status and CV to founders and hiring leads, so their own profile
 * has to say so. Who is listed is the backend's `eligibleAspirantWhere`.
 */

const aspirant = (over: Record<string, unknown> = {}) => ({
  rbac: { status: 'PENDING', policies: [{ code: 'job_aspirant' }] },
  jobSearchStatus: 'actively-looking',
  ...over,
});
const JOB_ASPIRANT_POLICIES = [{ code: 'job_aspirant' }];

const LISTED: [string, ReturnType<typeof aspirant>][] = [
  ['awaiting approval', aspirant()],
  ['approved', aspirant({ rbac: { status: 'APPROVED', policies: JOB_ASPIRANT_POLICIES } })],
  ['with no status answered', aspirant({ jobSearchStatus: null })],
  ['open to the right role', aspirant({ jobSearchStatus: 'open-to-right-role' })],
];
const NOT_LISTED: [string, unknown][] = [
  ['a rejected Job Aspirant', aspirant({ rbac: { status: 'REJECTED', policies: JOB_ASPIRANT_POLICIES } })],
  ['a Job Aspirant who is not looking', aspirant({ jobSearchStatus: 'not-looking' })],
  ['a member with another policy', aspirant({ rbac: { status: 'APPROVED', policies: [{ code: 'founder' }] } })],
  /* `isJobAspirant` calls this one a Job Aspirant. The page does not list them. */
  [
    'a job board sign-up without the policy',
    aspirant({ rbac: { status: 'PENDING', policies: [] }, signUpSource: 'job-board' }),
  ],
  ['nobody', null],
];

describe('a Job Aspirant the Candidates page lists', () => {
  it.each(LISTED)('%s: status and CV say so, word for word', (_name, member) => {
    expect(isListedOnCandidates(member)).toBe(true);
    const visibility = memberSectionVisibility(member);

    expect(visibility.jobSearchStatus).toEqual({
      level: 'shared',
      label: 'Shown on Candidates',
      description: 'Founders and hiring leads of PL network teams see this on the Candidates page.',
    });
    expect(visibility.cv).toEqual({
      level: 'shared',
      label: 'Shown on Candidates',
      description:
        'Founders and hiring leads of PL network teams can open it on the Candidates page. Leads of the teams you apply to see it too.',
    });
    expect(visibility.profile).toBe(MEMBER_SECTION_VISIBILITY.profile);
    expect(visibility.investorProfile).toBe(MEMBER_SECTION_VISIBILITY.investorProfile);
    expect(cvUploadNote(member)).toBe(
      'We read the file to fill in your experience. Founders and hiring leads of PL network teams can open it on the Candidates page. Leads of the teams you apply to see it too.',
    );
  });
});

describe('everyone else', () => {
  it.each(NOT_LISTED)('%s: today’s texts, unchanged', (_name, member) => {
    const visibility = memberSectionVisibility(member as Parameters<typeof memberSectionVisibility>[0]);

    expect(visibility.jobSearchStatus).toEqual({
      level: 'shared',
      label: 'Only visible to you',
      description: 'Nobody else in the network can see your job search status.',
    });
    expect(visibility.cv).toEqual({
      level: 'shared',
      label: 'Shared when you apply',
      description: 'Hidden on your profile from other members. Leads of the teams you apply to can see it.',
    });
    expect(cvUploadNote(member as Parameters<typeof cvUploadNote>[0])).toBe(
      "We read the file to fill in your experience. It isn't sent with your applications.",
    );
  });
});
