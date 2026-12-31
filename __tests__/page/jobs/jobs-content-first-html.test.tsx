import '@testing-library/jest-dom';
import type { ReactElement, ReactNode } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/* LAB-3835: on a page load the server passes the member's job alert and banner, so the list does not move when the
   browser learns them. */

jest.unmock('@tanstack/react-query');

let mockParams = new URLSearchParams();
const mockReplace = jest.fn();
jest.mock('next/navigation', () => ({
  useSearchParams: () => mockParams,
  usePathname: () => '/jobs',
  useRouter: () => ({ replace: mockReplace, push: jest.fn() }),
}));
jest.mock('react-infinite-scroll-component', () => ({
  __esModule: true,
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
jest.mock('@/analytics/jobs.analytics', () => {
  const analytics = new Proxy({}, { get: () => () => {} });
  return { useJobsAnalytics: () => analytics };
});
jest.mock('@/services/jobs/constants', () => ({
  ...jest.requireActual('@/services/jobs/constants'),
  SHOW_JOB_BOARD_APPLY: true,
}));
jest.mock('@/services/jobs/hooks/useJobsQueries', () => ({
  useInfiniteJobsList: () => ({
    groups: [{ team: { uid: 't1', name: 'Team' }, totalRoles: 1, roles: [] }],
    totalGroups: 1,
    totalRoles: 1,
  }),
}));
jest.mock('@/services/jobs/hooks/useTeamInterest', () => ({ useMarkTeamInterest: () => ({ isPending: false }) }));
jest.mock('@/services/jobs/hooks/useJobsParamsUpdater', () => ({ useJobsParamsUpdater: () => ({}) }));
jest.mock('@/components/page/jobs/hooks/useMemberTeamUids', () => ({ useMemberTeamUids: () => new Set<string>() }));
const mockListAlerts = jest.fn();
jest.mock('@/services/job-alerts/job-alerts.service', () => ({ listJobAlerts: () => mockListAlerts() }));
const mockFetch = jest.fn();
jest.mock('@/utils/fetch-wrapper', () => ({ customFetch: () => mockFetch() }));
jest.mock('@/components/common/filters/SortDropdown/SortDropdown', () => ({ SortDropdown: () => null }));
jest.mock('@/components/page/jobs/SubmitRoleModal/SubmitRoleModal', () => ({ SubmitRoleModal: () => null }));
jest.mock('@/components/page/jobs/OpenRoleInterestModal/OpenRoleInterestModal', () => ({
  OpenRoleInterestModal: () => null,
}));
jest.mock('@/services/auth/store', () => ({ useCurrentUserStore: () => null }));
jest.mock('@/services/jobs/hooks/useJobSubmissions', () => ({
  useJobSubmissions: () => ({ data: [] }),
  useCanSubmitRole: () => ({ canSubmit: false }),
  useReviewSubmissions: () => ({ data: [] }),
}));
const LOADING = { viewer: 'resolving', memberUid: 'u1', candidate: null, isSettled: false };
let mockViewer: object = LOADING;
jest.mock('@/components/page/jobs/hooks/useJobApplySurface', () => ({
  useJobApplySurface: () => ({ viewer: mockViewer, flow: {}, applyProps: undefined, controller: null }),
}));
let mockHasCv: boolean | undefined;
jest.mock('@/services/members/hooks/useHasStoredCv', () => ({
  ...jest.requireActual('@/services/members/hooks/useHasStoredCv'),
  useHasStoredCv: () => mockHasCv,
}));
jest.mock('@/components/core/ToastContainer', () => ({ toast: {} }));
jest.mock('@/components/core/error', () => ({ __esModule: true, default: () => null }));
jest.mock('@/components/page/jobs/TeamGroupCard', () => ({ __esModule: true, default: () => <p>a role</p> }));
jest.mock('@/components/page/jobs/JobsMobileFilters', () => ({ __esModule: true, default: () => null }));
jest.mock('@/components/page/team-details/TeamNews', () => ({ TeamNewsModal: () => null }));
jest.mock('@/services/team-news/hooks/useTeamNewsCounts', () => ({ useTeamNewsCounts: () => {} }));
jest.mock('@/hooks/useIsMobile', () => ({ useIsMobile: () => false }));
jest.mock('@/components/core/login/utils', () => ({ useLoginRedirect: () => () => {} }));

import JobsContent from '@/app/jobs/(jobs-page)/@content/JobsContent';
import type { ServerBoardViewer } from '@/services/jobs/server-board-viewer';
import type { IUserInfo } from '@/types/shared.types';

const ALERTS = {
  items: [
    {
      uid: 'a1',
      name: 'Mine',
      filterState: { roleCategory: ['Engineering'], seniority: [], focus: [], location: [], workMode: [] },
      createdAt: '',
      updatedAt: '',
    },
  ],
  total: 1,
};
const LISTED: ServerBoardViewer = {
  viewer: 'profile-ready',
  jobSearchStatus: 'actively-looking',
  profileComplete: true,
  jobAspirant: true,
  allSectionsFilled: true,
  candidate: { name: 'Ada Example', role: 'Engineer', imageUrl: null },
  hasCv: true,
};

const setup = (query: string, props: object = {}) => {
  mockParams = new URLSearchParams(query);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const ui = (): ReactElement => (
    <QueryClientProvider client={client}>
      <JobsContent userInfo={{ uid: 'u1' } as IUserInfo} isLoggedIn {...props} />
    </QueryClientProvider>
  );
  const view = render(ui());
  return { client, show: () => view.rerender(ui()) };
};
const indicator = () => screen.queryByText(/Showing jobs for your job alert/);
const offer = () => screen.queryByText(/Get an email when new roles match/);

beforeEach(() => {
  mockReplace.mockClear();
  mockViewer = LOADING;
  mockHasCv = undefined;
  // The browser's own read has not come back.
  mockListAlerts.mockReset().mockReturnValue(new Promise(() => {}));
});

describe('the board on a page load (LAB-3835)', () => {
  it("shows the line of the member's alert from the start, and no offer to set one", () => {
    const { client } = setup('roleCategory=Engineering', { serverAlerts: ALERTS });
    expect(indicator()).toBeInTheDocument();
    expect(offer()).not.toBeInTheDocument();
    // The query cache is shared by every request on the server: one member's alert must not get into it.
    expect(client.getQueriesData({}).every(([, data]) => data === undefined)).toBe(true);
  });

  it("keeps the browser's own answer when it comes", async () => {
    mockListAlerts.mockResolvedValue({ items: [], total: 0 });
    setup('roleCategory=Engineering', { serverAlerts: ALERTS });
    await waitFor(() => expect(offer()).toBeInTheDocument());
    expect(indicator()).not.toBeInTheDocument();
  });

  it('does not bring the filters back when the member clears them', () => {
    const { show } = setup('roleCategory=Engineering', { serverAlerts: ALERTS });
    mockParams = new URLSearchParams();
    show();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  // The board's Remote is both work modes; an alert set elsewhere can have one of them (`/jobs?workplaceType=remote`).
  it.each([[['remote']], [['distributed']], [['distributed', 'remote']]])(
    'knows its own filters for an alert with the work mode %j',
    (workMode) => {
      const filterState = { roleCategory: [], seniority: [], focus: [], location: [], workMode };
      const { show } = setup('workplaceType=remote', {
        serverAlerts: { items: [{ ...ALERTS.items[0], filterState }], total: 1 },
      });
      expect(indicator()).toBeInTheDocument();
      mockParams = new URLSearchParams();
      show();
      expect(mockReplace).not.toHaveBeenCalled();
    },
  );

  it('applies the alert, as before, when the member clears other filters than its own', () => {
    const { show } = setup('roleCategory=Design', { serverAlerts: ALERTS });
    mockParams = new URLSearchParams();
    show();
    expect(mockReplace).toHaveBeenCalledWith('/jobs?roleCategory=Engineering');
  });

  it('still applies the alert after a move inside the app', async () => {
    mockListAlerts.mockResolvedValue(ALERTS);
    setup('');
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/jobs?roleCategory=Engineering'));
  });

  it("shows the server's banner until the browser has settled, with the right button", () => {
    const { show } = setup('', { serverViewer: LISTED });
    expect(screen.getByText('Teams can find you on Candidates')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Keep your profile up to date' })).toBeInTheDocument();

    mockViewer = { ...LISTED, viewer: 'profile-incomplete', jobAspirant: false, candidate: null, isSettled: true };
    act(() => show());
    expect(screen.queryByText('Teams can find you on Candidates')).not.toBeInTheDocument();
    expect(screen.getByText(/Interested in a role here\?/)).toBeInTheDocument();
  });

  it('shows no banner while neither side knows the member', () => {
    setup('');
    expect(screen.queryByRole('button', { name: /profile/i })).not.toBeInTheDocument();
  });

  it("gives the browser's own answer every filter list too", async () => {
    const { listJobAlerts } = jest.requireActual('@/services/job-alerts/job-alerts.service');
    mockFetch.mockResolvedValue({ ok: true, json: async () => ({ items: [{ uid: 'a1' }], total: 1 }) });
    mockListAlerts.mockReturnValue(listJobAlerts());
    setup('roleCategory=Engineering');
    expect(await screen.findByText(/These filters differ from your job alert/)).toBeInTheDocument();
  });
});
