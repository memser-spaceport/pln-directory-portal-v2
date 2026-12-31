import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

const { renderToString } = require('react-dom/server.node');

type CvAnswer = { data?: unknown; isFetched: boolean; fetchStatus: string };
const mockStoredCv = jest.fn();
jest.mock('@/services/members/hooks/useStoredCv', () => ({ useStoredCv: (uid?: string) => mockStoredCv(uid) }));

import { JobBoardBanner } from '@/components/page/jobs/JobBoardBanner/JobBoardBanner';
import type { IJobAlertFilterState } from '@/types/job-alerts.types';

/**
 * The board's one banner slot — logged-out, member, Job Aspirant, pending.
 *
 * The thing most worth guarding is the pair of doors on the logged-out card:
 * Sign up and Sign in. They used to live inside a bullet sentence; they are
 * now a boxed CTA and a footer text link, and a move is exactly the kind of
 * change that silently drops a click handler while still looking right.
 */

const emptyFilters: IJobAlertFilterState = {
  roleCategory: [],
  seniority: [],
  workMode: [],
  focus: [],
  location: [],
};

const baseProps = {
  roleCount: 34,
  teamCount: 6,
  filterState: emptyFilters,
  profileComplete: false,
  onSignIn: jest.fn(),
  onSignUp: jest.fn(),
  onUpdateProfile: jest.fn(),
};

const renderBanner = (overrides: Partial<React.ComponentProps<typeof JobBoardBanner>> = {}) =>
  render(<JobBoardBanner viewer="logged-out" {...baseProps} {...overrides} />);

describe('the job board banner', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('logged out', () => {
    it('leads with the hiring teams and makes the case for a profile', () => {
      renderBanner();

      expect(screen.getByText('6')).toBeInTheDocument();
      expect(screen.getByText(/PL network teams are hiring\. Let them find you\./)).toBeInTheDocument();
      expect(screen.getByText('Founders reach out when your profile matches an open role.')).toBeInTheDocument();
      expect(screen.getByText(/Already at a PL network team\?/)).toBeInTheDocument();
    });

    it('opens sign-up from Sign up and sign-in from the footer', () => {
      renderBanner();

      fireEvent.click(screen.getByRole('button', { name: 'Sign up' }));
      expect(baseProps.onSignUp).toHaveBeenCalled();

      fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
      expect(baseProps.onSignIn).toHaveBeenCalled();
    });

    it('keeps the standing pitch when the rail is narrowed', () => {
      renderBanner({ filterState: { ...emptyFilters, roleCategory: ['Engineering'], location: ['Berlin'] } });

      expect(screen.getByText(/PL network teams are hiring\. Let them find you\./)).toBeInTheDocument();
      expect(screen.getByText('Founders reach out when your profile matches an open role.')).toBeInTheDocument();
      expect(screen.queryByText(/Looking for/)).not.toBeInTheDocument();
    });

    it('drops the count rather than claiming zero teams', () => {
      renderBanner({
        roleCount: 0,
        teamCount: 0,
        filterState: { ...emptyFilters, roleCategory: ['Design'] },
      });

      expect(screen.getByText(/PL network teams are hiring\. Let them find you\./)).toBeInTheDocument();
      expect(screen.queryByText('0')).not.toBeInTheDocument();
    });
  });

  describe('signed in', () => {
    it('tells a member with an empty profile what the team will see', () => {
      renderBanner({ viewer: 'profile-incomplete' });

      expect(
        screen.getByText('Interested in a role here? Your profile is what the team sees when you reach out.'),
      ).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /update profile/i }));
      expect(baseProps.onUpdateProfile).toHaveBeenCalled();
      expect(screen.queryByRole('button', { name: 'Sign up' })).not.toBeInTheDocument();
    });

    it('nudges a Job Aspirant to fill the profile so teams can find them', () => {
      renderBanner({ viewer: 'profile-incomplete', isJobAspirant: true });

      expect(screen.getByText('The more complete your profile, the better teams can find you.')).toBeInTheDocument();
      expect(
        screen.queryByText('Interested in a role here? Your profile is what the team sees when you reach out.'),
      ).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /update profile/i }));
      expect(baseProps.onUpdateProfile).toHaveBeenCalled();
    });

    it('keeps the Job Aspirant nudge up after Apply-completeness until every section has a value', () => {
      renderBanner({ viewer: 'profile-ready', isJobAspirant: true, allSectionsFilled: false });

      expect(screen.getByText('The more complete your profile, the better teams can find you.')).toBeInTheDocument();
    });

    it('hides the Job Aspirant nudge once every section has a value', () => {
      const { container } = renderBanner({
        viewer: 'profile-ready',
        isJobAspirant: true,
        allSectionsFilled: true,
      });

      expect(container).toBeEmptyDOMElement();
    });

    it('gives a waiting member something to do while the profile is unfinished', () => {
      renderBanner({ viewer: 'pending-approval', profileComplete: false });

      fireEvent.click(screen.getByRole('button', { name: /complete profile/i }));
      expect(baseProps.onUpdateProfile).toHaveBeenCalled();
    });

    /**
     * Once the profile is done there is genuinely nothing to press, and a card
     * shaped like "a claim next to a button" with an empty action slot reads as
     * a control that failed to load.
     */
    it('offers no action once a waiting member has nothing left to do', () => {
      renderBanner({ viewer: 'pending-approval', profileComplete: true });

      /* This used to read "applying unlocks as soon as your account is
         approved". Approval stopped gating applying, and this is the state where
         the old sentence would cost the most — a finished profile with nothing
         left to do, told to wait for something that is not holding it up. */
      expect(screen.getByText(/Nothing here is waiting on it: browse and apply as normal/i)).toBeInTheDocument();
      expect(screen.queryByText(/applying unlocks/i)).not.toBeInTheDocument();
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    /* The unfinished-profile card gives its reason for finishing, and that reason
       changed with the gate: it used to be "so you can apply the moment it is",
       which was about the wait. Now the profile is what the application carries. */
    it('tells a waiting member with an unfinished profile that they can apply meanwhile', () => {
      renderBanner({ viewer: 'pending-approval', profileComplete: false });

      expect(screen.getByText(/We'll notify you once approved\./i)).toBeInTheDocument();
      expect(screen.getByText(/You can apply meanwhile/i)).toBeInTheDocument();
      expect(screen.queryByText(/apply the moment it is/i)).not.toBeInTheDocument();
    });
  });

  /** LAB-3747: one text about the Candidates page, for the people that page lists. */
  describe('a Job Aspirant the Candidates page lists', () => {
    const listed = { isJobAspirant: true, listedMemberUid: 'm1' };
    const HAS_CV: CvAnswer = { data: { fileName: 'cv.pdf' }, isFetched: true, fetchStatus: 'idle' };
    const NO_CV: CvAnswer = { data: null, isFetched: true, fetchStatus: 'idle' };
    const ASKING: CvAnswer = { data: undefined, isFetched: false, fetchStatus: 'fetching' };
    const ASKING_AGAIN: CvAnswer = { data: undefined, isFetched: true, fetchStatus: 'fetching' };
    const NOT_ASKED: CvAnswer = { data: undefined, isFetched: false, fetchStatus: 'idle' };

    it.each([
      ['no CV', NO_CV, 'Add your CV'],
      ['a CV', HAS_CV, 'Keep your profile up to date'],
      ['a CV request that failed and is asked again', ASKING_AGAIN, 'Update profile'],
      ['no session to ask with', NOT_ASKED, 'Update profile'],
    ])('has one banner and the right button with %s', (_, answer, label) => {
      mockStoredCv.mockReturnValue(answer);
      const { container } = renderBanner({ viewer: 'profile-incomplete', ...listed });

      expect(mockStoredCv).toHaveBeenCalledWith('m1');
      expect(container.querySelectorAll('section')).toHaveLength(1);
      expect(Array.from(container.querySelectorAll('p')).map((p) => p.textContent)).toEqual([
        'Teams can find you on Candidates',
        'Founders, team leads and recruiters see your profile among others on the Candidates page. We use AI to match you to their open roles. Add more details to jump higher on the list of qualified candidates.',
      ]);
      const buttons = screen.getAllByRole('button');
      expect(buttons.map((button) => button.textContent)).toEqual([label]);
      fireEvent.click(buttons[0]);
      expect(baseProps.onUpdateProfile.mock.calls).toEqual([['candidates-banner']]);
    });

    it('waits for the CV answer, which the button depends on', () => {
      mockStoredCv.mockReturnValue(ASKING);
      const { container } = renderBanner({ viewer: 'profile-incomplete', ...listed });
      expect(container).toBeEmptyDOMElement();
    });

    it('stays with a full profile', () => {
      mockStoredCv.mockReturnValue(HAS_CV);
      renderBanner({ viewer: 'profile-ready', allSectionsFilled: true, ...listed });
      expect(screen.getByText('Teams can find you on Candidates')).toBeInTheDocument();
    });

    it.each(['resolving', 'rejected'] as const)('is not shown for %s', (viewer) => {
      mockStoredCv.mockReturnValue(HAS_CV);
      const { container } = renderBanner({ viewer, ...listed });
      expect(container).toBeEmptyDOMElement();
    });
  });

  it('hands no click event over as the reason the profile opened', () => {
    renderBanner({ viewer: 'profile-incomplete', isJobAspirant: true });
    fireEvent.click(screen.getByRole('button', { name: /update profile/i }));
    expect(baseProps.onUpdateProfile.mock.calls).toEqual([[]]);
  });

  /**
   * Three states render nothing, for three different reasons: `resolving`
   * hasn't settled (and banner-absence is already the `profile-ready`
   * presentation, so nothing can flash wrong), `rejected` would be promised an
   * approval that will not come, and `profile-ready` has no ask left — unless
   * the reader is a Job Aspirant whose sections are still empty (covered above).
   */
  it.each(['resolving', 'rejected', 'profile-ready'] as const)('renders nothing for %s', (viewer) => {
    const { container } = renderBanner({ viewer });

    expect(container).toBeEmptyDOMElement();
  });
});

/* LAB-3835: the server reads whether they have a CV; its own render has no session, so the hook there asks nothing. */
describe('the Candidates banner in the first HTML', () => {
  const NOT_ASKED = { data: undefined, isFetched: false, fetchStatus: 'idle' };
  const ASKING = { data: undefined, isFetched: false, fetchStatus: 'fetching' };
  const banner = (serverHasCv?: boolean) => (
    <JobBoardBanner viewer="profile-ready" {...baseProps} listedMemberUid="m1" serverHasCv={serverHasCv} />
  );

  it.each([
    [true, 'Keep your profile up to date'],
    [false, 'Add your CV'],
  ])('has the same button as the browser (CV: %s)', (serverHasCv, label) => {
    mockStoredCv.mockReturnValue(NOT_ASKED);
    const container = document.createElement('div');
    container.innerHTML = renderToString(banner(serverHasCv));
    document.body.append(container);
    expect(screen.getByRole('button', { name: label })).toBeInTheDocument();

    mockStoredCv.mockReturnValue(ASKING);
    const onRecoverableError = jest.fn();
    render(banner(serverHasCv), { container, hydrate: true, onRecoverableError });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
  });

  it("gives way to the browser's answer", () => {
    mockStoredCv.mockReturnValue({ data: null, isFetched: true, fetchStatus: 'idle' });
    render(banner(true));
    expect(screen.getByRole('button', { name: 'Add your CV' })).toBeInTheDocument();
  });

  it('names no CV when neither side knows', () => {
    mockStoredCv.mockReturnValue({ data: undefined, isFetched: true, fetchStatus: 'idle' });
    render(banner());
    expect(screen.getByRole('button', { name: 'Update profile' })).toBeInTheDocument();
  });
});
