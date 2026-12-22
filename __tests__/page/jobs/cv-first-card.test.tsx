import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

/**
 * The profile step's "Upload your CV" card — the importer's *other* host.
 *
 * What this guards is the difference between the two hosts. The section's door
 * is a pill inside an empty row that reveals the drop area; this card IS the
 * drop area, because the thing that got you here already says what it is. A
 * landing screen offering a button that reveals a button would be the card not
 * taking its own title at its word.
 *
 * The two now share a string — the card's title is "Upload your CV" and so is
 * the pill's label — so the assertion separating them is scoped by ROLE, not by
 * text. A `getByText` there would pass on the wrong host.
 */

const mockExperiences = jest.fn();
jest.mock('@/services/members/hooks/useMemberExperience', () => ({
  useMemberExperience: () => mockExperiences(),
}));

jest.mock('@/hooks/useMobileNavVisibility', () => ({
  useMobileNavVisibility: jest.fn(),
}));

jest.mock('@/analytics/members.analytics', () => ({
  useMemberAnalytics: () => mockAnalytics,
}));

const mockParse = jest.fn();
jest.mock('@/services/members/hooks/useParseCv', () => ({
  useParseCv: () => ({ parse: mockParse, abort: mockAbort, isParsing: false, error: null }),
}));

const mockApply = jest.fn();
jest.mock('@/services/members/hooks/useApplyCvImport', () => ({
  useApplyCvImport: () => ({ mutateAsync: mockApply }),
}));

jest.mock('@/components/ui/LocationSelect', () => ({
  LocationSelect: () => <div data-testid="location-select" />,
}));

const mockAbort = jest.fn();

const mockAnalytics = {
  onAddExperienceDetailsClicked: jest.fn(),
  onEditExperienceDetailsClicked: jest.fn(),
  onCvImportOpened: jest.fn(),
  onCvImportParseSucceeded: jest.fn(),
  onCvImportParseEmpty: jest.fn(),
  onCvImportParseFailed: jest.fn(),
  onCvImportSaved: jest.fn(),
  onCvImportSaveFailed: jest.fn(),
  onCvImportCancelled: jest.fn(),
  onMemberCustomSkillAdded: jest.fn(),
};

import { CvFirstCard } from '@/components/page/jobs/JobProfileDrawer/CvFirstCard';
import type { IMember } from '@/types/members.types';

const member = {
  id: 'member-1',
  name: 'Polina Bublii',
  skills: [],
  location: null,
  teams: [],
  teamAndRoles: [],
  repositories: [],
} as unknown as IMember;

const parsed = {
  importUid: 'import-1',
  role: 'Protocol Engineer',
  location: 'Berlin, Germany',
  skills: ['Rust'],
  experiences: [
    {
      key: 'k1',
      title: 'Protocol Engineer',
      company: 'Lattice Compute',
      description: '',
      startDate: '2021-03',
      endDate: null,
      isCurrent: true,
      location: 'Berlin, Germany',
    },
  ],
};

const renderCard = (onHandOff = jest.fn(), over: Record<string, unknown> = {}) => {
  mockExperiences.mockReturnValue({ data: [], isLoading: false });
  render(<CvFirstCard member={{ ...member, ...over } as IMember} onHandOff={onHandOff} />);
  return onHandOff;
};

const pickFile = () => {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  const file = new File(['cv'], 'polina-cv.pdf', { type: 'application/pdf' });
  fireEvent.change(input, { target: { files: [file] } });
};

describe('the profile step’s "Upload your CV" card', () => {
  beforeEach(() => jest.clearAllMocks());

  it('shows the drop area straight away, with no door to open first', () => {
    renderCard();

    expect(screen.getByText('Upload your CV')).toBeInTheDocument();
    /* Marked, because it sits directly above two sections carrying a required
       strip and would otherwise read as a third thing being asked for. */
    expect(screen.getByText('(Optional)')).toBeInTheDocument();
    // The offer's own sentence — what the document buys you.
    expect(screen.getByText(/autofill applicable fields/i)).toBeInTheDocument();
    /* `direct` entry: the section's revealing pill must not be here. By role,
       because the card's own title is now that same string — the pill is a
       button and the title is not. */
    expect(screen.queryByRole('button', { name: /^upload your cv$/i })).not.toBeInTheDocument();
    expect(document.querySelector('input[type="file"]')).toBeInTheDocument();
  });

  /**
   * The promise the job board has to make and no other surface does: the file
   * could plausibly be forwarded to a hiring team here, so "we read it, we don't
   * send it" is the sentence someone is actually wondering about.
   */
  it('makes the drawer’s own privacy promise, not the generic one', () => {
    renderCard();

    expect(screen.getByText(/isn't sent with your applications/i)).toBeInTheDocument();
  });

  it('tells a Job Aspirant that founders can open the file on Candidates (LAB-3776)', () => {
    renderCard(jest.fn(), { rbac: { status: 'PENDING', policies: [{ code: 'job_aspirant' }] } });

    expect(
      screen.getByText(
        'We read the file to fill in your experience. Founders and hiring leads of PL network teams can open it on the Candidates page. Leads of the teams you apply to see it too.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/isn't sent with your applications/i)).not.toBeInTheDocument();
  });

  it('swaps itself for the review once a document is read', async () => {
    mockParse.mockResolvedValue(parsed);
    renderCard();

    pickFile();

    await waitFor(() => expect(screen.getByText(/Lattice Compute/)).toBeInTheDocument());
    // The offer is gone: one card, two states, never both at once.
    expect(screen.queryByText(/autofill applicable fields/i)).not.toBeInTheDocument();
    expect(mockAnalytics.onCvImportParseSucceeded).toHaveBeenCalledWith(
      expect.objectContaining({ experiences_found: 1, has_role: true }),
    );
  });

  /**
   * The dead end's second way out. The Add form lives inside the Experience
   * section two cards below and cannot be opened from here, so the card stands
   * down and lets the section — which has its own Add button — take over.
   */
  it('hands the importer back when a failed read sends someone to add it by hand', async () => {
    mockParse.mockRejectedValue(new Error('boom'));
    const onHandOff = renderCard();

    pickFile();

    const addManually = await screen.findByRole('button', { name: /add manually/i });
    fireEvent.click(addManually);

    expect(onHandOff).toHaveBeenCalled();
  });

  /**
   * The host drops this card when the profile stops being blank — but that is a
   * refetch away, and `mutateAsync` resolves before the new record lands. The
   * gap must not be spent back on the opening offer, telling someone who just
   * filled their profile in from a CV to start with their CV.
   */
  it('stands down after a save instead of returning to its offer', async () => {
    mockParse.mockResolvedValue(parsed);
    mockApply.mockResolvedValue({});
    renderCard();

    pickFile();
    await waitFor(() => expect(screen.getByText(/Lattice Compute/)).toBeInTheDocument());

    /* The review card has two Saves — the header's, and the sticky bar that is the
       only one at mobile widths. What a press does is identical for both, so these
       press the header's; the bar has its own case in `cv-import-review`. */
    fireEvent.click(screen.getAllByRole('button', { name: /save/i })[0]);

    await waitFor(() => expect(mockApply).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText('Upload your CV')).not.toBeInTheDocument());
    expect(screen.queryByText(/autofill applicable fields/i)).not.toBeInTheDocument();
  });

  /** The mirror of the above: a save that fails keeps the selection on screen. */
  it('keeps the review up when the save is rejected', async () => {
    mockParse.mockResolvedValue(parsed);
    mockApply.mockRejectedValue(new Error('nope'));
    renderCard();

    pickFile();
    await waitFor(() => expect(screen.getByText(/Lattice Compute/)).toBeInTheDocument());

    fireEvent.click(screen.getAllByRole('button', { name: /save/i })[0]);

    await waitFor(() => expect(mockAnalytics.onCvImportSaveFailed).toHaveBeenCalled());
    expect(screen.getByText(/Lattice Compute/)).toBeInTheDocument();
  });

  it('reports leaving the review, which no other event can tell you', async () => {
    mockParse.mockResolvedValue(parsed);
    renderCard();

    pickFile();
    await waitFor(() => expect(screen.getByText(/Lattice Compute/)).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));

    expect(mockAnalytics.onCvImportCancelled).toHaveBeenCalledWith('review');
    // And it is back to being the offer.
    expect(screen.getByText(/autofill applicable fields/i)).toBeInTheDocument();
  });
});
