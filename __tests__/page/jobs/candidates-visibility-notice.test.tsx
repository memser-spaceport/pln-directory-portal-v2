import { render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';

/**
 * LAB-3747: the "Founders can find you on Candidates" card in a Job Aspirant's profile step.
 *
 * It makes a claim about another page, so the people it shows to are the people `GET /v1/candidate-pool` lists
 * (`eligibleAspirantWhere`): the Job Aspirant policy, not rejected, not "not looking".
 */

jest.mock('@/components/common/Drawer', () => ({
  Drawer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
jest.mock('@/components/page/member-details/ProfileDetails', () => ({ ProfileDetails: () => <div>Header card</div> }));
jest.mock('@/components/page/member-details/ExperienceDetails', () => ({ ExperienceDetails: () => null }));
jest.mock('@/components/page/member-details/ContributionsDetails', () => ({ ContributionsDetails: () => null }));
jest.mock('@/components/page/member-details/RepositoriesDetails', () => ({ RepositoriesDetails: () => null }));
jest.mock('@/components/page/member-details/ContactDetails', () => ({ ContactDetails: () => null }));
jest.mock('@/components/page/member-details/OneClickVerification/LinkedInVerificationCard', () => ({
  LinkedInVerificationCard: () => null,
}));
jest.mock('@/components/common/profile/StoredCv/StoredCvSection', () => ({ StoredCvSection: () => null }));
jest.mock('@/components/page/jobs/JobProfileDrawer/CvFirstCard', () => ({ CvFirstCard: () => null }));
jest.mock('@/services/auth/store', () => ({ useCurrentUserStore: () => ({ currentUser: { uid: 'm1' } }) }));
jest.mock('@/services/members/hooks/useUpdateMemberParams', () => ({
  useUpdateMemberParams: () => ({ mutate: jest.fn(), isPending: false }),
}));
jest.mock('@/services/members/hooks/useMemberExperience', () => ({
  useMemberExperience: () => ({ data: [], isLoading: false }),
}));

const mockStoredCv = jest.fn();
jest.mock('@/services/members/hooks/useStoredCv', () => ({ useStoredCv: () => mockStoredCv() }));

const mockMember = jest.fn();
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQuery: () => mockMember(),
}));

import { JobProfilePane } from '@/components/page/jobs/JobProfileDrawer/JobProfileDrawer';

const TITLE = 'Founders can find you on Candidates';
const PDF = { url: 'https://files.test/cv.pdf', filename: 'cv.pdf' };

const ASPIRANT = {
  id: 'm1',
  name: 'Ada Example',
  role: 'Protocol Engineer',
  profile: 'https://files.test/ada.png',
  location: { city: 'Lisbon', country: 'Portugal' },
  skills: [{ title: 'Rust' }, { title: 'Go' }],
  customSkills: ['rust', 'libp2p', 'ZK'],
  jobSearchStatus: 'actively-looking',
  signUpSource: 'job-board',
  rbac: { status: 'PENDING', policies: [{ code: 'job_aspirant' }] },
};

const renderPane = (
  member: Record<string, unknown> = {},
  { pending = false, ...rest }: { cv?: unknown; pending?: boolean } = {},
) => {
  mockMember.mockReturnValue({ data: { ...ASPIRANT, ...member }, isLoading: false });
  /* `cv: undefined` is an unknown CV (the read failed), so it must not fall back to the PDF. */
  mockStoredCv.mockReturnValue({ data: 'cv' in rest ? rest.cv : PDF, isLoading: false });
  return render(
    <JobProfilePane
      memberUid="m1"
      isLoggedIn
      pendingRoleTitle={pending ? 'Senior Engineer' : null}
      pendingApproval={pending}
      onProfileState={jest.fn()}
    />,
  );
};

const notice = () => screen.getByRole('region', { name: TITLE });
const preview = () => within(notice()).getByRole('group', { name: 'Preview of your row on Candidates' });

describe('who sees the Candidates visibility notice', () => {
  it.each(['PENDING', 'VERIFIED', 'APPROVED'])('shows it to a Job Aspirant whose state is %s', (status) => {
    renderPane({ rbac: { ...ASPIRANT.rbac, status } });
    expect(notice()).toBeInTheDocument();
  });

  it('shows it before the job search status is answered', () => {
    renderPane({ jobSearchStatus: null });
    expect(notice()).toBeInTheDocument();
  });

  it.each([
    ['a member without the policy', { rbac: { status: 'APPROVED', policies: [{ code: 'pl_infra' }] } }],
    ['a job board sign-up without the policy', { rbac: { status: 'PENDING', policies: [] }, mainTeam: null }],
    ['a member record with no access data', { rbac: undefined }],
    ['a rejected Job Aspirant', { rbac: { ...ASPIRANT.rbac, status: 'REJECTED' } }],
    ['a Job Aspirant who is not looking', { jobSearchStatus: 'not-looking' }],
  ])('does not show it to %s', (_, member) => {
    renderPane(member);
    expect(screen.queryByText(TITLE)).not.toBeInTheDocument();
    expect(screen.getByText('Header card')).toBeInTheDocument();
  });

  it('stands under the step intro and above the first section', () => {
    renderPane({}, { pending: true });
    const intro = screen.getByText(/isn't holding up your application/);
    expect(intro.nextElementSibling).toBe(notice());
    expect(notice().nextElementSibling).toContainElement(screen.getByText('Header card'));
  });
});

describe('what the Candidates visibility notice says', () => {
  it('names who browses the page', () => {
    renderPane();
    expect(
      within(notice()).getByText((_, el) => el?.tagName === 'P' && /^Eligible/.test(el.textContent ?? '')).textContent,
    ).toBe(
      'Eligible founders and hiring leads of PL network teams browse job seekers on the Candidates page and reach out directly. This is how you show up there:',
    );
  });

  it('previews the row: photo, name, role, location, three skills and the CV', () => {
    renderPane();
    expect(preview().textContent).toBe('Ada ExampleProtocol Engineer · Lisbon, PortugalRustGolibp2p+1CV');
    expect(preview().querySelector('img')).toHaveAttribute('src', ASPIRANT.profile);
  });

  it('previews a thin profile without empty parts', () => {
    renderPane({ profile: undefined, role: null, location: null, skills: [], customSkills: [] }, { cv: null });
    expect(preview().textContent).toBe('AAda ExampleNo CV');
    expect(preview().querySelector('img')).toBeNull();
  });

  const NO_SKILLS = { skills: [], customSkills: [] };
  it.each([
    ['CV and skills', NO_SKILLS, null, 'Add your CV and skills below: founders filter by skills and read your CV.'],
    ['the CV', {}, null, 'Add your CV below: founders can read it from your row.'],
    ['skills', NO_SKILLS, PDF, 'Add your skills below: founders filter by skills.'],
    ['skills, with the CV unknown', NO_SKILLS, undefined, 'Add your skills below: founders filter by skills.'],
  ])('names what is missing: %s', (_, member, cv, tip) => {
    renderPane(member, { cv });
    expect(notice().lastElementChild?.textContent).toBe(tip);
  });

  it('has no tip when nothing is missing', () => {
    renderPane();
    expect(notice().lastElementChild).toBe(preview());
  });

  it('says nothing about the CV until it is known', () => {
    renderPane({}, { cv: undefined });
    expect(notice().textContent).not.toMatch(/CV/);
  });

  it.each([
    ['a CV and skills', {}, PDF],
    ['no CV', {}, null],
    ['no skills', NO_SKILLS, PDF],
    ['neither', NO_SKILLS, null],
  ])('never mentions a summary, and offers no way out: %s', (_, member, cv) => {
    renderPane(member, { cv });
    expect(notice().textContent).not.toMatch(/summary|\bAI\b|hide/i);
    expect(within(notice()).queryByRole('link')).not.toBeInTheDocument();
  });
});
