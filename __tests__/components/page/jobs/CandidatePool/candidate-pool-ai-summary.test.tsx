import { useState, type ReactNode } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';

import { CandidatePoolResponseSchema, type CandidatePoolItem } from '@/schema/candidate-pool';
import { useCandidatePoolFilterStore } from '@/services/jobs/candidatePoolStore';

const onCvOpened = jest.fn();
const onProfileOpened = jest.fn();

jest.mock('next/dynamic', () => () => {
  const Pdf = () => <div>pdf</div>;
  return Pdf;
});
jest.mock('@/analytics/jobs.analytics', () => ({
  useJobsAnalytics: () => ({
    onJobCandidatesPoolProfileOpened: onProfileOpened,
    onJobCandidatesPoolCvOpened: onCvOpened,
    onJobCandidatesPoolReachOutSent: jest.fn(),
  }),
}));
jest.mock('@/services/jobs/hooks/useCandidatePool', () => ({
  useReachOutToCandidate: () => ({ mutate: jest.fn(), isPending: false }),
}));
jest.mock('@/services/members/hooks/useStoredCv', () => ({
  useStoredCv: () => ({ data: undefined, isLoading: false }),
}));
jest.mock('@/components/page/team-details/TeamApplicants/components/ApplicantPane', () => ({
  MemberProfilePane: ({ section }: { section: ReactNode }) => <div data-testid="profile">{section}</div>,
}));
jest.mock('@/components/common/profile/StoredCv', () => ({ CvFileCard: () => null }));

import { CandidatePoolContent } from '@/components/page/jobs/CandidatePool/CandidatePoolContent';
import { CandidateProfileView } from '@/components/page/jobs/CandidatePool/CandidateProfileView';

const AI_NOTE = 'Summaries are written by AI from CVs and bios.';
const TITLE = 'AI summary of the CV';

function person(uid: string, name: string, overrides: Partial<CandidatePoolItem> = {}): CandidatePoolItem {
  return {
    uid,
    name,
    imageUrl: null,
    title: 'Engineer',
    company: 'Lab',
    location: 'Berlin, Germany',
    country: 'Germany',
    jobSearchStatus: 'actively-looking',
    skills: ['Rust'],
    years: 4,
    joinedAt: '2026-01-01T00:00:00.000Z',
    hasCv: true,
    cvFileName: 'cv.pdf',
    completenessScore: 0.5,
    searchText: '',
    ...overrides,
  };
}

const ada = person('ada', 'Ada Lovelace', {
  aiSummary: { source: 'cv', brief: 'Backend engineer in Go.', points: ['Ledgers at Lab.', 'Go and gRPC.'] },
});
const bob = person('bob', 'Bob Stone', {
  hasCv: false,
  skills: ['Go'],
  // The backend sends no points here. The page must not show them even if it did.
  aiSummary: { source: 'profile', brief: 'Community manager.', points: ['Runs meetups.'] },
});
const cleo = person('cleo', 'Cleo Park', { aiSummary: null });
const dan = person('dan', 'Dan Reed', {
  aiSummary: { source: 'cv', brief: 'Designer.', points: ['Design systems.'] },
});

const HTML = '<img src="x" onerror="alert(1)"> <b>Go</b>';
const htmlPerson = person('html', 'Html Person', { aiSummary: { source: 'cv', brief: HTML, points: [HTML] } });

const row = (name: string) => screen.getByRole('link', { name }).closest('article')!;

beforeEach(() => {
  onCvOpened.mockReset();
  onProfileOpened.mockReset();
  window.scrollTo = jest.fn();
  useCandidatePoolFilterStore.getState().setAllParams(new URLSearchParams());
});

describe('aiSummary in the pool response', () => {
  const parse = (extra: object) => {
    const { aiSummary: _omit, ...base } = cleo;
    return CandidatePoolResponseSchema.parse({ candidates: [{ ...base, ...extra }], leadTeams: [] }).candidates[0];
  };

  it('keeps a summary', () => {
    expect(parse({ aiSummary: ada.aiSummary }).aiSummary).toEqual(ada.aiSummary);
  });

  it.each([
    ['missing', {}],
    ['null', { aiSummary: null }],
    ['not an object', { aiSummary: 'text' }],
    ['an unknown source', { aiSummary: { source: 'letter', brief: 'A.', points: [] } }],
    ['without points', { aiSummary: { source: 'cv', brief: 'A.' } }],
    ['with a blank brief', { aiSummary: { source: 'cv', brief: ' ', points: [] } }],
  ])('reads a value that is %s as no summary', (_name, extra) => {
    const item = parse(extra);
    expect(item.uid).toBe('cleo');
    expect(item.aiSummary ?? null).toBeNull();
  });
});

describe('AI summary on the list', () => {
  it('shows the sentence between the role line and the skills, clamped, for a CV and for a bio', () => {
    render(<CandidatePoolContent candidates={[ada, bob, cleo]} leadTeams={[]} />);
    for (const [name, brief] of [
      ['Ada Lovelace', 'Backend engineer in Go.'],
      ['Bob Stone', 'Community manager.'],
    ]) {
      const sentence = within(row(name)).getByText(brief);
      expect(sentence).toHaveClass('brief');
      expect(sentence.previousElementSibling).toHaveClass('roleLine');
      expect(sentence.nextElementSibling).toHaveClass('skills');
    }
    expect(row('Cleo Park').querySelector('.brief')).toBeNull();
  });

  it('says once that AI wrote them, only while a listed person has one', () => {
    const { unmount } = render(<CandidatePoolContent candidates={[ada, bob, cleo]} leadTeams={[]} />);
    expect(screen.getAllByText(AI_NOTE)).toHaveLength(1);
    unmount();

    const bioOnly = render(<CandidatePoolContent candidates={[bob, cleo]} leadTeams={[]} />);
    expect(screen.getAllByText(AI_NOTE)).toHaveLength(1);
    bioOnly.unmount();

    useCandidatePoolFilterStore.getState().setParam('skill', 'Rust');
    render(<CandidatePoolContent candidates={[bob, cleo]} leadTeams={[]} />);
    expect(row('Cleo Park')).toBeInTheDocument();
    expect(screen.queryByText(AI_NOTE)).not.toBeInTheDocument();
  });

  it('shows the points above the document in the CV window, only for a CV summary', () => {
    const { unmount } = render(<CandidatePoolContent candidates={[ada, cleo]} leadTeams={[]} />);
    fireEvent.click(within(row('Ada Lovelace')).getByRole('button', { name: 'CV' }));
    const dialog = screen.getByRole('dialog');
    const card = within(dialog).getByRole('region', { name: TITLE });
    expect(
      within(card)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Ledgers at Lab.', 'Go and gRPC.']);
    expect(card.nextElementSibling).toHaveTextContent('This CV could not be loaded.');
    // jsdom has no layout, so this only checks that the card is inside the scroller, next to the measured box.
    expect(card.parentElement).toHaveClass('page');
    expect(card.nextElementSibling).toHaveClass('pageInner');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close CV' }));
    unmount();

    render(<CandidatePoolContent candidates={[{ ...bob, hasCv: true }]} leadTeams={[]} />);
    fireEvent.click(within(row('Bob Stone')).getByRole('button', { name: 'CV' }));
    expect(within(screen.getByRole('dialog')).getByRole('heading', { name: 'Bob Stone' })).toBeInTheDocument();
    expect(screen.queryByText(TITLE)).not.toBeInTheDocument();
  });

  it('starts the next person at the top of the CV window', () => {
    render(<CandidatePoolContent candidates={[ada, dan]} leadTeams={[]} />);
    fireEvent.click(within(row('Ada Lovelace')).getByRole('button', { name: 'CV' }));
    const dialog = screen.getByRole('dialog');
    dialog.querySelector('.page')!.scrollTop = 300;
    const step = within(dialog)
      .getAllByRole('button', { name: /^(Next|Previous) CV$/ })
      .find((button) => !(button as HTMLButtonElement).disabled)!;
    fireEvent.click(step);
    expect(within(dialog).getByRole('heading', { name: 'Dan Reed' })).toBeInTheDocument();
    expect(dialog.querySelector('.page')!.scrollTop).toBe(0);
  });

  it('shows HTML in the text as text, in the row and in the CV window', () => {
    render(<CandidatePoolContent candidates={[htmlPerson]} leadTeams={[]} />);
    expect(row('Html Person').querySelector('.brief')!.textContent).toBe(HTML);
    fireEvent.click(within(row('Html Person')).getByRole('button', { name: 'CV' }));
    expect(within(screen.getByRole('dialog')).getByRole('listitem').textContent).toBe(HTML);
  });
});

describe('AI summary on the profile', () => {
  const people = [ada, bob, cleo, dan];
  const open = (candidate: CandidatePoolItem, onOpen = jest.fn()) =>
    render(<CandidateProfileView shown={people} candidate={candidate} onOpen={onOpen} onBack={jest.fn()} />);

  it('follows Job search with the source line and the points', () => {
    open(ada);
    const profile = screen.getByTestId('profile');
    const text = profile.textContent!;
    expect(text.indexOf(TITLE)).toBeGreaterThan(text.indexOf('Job search'));
    expect(within(profile).getByText('Key skills and experience, written by AI from the CV')).toBeInTheDocument();
    expect(
      within(profile)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Ledgers at Lab.', 'Go and gRPC.']);
  });

  it.each([
    ['the bio', bob],
    ['nothing', cleo],
  ])('has no section for a summary from %s', (_name, candidate) => {
    open(candidate);
    expect(screen.getByTestId('profile')).toHaveTextContent('Job search');
    expect(screen.queryByText(TITLE)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Read the full CV' })).not.toBeInTheDocument();
  });

  it('opens the CV window on that person and steps the page with it', () => {
    const onOpen = jest.fn();
    open(dan, onOpen);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Read the full CV' }));

    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByRole('heading', { name: 'Dan Reed' })).toBeInTheDocument();
    // Bob has no CV, so the window counts three people of the four.
    expect(dialog.getByText('3 of 3')).toBeInTheDocument();
    expect(onCvOpened).toHaveBeenCalledTimes(1);
    expect(onCvOpened).toHaveBeenCalledWith({ member_uid: 'dan' });

    fireEvent.click(dialog.getByRole('button', { name: 'Previous CV' }));
    expect(onOpen).toHaveBeenCalledWith('cleo');
  });

  it('shows HTML in the points as text', () => {
    render(<CandidateProfileView shown={[htmlPerson]} candidate={htmlPerson} onOpen={jest.fn()} onBack={jest.fn()} />);
    expect(within(screen.getByTestId('profile')).getByRole('listitem').textContent).toBe(HTML);
  });

  it('has no section and no card for a CV summary without points', () => {
    const noPoints = { ...ada, aiSummary: { ...ada.aiSummary!, points: [] } };
    const { unmount } = open(noPoints);
    expect(screen.getByTestId('profile')).toHaveTextContent('Job search');
    expect(screen.queryByText(TITLE)).not.toBeInTheDocument();
    unmount();

    render(<CandidatePoolContent candidates={[noPoints]} leadTeams={[]} />);
    fireEvent.click(within(row('Ada Lovelace')).getByRole('button', { name: 'CV' }));
    expect(within(screen.getByRole('dialog')).getByRole('heading', { name: 'Ada Lovelace' })).toBeInTheDocument();
    expect(screen.queryByText(TITLE)).not.toBeInTheDocument();
  });

  it('keeps the section without the button when the person has no CV', () => {
    open({ ...ada, hasCv: false });
    expect(screen.getByText(TITLE)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Read the full CV' })).not.toBeInTheDocument();
  });

  it('closes the CV window and stays on the profile', async () => {
    open(ada);
    fireEvent.click(screen.getByRole('button', { name: 'Read the full CV' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close CV' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByText('1 of 4')).toBeInTheDocument();
  });

  describe('job-candidates-pool-profile-opened', () => {
    function Page({ start }: { start: string }) {
      const [uid, setUid] = useState(start);
      const candidate = people.find((item) => item.uid === uid)!;
      return <CandidateProfileView shown={people} candidate={candidate} onOpen={setUid} onBack={jest.fn()} />;
    }
    const sent = () => onProfileOpened.mock.calls.map(([args]) => args.member_uid);
    const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

    it('goes out for the first person and for each step on the profile, back included', () => {
      render(<Page start="ada" />);
      press('Next candidate');
      press('Previous candidate');
      expect(sent()).toEqual(['ada', 'bob', 'ada']);
    });

    it('waits while the CV window covers the profile, then goes out for the person it closes on', async () => {
      render(<Page start="ada" />);
      press('Read the full CV');
      press('Next CV');
      press('Next CV');
      expect(sent()).toEqual(['ada']);
      press('Close CV');
      await waitFor(() => expect(sent()).toEqual(['ada', 'dan']));
      expect(screen.getByText('4 of 4')).toBeInTheDocument();
    });

    it('does not repeat when the CV window closes on the person it opened on', async () => {
      render(<Page start="ada" />);
      press('Read the full CV');
      press('Next CV');
      press('Previous CV');
      press('Close CV');
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(sent()).toEqual(['ada']);
    });
  });

  it('closes the CV window for the message form', async () => {
    open(ada);
    fireEvent.click(screen.getByRole('button', { name: 'Read the full CV' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Reach out' }));
    await waitFor(() => expect(screen.queryByText('1 of 3')).not.toBeInTheDocument());
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeInTheDocument();
  });
});
