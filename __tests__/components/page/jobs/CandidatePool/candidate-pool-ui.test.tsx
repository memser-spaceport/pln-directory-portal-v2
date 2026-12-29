import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import type { CandidatePoolItem } from '@/schema/candidate-pool';
import { useCandidatePoolFilterStore } from '@/services/jobs/candidatePoolStore';

const reachOut = jest.fn();

jest.mock('next/dynamic', () => () => {
  function PdfStub() {
    return <div>pdf</div>;
  }
  return PdfStub;
});
jest.mock('@/analytics/jobs.analytics', () => ({
  useJobsAnalytics: () => ({
    onJobCandidatesPoolViewed: jest.fn(),
    onJobCandidatesPoolProfileOpened: jest.fn(),
    onJobCandidatesPoolCvOpened: jest.fn(),
    onJobCandidatesPoolReachOutSent: jest.fn(),
  }),
}));
jest.mock('@/services/jobs/hooks/useCandidatePool', () => ({
  useReachOutToCandidate: () => ({ mutate: reachOut, isPending: false }),
}));
jest.mock('@/services/members/hooks/useStoredCv', () => ({
  useStoredCv: () => ({
    data: { url: 'https://example.com/cv.pdf', fileName: 'cv.pdf', uploadedAt: '2026-01-01' },
    isLoading: false,
  }),
}));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn() }),
  usePathname: () => '/jobs/candidates',
  useSearchParams: () => new URLSearchParams(),
}));

import { CandidatePoolContent } from '@/components/page/jobs/CandidatePool/CandidatePoolContent';
import { CandidateCvModal } from '@/components/page/jobs/CandidatePool/CandidateCvModal';
import { ReachOutModal } from '@/components/page/jobs/CandidatePool/ReachOutModal';

function person(overrides: Partial<CandidatePoolItem> & Pick<CandidatePoolItem, 'uid' | 'name'>): CandidatePoolItem {
  return {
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
    searchText: 'rust',
    ...overrides,
  };
}

beforeEach(() => {
  reachOut.mockReset();
  useCandidatePoolFilterStore.getState().setAllParams(new URLSearchParams());
});

describe('candidate pool list', () => {
  const ada = person({ uid: 'ada', name: 'Ada Lovelace' });
  const bob = person({ uid: 'bob', name: 'Bob', hasCv: false, skills: ['Go'], searchText: 'go' });

  it('shows an empty pool and a filtered empty state', () => {
    const { rerender } = render(<CandidatePoolContent candidates={[]} leadTeams={[]} />);
    expect(screen.getByText('No candidates yet')).toBeInTheDocument();

    useCandidatePoolFilterStore.getState().setParam('q', 'missing');
    rerender(<CandidatePoolContent candidates={[ada]} leadTeams={[]} />);
    expect(screen.getByText('No candidates found')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'clear the filters' })).toBeInTheDocument();
  });

  it('filters the list to the skill on the rail', () => {
    useCandidatePoolFilterStore.getState().setParam('skill', 'Rust');
    render(<CandidatePoolContent candidates={[ada, bob]} leadTeams={[]} />);
    expect(screen.getByRole('link', { name: 'Ada Lovelace' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Bob' })).not.toBeInTheDocument();
    // One filter has its own ✕; "Clear all" comes with the second.
    expect(screen.getByRole('button', { name: 'Remove filter Rust' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear all' })).not.toBeInTheDocument();
  });
});

describe('candidate CV modal', () => {
  it('steps to the next CV', () => {
    const people = [person({ uid: 'ada', name: 'Ada Lovelace' }), person({ uid: 'bea', name: 'Bea' })];
    const onOpen = jest.fn();
    render(
      <CandidateCvModal
        people={people}
        openId="ada"
        onOpen={onOpen}
        onClose={jest.fn()}
        onAskAgent={jest.fn()}
        onReachOut={jest.fn()}
      />,
    );
    expect(screen.getByText('1 of 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next CV' }));
    expect(onOpen).toHaveBeenCalledWith('bea');
  });
});

describe('reach out', () => {
  it('sends the trimmed message', async () => {
    const onSend = jest.fn();
    render(
      <ReachOutModal candidate={person({ uid: 'ada', name: 'Ada Lovelace' })} onClose={jest.fn()} onSend={onSend} />,
    );
    const field = screen.getByRole('textbox', { name: 'Message' });
    fireEvent.change(field, { target: { value: '  Hello Ada  ' } });
    expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled();
    fireEvent.submit(field.closest('form')!);
    await waitFor(() => expect(onSend).toHaveBeenCalledWith(expect.objectContaining({ uid: 'ada' }), 'Hello Ada'));
  });
});
