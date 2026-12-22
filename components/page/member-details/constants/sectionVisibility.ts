import type { SectionVisibility } from '@/components/common/profile/SectionVisibility/types/sectionVisibility';
import { isListedOnCandidates } from '@/components/page/jobs/JobProfileDrawer/candidatesVisibility';

export const MEMBER_SECTION_VISIBILITY = {
  profile: {
    level: 'public',
    label: 'Public',
    description:
      'Anyone can see your photo, name, teams, role, skills and bio, including logged-out visitors. Your location is shown to logged-in members only.',
  },
  investorProfile: {
    level: 'shared',
    label: 'Shared on intro',
    description: 'Hidden on your profile from other members. Founders see it when you are introduced to them.',
  },
  jobSearchStatus: {
    level: 'shared',
    label: 'Only visible to you',
    description: 'Nobody else in the network can see your job search status.',
  },
  cv: {
    level: 'shared',
    label: 'Shared when you apply',
    description: 'Hidden on your profile from other members. The teams you apply to can open it.',
  },
} satisfies Record<string, SectionVisibility>;

/** The two sections the Candidates page shows to founders and hiring leads, for a Job Aspirant it lists (LAB-3776). */
export const CANDIDATES_SECTION_VISIBILITY = {
  jobSearchStatus: {
    level: 'shared',
    label: 'Shown on Candidates',
    description: 'Founders and hiring leads of PL network teams see this on the Candidates page.',
  },
  cv: {
    level: 'shared',
    label: 'Shown on Candidates',
    description:
      'Founders and hiring leads can open it on the Candidates page. The teams you apply to can open it too.',
  },
} satisfies Partial<Record<keyof typeof MEMBER_SECTION_VISIBILITY, SectionVisibility>>;

/** Who sees each section of this member's profile. */
export const memberSectionVisibility = (
  member: Parameters<typeof isListedOnCandidates>[0],
): Record<keyof typeof MEMBER_SECTION_VISIBILITY, SectionVisibility> =>
  isListedOnCandidates(member)
    ? { ...MEMBER_SECTION_VISIBILITY, ...CANDIDATES_SECTION_VISIBILITY }
    : MEMBER_SECTION_VISIBILITY;

/**
 * The line under the CV drop area. It does not say "sent": the application email carries no CV, but applying lets the
 * team's leads open the stored one, and a team with an ATS gets a link to it. `member` is the reader's own record, or null when they edit
 * someone else's.
 */
export const cvUploadNote = (member: Parameters<typeof isListedOnCandidates>[0] | null): string =>
  member && isListedOnCandidates(member)
    ? `We read the file to fill in your experience. ${CANDIDATES_SECTION_VISIBILITY.cv.description}`
    : 'We read the file to fill in your experience. The teams you apply to can open it.';
