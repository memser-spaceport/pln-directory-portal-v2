import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

/**
 * LAB-3747: how the profile step opens for a Job Aspirant.
 *
 * The text under the heading makes a claim about another page, so the people who read it are the people
 * `GET /v1/candidate-pool` lists (`eligibleAspirantWhere`): the policy, not rejected, not "not looking". The order of
 * the cards asks only for the policy, so the cards stay put when the job search status changes.
 */

jest.mock('@/components/common/Drawer', () => ({
  Drawer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
jest.mock('@/components/page/member-details/ProfileDetails', () => ({ ProfileDetails: () => <div>[header]</div> }));
jest.mock('@/components/page/member-details/ExperienceDetails', () => ({ ExperienceDetails: () => null }));
jest.mock('@/components/page/member-details/ContributionsDetails', () => ({ ContributionsDetails: () => null }));
jest.mock('@/components/page/member-details/RepositoriesDetails', () => ({ RepositoriesDetails: () => null }));
jest.mock('@/components/page/member-details/ContactDetails', () => ({ ContactDetails: () => <div>[contact]</div> }));
jest.mock('@/components/page/member-details/OneClickVerification/LinkedInVerificationCard', () => ({
  LinkedInVerificationCard: () => null,
}));
jest.mock('@/components/page/jobs/JobSearchStatusInput/JobSearchStatusInput', () => ({
  JobSearchStatusInput: () => null,
}));
jest.mock('@/components/common/profile/StoredCv/StoredCvSection', () => ({
  StoredCvSection: ({ onReplace }: { onReplace: (file: File) => void }) => (
    <button onClick={() => onReplace(new File(['x'], 'new.pdf'))}>[stored cv]</button>
  ),
}));
/* The real `CvFirstCard` runs, with the importer's two screens stubbed. */
jest.mock('@/components/page/member-details/ExperienceDetails/components/ExperienceImport', () => ({
  ExperienceImportPanel: (props: {
    onParse: (file: File) => void;
    onParsed: (result: unknown) => void;
    onCancelRead: () => void;
    onAddManually: () => void;
  }) => (
    <>
      <button
        onClick={() => {
          props.onParse(new File(['x'], 'cv.pdf'));
          props.onParsed({});
        }}
      >
        [cv upload]
      </button>
      <button onClick={() => props.onParse(new File(['x'], 'cv.pdf'))}>[start reading]</button>
      <button onClick={props.onCancelRead}>[cancel reading]</button>
      <button onClick={props.onAddManually}>[add manually]</button>
    </>
  ),
  ExperienceImportReview: ({ onClose, onSubmit }: { onClose: () => void; onSubmit: (s: unknown) => void }) => (
    <>
      <button onClick={onClose}>[cancel review]</button>
      <button onClick={() => onSubmit({})}>[save review]</button>
    </>
  ),
  formatParsedDates: jest.fn(),
  useCvImport: () => {
    const [parsed, setParsed] = jest.requireActual('react').useState(null);
    return {
      parsed,
      setParsed,
      parseAndReport: jest.fn(),
      abort: jest.fn(),
      submitImport: jest.fn().mockResolvedValue(undefined),
    };
  },
}));
jest.mock('@/analytics/members.analytics', () => ({ useMemberAnalytics: () => ({ onCvImportCancelled: jest.fn() }) }));
jest.mock('@/hooks/useMobileNavVisibility', () => ({ useMobileNavVisibility: jest.fn() }));
jest.mock('@/services/auth/store', () => ({ useCurrentUserStore: () => ({ currentUser: { uid: 'm1' } }) }));
jest.mock('@/services/members/hooks/useUpdateMemberParams', () => ({
  useUpdateMemberParams: () => ({ mutate: jest.fn(), isPending: false }),
}));

const mockExperience = jest.fn();
jest.mock('@/services/members/hooks/useMemberExperience', () => ({ useMemberExperience: () => mockExperience() }));
const mockStoredCv = jest.fn();
jest.mock('@/services/members/hooks/useStoredCv', () => ({ useStoredCv: () => mockStoredCv() }));
const mockMember = jest.fn();
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQuery: () => mockMember(),
}));

import { CANDIDATES_VISIBILITY_COPY } from '@/components/page/jobs/JobProfileDrawer/candidatesVisibility';
import { JobProfilePane } from '@/components/page/jobs/JobProfileDrawer/JobProfileDrawer';

const HEADING = 'Review your profile';
const OR = 'or fill it in yourself';
const PDF = { url: 'https://files.test/cv.pdf', filename: 'cv.pdf' };

const ASPIRANT = {
  id: 'm1',
  name: 'Ada Example',
  role: 'Protocol Engineer',
  skills: [],
  jobSearchStatus: 'actively-looking',
  signUpSource: 'job-board',
  rbac: { status: 'PENDING', policies: [{ code: 'job_aspirant' }] },
};
const MEMBER = { rbac: { status: 'APPROVED', policies: [{ code: 'pl_infra' }] } };
const NOT_LISTED: [string, Record<string, unknown>][] = [
  ['rejected', { rbac: { ...ASPIRANT.rbac, status: 'REJECTED' } }],
  ['not looking', { jobSearchStatus: 'not-looking' }],
];

type Answer = { data?: unknown; isLoading: boolean; isError?: boolean };
const LOADING: Answer = { data: undefined, isLoading: true };
const FAILED: Answer = { data: undefined, isLoading: false, isError: true };

const pane = () => (
  <JobProfilePane
    memberUid="m1"
    isLoggedIn
    pendingRoleTitle={null}
    pendingApproval={false}
    onProfileState={jest.fn()}
  />
);

const renderPane = (
  member: Record<string, unknown> = {},
  { cv = null, jobs = [] }: { cv?: unknown; jobs?: unknown[] } = {},
) => {
  mockMember.mockReturnValue({ data: { ...ASPIRANT, ...member }, isLoading: false });
  mockStoredCv.mockReturnValue({ data: cv, isLoading: false });
  mockExperience.mockReturnValue({ data: jobs, isLoading: false });
  return render(pane());
};

/** The parts named here that are on screen, in the order they are read. */
const order = () =>
  document.body.textContent!.match(
    new RegExp(`${HEADING}|Founders, team leads|\\[(?:cv upload|stored cv|header|contact)\\]|${OR}`, 'g'),
  );

describe('what the profile step says to a Job Aspirant', () => {
  it('has the text word for word', () => {
    expect(CANDIDATES_VISIBILITY_COPY).toBe(
      'Founders, team leads and recruiters see your profile among others on the Candidates page. We use AI to match you to their open roles. Add more details to jump higher on the list of qualified candidates.',
    );
  });

  it.each(['PENDING', 'VERIFIED', 'APPROVED'])('shows the heading and the text when the state is %s', (status) => {
    renderPane({ rbac: { ...ASPIRANT.rbac, status } });
    const heading = screen.getByRole('heading', { name: HEADING });
    expect(heading.nextElementSibling?.textContent).toBe(CANDIDATES_VISIBILITY_COPY);
  });

  it('shows the text before the job search status is answered', () => {
    renderPane({ jobSearchStatus: null });
    expect(screen.getByText(CANDIDATES_VISIBILITY_COPY)).toBeInTheDocument();
  });

  it.each(NOT_LISTED)('shows only the heading to a Job Aspirant who is %s', (_, member) => {
    renderPane(member);
    expect(screen.getByRole('heading', { name: HEADING }).nextElementSibling).toBeNull();
    expect(document.body.textContent).not.toMatch(/Founders|Candidates page/);
  });

  it.each([
    ['a member without the policy', MEMBER],
    ['a job board sign-up without the policy', { rbac: { status: 'PENDING', policies: [] } }],
    ['a member record with no access data', { rbac: undefined }],
  ])('says neither to %s', (_, member) => {
    renderPane(member);
    expect(document.body.textContent).not.toMatch(/Review your profile|Founders|Candidates page/);
  });

  it('no longer previews the row on Candidates', () => {
    renderPane();
    expect(document.body.textContent).not.toMatch(/Founders can find you|No CV/);
  });
});

describe('the order of the cards', () => {
  it('starts a Job Aspirant from the CV', () => {
    renderPane();
    expect(order()).toEqual([HEADING, 'Founders, team leads', '[cv upload]', OR, '[header]', '[contact]']);
  });

  it.each(NOT_LISTED)('is the same for a Job Aspirant who is %s', (_, member) => {
    renderPane(member);
    expect(order()).toEqual([HEADING, '[cv upload]', OR, '[header]', '[contact]']);
  });

  it('keeps the header card first for a member', () => {
    renderPane(MEMBER);
    expect(order()).toEqual(['[header]', '[cv upload]', '[contact]']);
  });

  it.each([
    ['a Job Aspirant', {}, [HEADING, 'Founders, team leads', '[stored cv]', '[header]', '[contact]']],
    ['a member', MEMBER, ['[header]', '[stored cv]', '[contact]']],
  ])('puts the stored CV in the same place, without the line: %s', (_, member, expected) => {
    renderPane(member, { cv: PDF });
    expect(order()).toEqual(expected);
  });

  it('has no line when there is no CV card to choose against', () => {
    renderPane({}, { jobs: [{ uid: 'e1' }] });
    expect(order()).toEqual([HEADING, 'Founders, team leads', '[header]', '[contact]']);
  });

  it('has no line while a stored CV is being replaced', () => {
    renderPane({}, { cv: PDF });
    fireEvent.click(screen.getByText('[stored cv]'));
    expect(order()).toEqual([HEADING, 'Founders, team leads', '[cv upload]', '[header]', '[contact]']);
  });

  it('drops the line for the review, brings it back on cancel, and drops it after a save', async () => {
    renderPane();
    fireEvent.click(screen.getByText('[cv upload]'));
    expect(screen.queryByText(OR)).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('[cancel review]'));
    expect(screen.getByText(OR)).toBeInTheDocument();

    fireEvent.click(screen.getByText('[cv upload]'));
    fireEvent.click(screen.getByText('[save review]'));
    await waitFor(() => expect(screen.queryByText('[save review]')).not.toBeInTheDocument());
    expect(screen.queryByText(OR)).not.toBeInTheDocument();
  });
});

describe('while the CV or the experience is not known', () => {
  const FIRST_UPLOAD = [HEADING, 'Founders, team leads', '[cv upload]', OR, '[header]', '[contact]'];
  const STORED = [HEADING, 'Founders, team leads', '[stored cv]', '[header]', '[contact]'];

  const start = (member: Record<string, unknown>, cv: Answer, jobs: Answer) => {
    mockMember.mockReturnValue({ data: { ...ASPIRANT, ...member }, isLoading: false });
    mockStoredCv.mockReturnValue(cv);
    mockExperience.mockReturnValue(jobs);
    return render(pane());
  };

  it.each([
    ['stored CV', LOADING, { data: [], isLoading: false }],
    ['experience', { data: PDF, isLoading: false }, LOADING],
  ])('draws no card for a Job Aspirant until the %s is in, then all of them', (_, cv, jobs) => {
    const { rerender } = start({}, cv, jobs);
    expect(screen.getByText('Loading profile…')).toBeInTheDocument();
    expect(order()).toBeNull();

    mockStoredCv.mockReturnValue({ data: PDF, isLoading: false });
    mockExperience.mockReturnValue({ data: [], isLoading: false });
    rerender(pane());
    expect(screen.queryByText('Loading profile…')).not.toBeInTheDocument();
    expect(order()).toEqual(STORED);
  });

  it.each([
    ['stored CV', FAILED, { data: [], isLoading: false }, FIRST_UPLOAD],
    ['experience', { data: PDF, isLoading: false }, FAILED, STORED],
  ])('shows the cards when the %s request fails, and keeps them while it is asked again', (_, cv, jobs, expected) => {
    const { rerender } = start({}, cv, jobs);
    expect(screen.queryByText('Loading profile…')).not.toBeInTheDocument();
    expect(order()).toEqual(expected);

    /* React Query reports a failed request as loading again on its next refetch. */
    mockStoredCv.mockReturnValue(cv === FAILED ? LOADING : cv);
    mockExperience.mockReturnValue(jobs === FAILED ? LOADING : jobs);
    rerender(pane());
    expect(screen.queryByText('Loading profile…')).not.toBeInTheDocument();
    expect(screen.getByText('[header]')).toBeInTheDocument();
  });

  it.each([
    ['stored CV', LOADING, { data: [], isLoading: false }],
    ['experience', { data: null, isLoading: false }, LOADING],
  ])('does not hold a member back for the %s, and offers no upload yet', (_, cv, jobs) => {
    start(MEMBER, cv, jobs);
    expect(screen.queryByText('Loading profile…')).not.toBeInTheDocument();
    expect(order()).toEqual(['[header]', '[contact]']);
  });
});

describe('the title of the CV card', () => {
  const title = () => screen.getByRole('heading', { name: /Your CV|Upload your CV/ }).textContent;

  it.each([
    ['a Job Aspirant', {}, 'Your CV(Optional)'],
    ['a Job Aspirant who is not listed', { jobSearchStatus: 'not-looking' }, 'Your CV(Optional)'],
    ['a member', MEMBER, 'Upload your CV(Optional)'],
  ])('on the first upload, for %s', (_, member, expected) => {
    renderPane(member);
    expect(title()).toBe(expected);
  });

  it.each([
    ['a Job Aspirant', {}, 'Your CV'],
    ['a member', MEMBER, 'Upload your CV(Optional)'],
  ])('while replacing a stored CV, for %s', (_, member, expected) => {
    renderPane(member, { cv: PDF });
    fireEvent.click(screen.getByText('[stored cv]'));
    expect(title()).toBe(expected);
  });
});

describe('the CV card while a document is read and reviewed', () => {
  const NONE: Answer = { data: null, isLoading: false };
  const STORED_CV: Answer = { data: PDF, isLoading: false };

  it.each([
    ['a Job Aspirant', {}, [HEADING, 'Founders, team leads', '[stored cv]', '[header]', '[contact]']],
    ['a member', MEMBER, ['[header]', '[stored cv]', '[contact]']],
  ])('goes back to the stored CV after a saved Replace, for %s', async (_, member, expected) => {
    renderPane(member, { cv: PDF });
    fireEvent.click(screen.getByText('[stored cv]'));
    fireEvent.click(screen.getByText('[cv upload]'));
    fireEvent.click(screen.getByText('[save review]'));
    await waitFor(() => expect(order()).toEqual(expected));
  });

  it('goes back to the stored CV when the review of a Replace is cancelled', () => {
    renderPane({}, { cv: PDF });
    fireEvent.click(screen.getByText('[stored cv]'));
    fireEvent.click(screen.getByText('[cv upload]'));
    fireEvent.click(screen.getByText('[cancel review]'));
    expect(screen.getByText('[stored cv]')).toBeInTheDocument();
    expect(screen.queryByText('[cv upload]')).not.toBeInTheDocument();
  });

  /* The upload stores the file, so the stored CV is asked for again while the review is open. */
  it.each([
    ['the new CV is found', NONE, STORED_CV],
    ['a failed request is asked again', FAILED, LOADING],
    ['a failed request is answered late', FAILED, STORED_CV],
  ])('keeps an open review when %s', async (_, before, after) => {
    const { rerender } = renderPane();
    mockStoredCv.mockReturnValue(before);
    rerender(pane());
    fireEvent.click(screen.getByText('[cv upload]'));
    mockStoredCv.mockReturnValue(after);
    rerender(pane());
    expect(screen.getByText('[save review]')).toBeInTheDocument();

    mockStoredCv.mockReturnValue(STORED_CV);
    fireEvent.click(screen.getByText('[save review]'));
    await waitFor(() => expect(screen.queryByText('[save review]')).not.toBeInTheDocument());
    expect(screen.getByText('[stored cv]')).toBeInTheDocument();
  });

  it.each(['[cancel reading]', '[add manually]'])('lets go of the card on %s', (press) => {
    const { rerender } = renderPane();
    fireEvent.click(screen.getByText('[start reading]'));
    mockStoredCv.mockReturnValue(STORED_CV);
    rerender(pane());
    expect(screen.queryByText('[stored cv]')).not.toBeInTheDocument();
    fireEvent.click(screen.getByText(press));
    expect(screen.getByText('[stored cv]')).toBeInTheDocument();
  });
});
