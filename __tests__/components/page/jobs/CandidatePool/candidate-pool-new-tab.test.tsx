import type { ReactNode } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';

import type { CandidatePoolItem } from '@/schema/candidate-pool';
import { encodeFilterValues } from '@/services/filters/encodeFilterValues';

const replace = jest.fn();
const push = jest.fn();
const analytics = {
  onJobCandidatesPoolLanded: jest.fn(),
  onJobCandidatesPoolViewed: jest.fn(),
  onJobCandidatesPoolProfileOpened: jest.fn(),
  onJobCandidatesPoolCvOpened: jest.fn(),
  onJobCandidatesPoolReachOutSent: jest.fn(),
};
const auth = { token: 'token' as string | undefined };
const access = {
  current: { data: { canAccess: true, leadTeams: [] } as object | undefined, isError: false, isSuccess: true },
};

jest.mock('next/dynamic', () => () => () => null);
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push }),
  usePathname: () => '/jobs/candidates',
  useSearchParams: () => new URLSearchParams(window.location.search),
}));
jest.mock('@/analytics/jobs.analytics', () => ({ useJobsAnalytics: () => analytics }));
jest.mock('@/utils/third-party.helper', () => ({ getCookiesFromClient: () => ({ authToken: auth.token }) }));
jest.mock('@/services/jobs/hooks/useCandidatePool', () => ({
  useCandidatePoolAccess: () => access.current,
  useCandidatePool: () => ({ data: mockPool, error: null }),
  useReachOutToCandidate: () => ({ mutate: jest.fn(), isPending: false }),
}));
jest.mock('@/services/members/hooks/useStoredCv', () => ({
  useStoredCv: () => ({ data: undefined, isLoading: false }),
}));
jest.mock('@/components/page/team-details/TeamApplicants/components/ApplicantPane', () => ({
  MemberProfilePane: ({ memberUid }: { memberUid: string }) => <div data-testid="profile">{memberUid}</div>,
}));
jest.mock('@/components/page/jobs/CandidatePool/CandidatePoolFilters', () => ({ CandidatePoolFilters: () => null }));
jest.mock('@/components/page/jobs/CandidatePool/CandidatePoolMobileFilters', () => ({
  CandidatePoolMobileFilters: () => null,
}));
jest.mock('@/components/core/dashboard-pages-layout/DashboardPagesLayout', () => ({
  __esModule: true,
  default: ({ content }: { content: ReactNode }) => content,
}));

import { CandidatePoolPage } from '@/components/page/jobs/CandidatePool/CandidatePoolPage';

function person(uid: string, name: string, joinedAt: string, skill: string, score: number): CandidatePoolItem {
  return {
    uid,
    name,
    imageUrl: null,
    title: 'Engineer',
    company: 'Lab',
    location: 'Berlin, Germany',
    country: 'Germany',
    jobSearchStatus: 'actively-looking',
    skills: [skill],
    years: 4,
    joinedAt,
    hasCv: true,
    cvFileName: 'cv.pdf',
    completenessScore: score,
    searchText: 'protocol',
  };
}

// Newest first: cy, bob (Go), ada. Most complete first: ada, bob, cy. So the default sort gives another order.
const mockPool = {
  candidates: [
    person('ada', 'Ada Lovelace', '2026-01-01T00:00:00.000Z', 'Rust, C++', 0.9),
    person('bob', 'Bob Go', '2026-01-02T00:00:00.000Z', 'Go', 0.5),
    person('cy', 'Cy Young', '2026-01-03T00:00:00.000Z', 'Rust, C++', 0.1),
  ],
  leadTeams: [],
};

const LIST = new URLSearchParams({
  q: 'protocol',
  role: encodeFilterValues(['Protocol Engineer']),
  skill: encodeFilterValues(['Rust, C++']),
  status: encodeFilterValues(['actively-looking']),
  country: encodeFilterValues(['Germany']),
  sort: 'newest',
}).toString();
const UTM = 'utm_source=job_candidates_announcement_email&utm_medium=email';

const openSpy = jest.fn();
const scrollSpy = jest.fn();

function visit(search: string) {
  window.history.replaceState({}, '', `/jobs/candidates${search ? `?${search}` : ''}`);
  return render(<CandidatePoolPage />);
}

const row = (name: string) => screen.getByRole('link', { name }).closest('article')!;
const query = (href: string) => Object.fromEntries(new URL(href, 'https://x.test').searchParams);

beforeEach(() => {
  jest.clearAllMocks();
  auth.token = 'token';
  access.current = { data: { canAccess: true, leadTeams: [] }, isError: false, isSuccess: true };
  window.open = openSpy;
  window.scrollTo = scrollSpy;
});

describe('opening a person from the list', () => {
  it('links the name to the profile in a new tab, over the same search, filters and sort', () => {
    visit(LIST);
    const link = screen.getByRole('link', { name: 'Ada Lovelace' });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link.getAttribute('href')).toMatch(/^\/jobs\/candidates\?/);
    expect(query(link.getAttribute('href')!)).toEqual({ ...query(`/?${LIST}`), open: 'ada' });
  });

  it('does not carry the landing UTM params into the profile tab', () => {
    visit(`${LIST}&${UTM}&dialog=x`);
    const href = screen.getByRole('link', { name: 'Ada Lovelace' }).getAttribute('href')!;
    expect(query(href)).toEqual({ ...query(`/?${LIST}`), open: 'ada' });
  });

  it('opens the same address in one new tab when the row is pressed', () => {
    visit(LIST);
    fireEvent.click(row('Ada Lovelace'));
    const href = screen.getByRole('link', { name: 'Ada Lovelace' }).getAttribute('href');
    expect(openSpy).toHaveBeenCalledTimes(1);
    expect(openSpy).toHaveBeenCalledWith(href, '_blank', 'noopener,noreferrer');
  });

  it('opens no tab when the row is pressed while text is selected', () => {
    visit(LIST);
    window.getSelection()!.selectAllChildren(within(row('Ada Lovelace')).getByText(/Engineer · Lab/));
    fireEvent.click(row('Ada Lovelace'));
    expect(openSpy).not.toHaveBeenCalled();
    window.getSelection()!.removeAllRanges();
    fireEvent.click(row('Ada Lovelace'));
    expect(openSpy).toHaveBeenCalledTimes(1);
  });

  it('leaves the name to the browser, so a press does not open two tabs', () => {
    visit(LIST);
    fireEvent.click(screen.getByRole('link', { name: 'Ada Lovelace' }));
    expect(openSpy).not.toHaveBeenCalled();
  });

  it('leaves the list tab as it was', () => {
    jest.useFakeTimers();
    try {
      visit(LIST);
      act(() => jest.advanceTimersByTime(1000));
      const pushState = jest.spyOn(window.history, 'pushState');
      const replaceState = jest.spyOn(window.history, 'replaceState');
      fireEvent.click(row('Ada Lovelace'));
      fireEvent.click(screen.getByRole('link', { name: 'Cy Young' }));
      act(() => jest.advanceTimersByTime(1000));
      expect(window.location.search).toBe(`?${LIST}`);
      expect(pushState).not.toHaveBeenCalled();
      expect(replaceState).not.toHaveBeenCalled();
      expect(push).not.toHaveBeenCalled();
      expect(replace).not.toHaveBeenCalled();
      expect(scrollSpy).not.toHaveBeenCalled();
      expect(screen.queryByTestId('profile')).not.toBeInTheDocument();
      expect(screen.getAllByRole('article')).toHaveLength(2);
      expect(analytics.onJobCandidatesPoolProfileOpened).not.toHaveBeenCalled();
      pushState.mockRestore();
      replaceState.mockRestore();
    } finally {
      jest.useRealTimers();
    }
  });

  it('keeps CV and Reach out in the list tab', async () => {
    visit(LIST);
    fireEvent.click(within(row('Ada Lovelace')).getByRole('button', { name: 'CV' }));
    expect(analytics.onJobCandidatesPoolCvOpened).toHaveBeenCalledWith({ member_uid: 'ada' });
    fireEvent.click(await screen.findByRole('button', { name: 'Close CV' }));
    fireEvent.click(within(row('Ada Lovelace')).getByRole('button', { name: 'Reach out' }));
    expect(await screen.findByText('Reach out to Ada Lovelace')).toBeInTheDocument();
    expect(openSpy).not.toHaveBeenCalled();
  });

  it('keeps the list when a later access check fails', () => {
    const { rerender } = visit(LIST);
    access.current = { ...access.current, isError: true, isSuccess: false };
    rerender(<CandidatePoolPage />);
    expect(replace).not.toHaveBeenCalled();
    expect(screen.getAllByRole('article')).toHaveLength(2);
  });
});

describe('a viewer the pool does not let in', () => {
  it.each([
    ['the first access check fails', undefined],
    ['the last answer was no and the refetch fails', { canAccess: false, leadTeams: [] }],
  ])('goes to the job board when %s', (_name, data) => {
    access.current = { data, isError: true, isSuccess: false };
    visit(LIST);
    expect(replace).toHaveBeenCalledWith('/jobs');
    expect(analytics.onJobCandidatesPoolLanded).toHaveBeenCalledWith(
      expect.objectContaining({ outcome: 'access_denied' }),
    );
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });
});

describe('the profile tab', () => {
  it('steps through the filtered, sorted list, then goes back to it', async () => {
    visit(`${LIST}&open=cy`);
    expect(screen.getByTestId('profile')).toHaveTextContent('cy');
    expect(screen.getByText('1 of 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous candidate' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Next candidate' }));
    expect(screen.getByTestId('profile')).toHaveTextContent('ada');
    expect(screen.getByText('2 of 2')).toBeInTheDocument();
    await waitFor(() => expect(query(window.location.href).open).toBe('ada'));

    fireEvent.click(screen.getByRole('button', { name: 'Back to candidates' }));
    expect(screen.getAllByRole('article')).toHaveLength(2);
    await waitFor(() => expect(window.location.search).toBe(`?${LIST}`));
  });

  it('records the profile once and is not an arrival on the list, also after Back to candidates', () => {
    visit(`${LIST}&open=ada`);
    expect(analytics.onJobCandidatesPoolProfileOpened).toHaveBeenCalledTimes(1);
    expect(analytics.onJobCandidatesPoolProfileOpened).toHaveBeenCalledWith({ member_uid: 'ada' });
    fireEvent.click(screen.getByRole('button', { name: 'Back to candidates' }));
    expect(screen.getAllByRole('article')).toHaveLength(2);
    expect(analytics.onJobCandidatesPoolLanded).not.toHaveBeenCalled();
    expect(analytics.onJobCandidatesPoolViewed).not.toHaveBeenCalled();
  });

  it('still records an arrival on a tagged profile address', () => {
    visit(`open=ada&${UTM}`);
    expect(analytics.onJobCandidatesPoolLanded).toHaveBeenCalledWith(
      expect.objectContaining({ source: 'email', outcome: 'allowed' }),
    );
    expect(analytics.onJobCandidatesPoolViewed).toHaveBeenCalledTimes(1);
  });

  it('records an arrival when the person is not in the list, because the list shows', () => {
    visit('open=gone');
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(analytics.onJobCandidatesPoolViewed).toHaveBeenCalledTimes(1);
  });

  it('sends a signed-out visitor to sign-in with the profile address', () => {
    auth.token = undefined;
    access.current = { data: undefined, isError: false, isSuccess: false };
    visit(`${LIST}&open=ada`);
    const [href] = replace.mock.calls[0];
    expect(href).toMatch(/#login$/);
    expect(query(href)).toEqual({ ...query(`/?${LIST}`), open: 'ada' });
    expect(screen.queryByTestId('profile')).not.toBeInTheDocument();
  });

  it('sends an ineligible member to the job board', () => {
    access.current = { data: { canAccess: false, leadTeams: [] }, isError: false, isSuccess: true };
    visit(`${LIST}&open=ada`);
    expect(replace).toHaveBeenCalledWith('/jobs');
    expect(screen.queryByTestId('profile')).not.toBeInTheDocument();
  });
});
