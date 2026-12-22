import type { ReactNode } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';

import type { CandidatePoolItem, CandidatePoolLeadTeam } from '@/schema/candidate-pool';
import { useCandidatePoolFilterStore } from '@/services/jobs/candidatePoolStore';

const pool: { candidates: CandidatePoolItem[]; leadTeams: CandidatePoolLeadTeam[] } = { candidates: [], leadTeams: [] };

jest.mock('next/dynamic', () => () => () => null);
jest.mock('@/analytics/jobs.analytics', () => ({
  useJobsAnalytics: () => ({
    onJobCandidatesPoolLanded: jest.fn(),
    onJobCandidatesPoolViewed: jest.fn(),
    onJobCandidatesPoolCvOpened: jest.fn(),
  }),
}));
jest.mock('@/services/jobs/hooks/useCandidatePool', () => ({
  useCandidatePoolAccess: () => ({ data: { canAccess: true, leadTeams: [] }, isError: false, isSuccess: true }),
  useCandidatePool: () => ({ data: pool, error: null }),
  useReachOutToCandidate: () => ({ mutate: jest.fn(), isPending: false }),
}));
jest.mock('@/services/members/hooks/useStoredCv', () => ({
  useStoredCv: () => ({ data: undefined, isLoading: false }),
}));
jest.mock('@/components/page/jobs/CandidatePool/CandidateProfileView', () => ({ CandidateProfileView: () => null }));
jest.mock('@/components/core/dashboard-pages-layout/DashboardPagesLayout', () => ({
  __esModule: true,
  default: ({ filters, content }: { filters: ReactNode; content: ReactNode }) => (
    <>
      <aside data-testid="rail">{filters}</aside>
      <main>{content}</main>
    </>
  ),
}));
jest.mock('@/components/core/login/utils/loginRedirect', () => ({ useLoginRedirect: () => jest.fn() }));
jest.mock('@/utils/third-party.helper', () => ({ getCookiesFromClient: () => ({ authToken: 'token' }) }));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn() }),
  usePathname: () => '/jobs/candidates',
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

import { CandidatePoolPage } from '@/components/page/jobs/CandidatePool/CandidatePoolPage';

function person(uid: string, name: string, overrides: Partial<CandidatePoolItem>): CandidatePoolItem {
  return {
    uid,
    name,
    imageUrl: null,
    title: 'Engineer',
    company: 'Lab',
    location: 'Berlin, Germany',
    country: 'Germany',
    jobSearchStatus: 'actively-looking',
    skills: [],
    years: 4,
    joinedAt: '2026-01-01T00:00:00.000Z',
    hasCv: true,
    cvFileName: null,
    completenessScore: 0.5,
    searchText: '',
    ...overrides,
  };
}

function open(search = '') {
  window.history.replaceState(null, '', `/jobs/candidates${search}`);
  return render(<CandidatePoolPage />);
}

const rail = () => within(screen.getByTestId('rail'));
const list = () => within(screen.getByRole('main'));
const names = () => ['Ada', 'Bob', 'Cleo'].filter((name) => list().queryByRole('link', { name }) !== null);
const heading = () => list().getAllByRole('heading', { level: 1 })[1];

beforeEach(() => {
  useCandidatePoolFilterStore.getState().setAllParams(new URLSearchParams());
  pool.leadTeams = [];
  pool.candidates = [
    person('ada', 'Ada', { skills: ['Rust'] }),
    person('bob', 'Bob', { skills: ['Go'], hasCv: false }),
    person('cleo', 'Cleo', { skills: ['Go'] }),
  ];
});

describe('candidate pool CV filter', () => {
  it('filters the list, the count, the applied filters and the address from the rail', async () => {
    open();
    expect(names()).toEqual(['Ada', 'Bob', 'Cleo']);
    expect(rail().getByText('CV')).toBeInTheDocument();

    fireEvent.click(rail().getByRole('checkbox', { name: 'With CV' }));
    expect(names()).toEqual(['Ada', 'Cleo']);
    expect(heading()).toHaveTextContent('Candidates (2 candidates)');
    expect(list().getByRole('button', { name: 'Remove filter With CV' })).toBeInTheDocument();
    await waitFor(() => expect(window.location.search).toBe('?cv=yes'));

    fireEvent.click(rail().getByRole('checkbox', { name: 'No CV' }));
    expect(names()).toEqual(['Ada', 'Bob', 'Cleo']);

    fireEvent.click(rail().getByRole('checkbox', { name: 'With CV' }));
    expect(names()).toEqual(['Bob']);
    await waitFor(() => expect(window.location.search).toBe('?cv=no'));
  });

  it('counts the whole pool for each option, whatever is filtered', () => {
    open('?skill=Rust');
    const row = (name: string) => rail().getByRole('checkbox', { name }).parentElement!.parentElement!;
    expect(row('With CV').textContent).toBe('With CV2');
    expect(row('No CV').textContent).toBe('No CV1');
  });

  it('comes right after the open roles and before the skills', () => {
    pool.leadTeams = [{ uid: 'lab', name: 'Lab', openRoles: [{ uid: 'r1', title: 'Rust Engineer' }] }];
    open();
    const text = screen.getByTestId('rail').textContent!;
    const order = ["Lab's open roles", 'With CV', 'Skills', 'Job Search Status', 'Location'].map((title) =>
      text.indexOf(title),
    );
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('reads the filter from the address', () => {
    open('?cv=no');
    expect(rail().getByRole('checkbox', { name: 'No CV' })).toBeChecked();
    expect(rail().getByRole('checkbox', { name: 'With CV' })).not.toBeChecked();
    expect(names()).toEqual(['Bob']);
  });

  it('removes one option from its applied filter, and all of them with Clear all', async () => {
    open('?cv=yes&skill=Go&sort=newest');
    expect(names()).toEqual(['Cleo']);

    fireEvent.click(list().getByRole('button', { name: 'Remove filter With CV' }));
    expect(names()).toEqual(['Bob', 'Cleo']);
    expect(rail().getByRole('checkbox', { name: 'With CV' })).not.toBeChecked();

    fireEvent.click(rail().getByRole('checkbox', { name: 'No CV' }));
    expect(names()).toEqual(['Bob']);
    fireEvent.click(list().getByRole('button', { name: 'Clear all' }));
    expect(names()).toEqual(['Ada', 'Bob', 'Cleo']);
    expect(rail().getByRole('checkbox', { name: 'No CV' })).not.toBeChecked();
    await waitFor(() => expect(window.location.search).toBe('?sort=newest'));
  });

  it('shows the filtered empty state when nobody matches', () => {
    open('?skill=Rust&cv=no');
    expect(list().getByText('No candidates found')).toBeInTheDocument();
    fireEvent.click(list().getByRole('button', { name: 'clear the filters' }));
    expect(names()).toEqual(['Ada', 'Bob', 'Cleo']);
  });

  it('marks the "Sort by:" text of the mobile bar, so a phone can hide it', () => {
    open();
    expect(
      list()
        .getAllByText('Sort by:')
        .map((label) => label.className),
    ).toEqual(['sortByLabel mobileSortLabel', 'sortByLabel']);
  });

  it('filters from the mobile sheet and counts on its button', async () => {
    open();
    await act(async () => {
      fireEvent.click(list().getByRole('button', { name: 'Filters' }));
    });
    const sheet = within(await screen.findByRole('dialog'));
    fireEvent.click(sheet.getByRole('checkbox', { name: 'No CV' }));
    expect(useCandidatePoolFilterStore.getState().params.get('cv')).toBe('no');
    fireEvent.click(sheet.getByRole('button', { name: 'Apply filters' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(names()).toEqual(['Bob']);
    expect(list().getByRole('button', { name: /^Filters/ })).toHaveTextContent('(1)');
  });
});
