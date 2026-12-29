import {
  MEMBER_SECTION_VISIBILITY,
  cvUploadNote,
  memberSectionVisibility,
} from '@/components/page/member-details/constants/sectionVisibility';
import { isListedOnCandidates } from '@/components/page/jobs/JobProfileDrawer/candidatesVisibility';
import type { IMember } from '@/types/members.types';

/**
 * LAB-3776: the Candidates page shows a Job Aspirant's status and CV to founders and hiring leads, so their own profile
 * has to say so. Who is listed is the backend's `eligibleAspirantWhere`.
 */

const aspirant = (over: Record<string, unknown> = {}) =>
  ({
    rbac: { status: 'PENDING', policies: [{ code: 'job_aspirant' }] },
    jobSearchStatus: 'actively-looking',
    ...over,
  }) as unknown as IMember;
const JOB_ASPIRANT_POLICIES = [{ code: 'job_aspirant' }];

const LISTED: [string, IMember][] = [
  ['awaiting approval', aspirant()],
  ['approved', aspirant({ rbac: { status: 'APPROVED', policies: JOB_ASPIRANT_POLICIES } })],
  ['with no status answered', aspirant({ jobSearchStatus: null })],
  ['open to the right role', aspirant({ jobSearchStatus: 'open-to-right-role' })],
];
const NOT_LISTED: [string, IMember][] = [
  ['a rejected Job Aspirant', aspirant({ rbac: { status: 'REJECTED', policies: JOB_ASPIRANT_POLICIES } })],
  ['a Job Aspirant who is not looking', aspirant({ jobSearchStatus: 'not-looking' })],
  ['a member with another policy', aspirant({ rbac: { status: 'APPROVED', policies: [{ code: 'founder' }] } })],
  /* `isJobAspirant` calls this one a Job Aspirant. The page does not list them. */
  [
    'a job board sign-up without the policy',
    aspirant({ rbac: { status: 'PENDING', policies: [] }, signUpSource: 'job-board' }),
  ],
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
        'Founders and hiring leads can open it on the Candidates page. The teams you apply to can open it too.',
    });
    expect(visibility.profile).toBe(MEMBER_SECTION_VISIBILITY.profile);
    expect(visibility.investorProfile).toBe(MEMBER_SECTION_VISIBILITY.investorProfile);
    expect(cvUploadNote(member)).toBe(
      'We read the file to fill in your experience. Founders and hiring leads can open it on the Candidates page. The teams you apply to can open it too.',
    );
  });
});

describe('everyone else', () => {
  it.each(NOT_LISTED)('%s: no word about Candidates', (_name, member) => {
    const visibility = memberSectionVisibility(member);

    expect(visibility.jobSearchStatus).toEqual({
      level: 'shared',
      label: 'Only visible to you',
      description: 'Nobody else in the network can see your job search status.',
    });
    expect(visibility.cv).toEqual({
      level: 'shared',
      label: 'Shared when you apply',
      description: 'Hidden on your profile from other members. The teams you apply to can open it.',
    });
    expect(cvUploadNote(member)).toBe(
      'We read the file to fill in your experience. The teams you apply to can open it.',
    );
  });

  it('an admin who uploads for someone else gets the same note', () => {
    expect(cvUploadNote(null)).toBe('We read the file to fill in your experience. The teams you apply to can open it.');
  });
});
