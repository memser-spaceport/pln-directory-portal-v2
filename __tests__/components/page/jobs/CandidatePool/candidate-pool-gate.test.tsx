import { render, waitFor } from '@testing-library/react';

const replace = jest.fn();
const loginRedirect = jest.fn();
const gate = {
  authToken: 'token' as string | undefined,
  access: {
    data: undefined as { canAccess: boolean; leadTeams: [] } | undefined,
    isError: false,
    isSuccess: false,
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
jest.mock('@/services/jobs/hooks/useCandidatePool', () => ({
  useCandidatePoolAccess: () => gate.access,
  useCandidatePool: () => ({ data: undefined, error: null }),
}));
jest.mock('@/utils/third-party.helper', () => ({
  getCookiesFromClient: () => ({ authToken: gate.authToken }),
}));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
  usePathname: () => '/jobs/candidates',
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock('@/components/core/login/utils/loginRedirect', () => ({
  useLoginRedirect: () => loginRedirect,
}));
jest.mock('@/analytics/jobs.analytics', () => ({
  useJobsAnalytics: () => ({ onJobCandidatesPoolViewed: jest.fn() }),
}));

import { CandidatePoolPage } from '@/components/page/jobs/CandidatePool/CandidatePoolPage';

beforeEach(() => {
  replace.mockReset();
  loginRedirect.mockReset();
  gate.authToken = 'token';
  gate.access = { data: undefined, isError: false, isSuccess: false };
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
