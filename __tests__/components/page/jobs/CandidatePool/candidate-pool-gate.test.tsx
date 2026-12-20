import type { ReactNode } from 'react';
import { render, waitFor } from '@testing-library/react';

import { CandidatePoolHttpError } from '@/services/jobs/candidate-pool.service';
import type { CandidatePoolItem, CandidatePoolResponse } from '@/schema/candidate-pool';

const replace = jest.fn();
const loginRedirect = jest.fn();
const onJobCandidatesPoolLanded = jest.fn();
const onJobCandidatesPoolViewed = jest.fn();
const searchParams = { current: new URLSearchParams() };
const gate = {
  authToken: 'token' as string | undefined,
  access: {
    data: undefined as { canAccess: boolean; leadTeams: [] } | undefined,
    isError: false,
    isSuccess: false,
  },
  pool: {
    data: undefined as CandidatePoolResponse | undefined,
    error: null as CandidatePoolHttpError | null,
  },
};

jest.mock('@/components/page/jobs/CandidatePool/CandidatePoolContent', () => ({
  CandidatePoolContent: () => null,
}));
jest.mock('@/components/page/jobs/CandidatePool/CandidateProfileView', () => ({
  CandidateProfileView: () => null,
}));
jest.mock('@/components/page/jobs/CandidatePool/CandidatePoolFilters', () => ({
  CandidatePoolFilters: () => null,
}));
jest.mock('@/components/core/dashboard-pages-layout/DashboardPagesLayout', () => ({
  __esModule: true,
  default: ({ content }: { content: ReactNode }) => content,
}));
jest.mock('@/components/common/filters/FilterStoreUrlSync/FilterStoreUrlSync', () => ({
  FilterStoreUrlSync: ({ children }: { children: ReactNode }) => children,
}));
jest.mock('@/services/jobs/hooks/useCandidatePool', () => ({
  useCandidatePoolAccess: () => gate.access,
  useCandidatePool: () => gate.pool,
}));
jest.mock('@/utils/third-party.helper', () => ({
  getCookiesFromClient: () => ({ authToken: gate.authToken }),
}));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
  usePathname: () => '/jobs/candidates',
  useSearchParams: () => searchParams.current,
}));
jest.mock('@/components/core/login/utils/loginRedirect', () => ({
  useLoginRedirect: () => loginRedirect,
}));
jest.mock('@/analytics/jobs.analytics', () => ({
  useJobsAnalytics: () => ({ onJobCandidatesPoolLanded, onJobCandidatesPoolViewed }),
}));

import { CandidatePoolPage } from '@/components/page/jobs/CandidatePool/CandidatePoolPage';

const EMAIL_SEARCH = 'utm_source=job_candidates_announcement_email&utm_medium=email';
const MODAL_SEARCH = 'utm_source=job_candidates_announcement_modal&utm_medium=modal';
const EMAIL_ARRIVAL = {
  source: 'email' as const,
  utm_source: 'job_candidates_announcement_email',
  utm_medium: 'email',
  utm_campaign: null,
  utm_term: null,
  utm_content: null,
};
const MODAL_ARRIVAL = {
  source: 'modal' as const,
  utm_source: 'job_candidates_announcement_modal',
  utm_medium: 'modal',
  utm_campaign: null,
  utm_term: null,
  utm_content: null,
};
const ORGANIC_ARRIVAL = {
  source: 'organic' as const,
  utm_source: null,
  utm_medium: null,
  utm_campaign: null,
  utm_term: null,
  utm_content: null,
};

const ADA: CandidatePoolItem = {
  uid: 'ada',
  name: 'Ada Lovelace',
  imageUrl: null,
  title: 'Engineer',
  company: 'Lab',
  location: 'Berlin, Germany',
  country: 'Germany',
  jobSearchStatus: 'actively-looking',
  skills: ['Rust'],
  years: 4,
  joinedAt: '2026-01-01T00:00:00.000Z',
  hasCv: false,
  cvFileName: null,
  completenessScore: 0.5,
  searchText: 'rust',
};
const POOL: CandidatePoolResponse = { candidates: [ADA], leadTeams: [] };

function setLocation(search = '') {
  window.history.replaceState({}, '', `/jobs/candidates${search ? `?${search}` : ''}`);
  searchParams.current = new URLSearchParams(search);
}

function allowPool() {
  gate.access = { data: { canAccess: true, leadTeams: [] }, isError: false, isSuccess: true };
  gate.pool = { data: POOL, error: null };
}

beforeEach(() => {
  replace.mockReset();
  loginRedirect.mockReset();
  onJobCandidatesPoolLanded.mockReset();
  onJobCandidatesPoolViewed.mockReset();
  gate.authToken = 'token';
  gate.access = { data: undefined, isError: false, isSuccess: false };
  gate.pool = { data: undefined, error: null };
  setLocation();
});

describe('candidate pool access', () => {
  it('sends a signed-out visitor to sign in', async () => {
    gate.authToken = undefined;
    render(<CandidatePoolPage />);
    await waitFor(() => expect(loginRedirect).toHaveBeenCalledWith({ replace: true }));
  });

  it('sends an ineligible member to the job board', async () => {
    gate.access = { data: { canAccess: false, leadTeams: [] }, isError: false, isSuccess: true };
    render(<CandidatePoolPage />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/jobs'));
  });
});

describe('candidate pool landing attribution', () => {
  it('records a signed-out email arrival and keeps the UTM params for sign-in', async () => {
    gate.authToken = undefined;
    setLocation(EMAIL_SEARCH);
    render(<CandidatePoolPage />);
    await waitFor(() =>
      expect(onJobCandidatesPoolLanded).toHaveBeenCalledWith({ ...EMAIL_ARRIVAL, outcome: 'sign_in_required' }),
    );
    expect(loginRedirect).toHaveBeenCalledWith({ replace: true });
    expect(window.location.search).toBe(`?${EMAIL_SEARCH}`);
    expect(onJobCandidatesPoolViewed).not.toHaveBeenCalled();
  });

  it('does not record or re-open sign-in on a Privy OAuth return', async () => {
    gate.authToken = undefined;
    setLocation(`${EMAIL_SEARCH}&privy_oauth_code=c&privy_oauth_state=s&privy_oauth_provider=google`);
    render(<CandidatePoolPage />);
    await waitFor(() => expect(loginRedirect).not.toHaveBeenCalled());
    expect(onJobCandidatesPoolLanded).not.toHaveBeenCalled();
  });

  it('records an ineligible email arrival before sending the member to the job board', async () => {
    setLocation(EMAIL_SEARCH);
    gate.access = { data: { canAccess: false, leadTeams: [] }, isError: false, isSuccess: true };
    render(<CandidatePoolPage />);
    await waitFor(() =>
      expect(onJobCandidatesPoolLanded).toHaveBeenCalledWith({ ...EMAIL_ARRIVAL, outcome: 'access_denied' }),
    );
    expect(replace).toHaveBeenCalledWith('/jobs');
    expect(onJobCandidatesPoolViewed).not.toHaveBeenCalled();
  });

  it('records a 401 pool error as access denied', async () => {
    setLocation(EMAIL_SEARCH);
    gate.access = { data: { canAccess: true, leadTeams: [] }, isError: false, isSuccess: true };
    gate.pool = { data: undefined, error: new CandidatePoolHttpError(401) };
    render(<CandidatePoolPage />);
    await waitFor(() =>
      expect(onJobCandidatesPoolLanded).toHaveBeenCalledWith({ ...EMAIL_ARRIVAL, outcome: 'access_denied' }),
    );
    expect(replace).toHaveBeenCalledWith('/jobs');
  });

  it.each([
    ['email', EMAIL_SEARCH, EMAIL_ARRIVAL],
    ['modal', MODAL_SEARCH, MODAL_ARRIVAL],
    ['organic', '', ORGANIC_ARRIVAL],
  ] as const)('records an eligible %s view and strips UTM params', async (_label, search, arrival) => {
    setLocation(search ? `${search}&q=rust` : 'q=rust');
    allowPool();
    render(<CandidatePoolPage />);
    await waitFor(() => expect(onJobCandidatesPoolLanded).toHaveBeenCalledWith({ ...arrival, outcome: 'allowed' }));
    expect(onJobCandidatesPoolViewed).toHaveBeenCalledWith({ candidate_count: 1, ...arrival });
    expect(window.location.search).toBe('?q=rust');
  });

  it('records a later view on the cleaned URL as organic', async () => {
    setLocation(`${EMAIL_SEARCH}&q=rust`);
    allowPool();
    const { unmount } = render(<CandidatePoolPage />);
    await waitFor(() => expect(onJobCandidatesPoolViewed).toHaveBeenCalledTimes(1));
    unmount();
    onJobCandidatesPoolLanded.mockReset();
    onJobCandidatesPoolViewed.mockReset();
    searchParams.current = new URLSearchParams(window.location.search);
    render(<CandidatePoolPage />);
    await waitFor(() =>
      expect(onJobCandidatesPoolViewed).toHaveBeenCalledWith({ candidate_count: 1, ...ORGANIC_ARRIVAL }),
    );
    expect(onJobCandidatesPoolLanded).toHaveBeenCalledWith({ ...ORGANIC_ARRIVAL, outcome: 'allowed' });
  });
});
