import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import type { ReactNode } from 'react';

/* LAB-3603 QA follow-up (Quinn, LAB-3603 comment 5c873d6c): the Directory Admin In review queue on the board
   applies the search and the filters, and the header counts the rows it shows. Mock data only. */

let mockParams = new URLSearchParams();
jest.mock('next/navigation', () => ({
  useSearchParams: () => mockParams,
  usePathname: () => '/jobs',
  useRouter: () => ({ replace: jest.fn(), push: jest.fn() }),
}));
jest.mock('react-infinite-scroll-component', () => ({
  __esModule: true,
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
jest.mock('@/analytics/jobs.analytics', () => ({
  useJobsAnalytics: () => new Proxy({}, { get: () => jest.fn() }),
}));
const mockBoardGroups = [
  {
    team: { uid: 'team-pub', name: 'Public Team', logoUrl: null, focusAreas: [], subFocusAreas: [] },
    totalRoles: 1,
    roles: [],
  },
];
let mockPublicState: { isLoading: boolean; isError: boolean; groups?: unknown[] } = {
  isLoading: false,
  isError: false,
};
jest.mock('@/services/jobs/hooks/useJobsQueries', () => ({
  useInfiniteJobsList: () => ({
    groups: mockBoardGroups,
    totalGroups: 7,
    totalRoles: 11,
    hasNextPage: false,
    fetchNextPage: jest.fn(),
    isFetchingNextPage: false,
    ...mockPublicState,
  }),
}));
jest.mock('@/services/jobs/hooks/useTeamInterest', () => ({
  useMarkTeamInterest: () => ({ isPending: false, variables: undefined, mutate: jest.fn() }),
}));
jest.mock('@/services/jobs/hooks/useJobsParamsUpdater', () => ({
  useJobsParamsUpdater: () => ({ setParam: jest.fn() }),
}));
jest.mock('@/components/page/jobs/hooks/useMemberTeamUids', () => ({ useMemberTeamUids: () => new Set<string>() }));
jest.mock('@/services/job-alerts/hooks/useCreateJobAlert', () => ({
  useCreateJobAlert: () => ({ mutateAsync: jest.fn() }),
}));
jest.mock('@/services/job-alerts/hooks/useJobAlertMatch', () => ({
  useJobAlertMatch: () => ({ userAlert: null, filtersMatchAlert: false }),
}));
jest.mock('@/components/common/filters/SortDropdown/SortDropdown', () => ({ SortDropdown: () => null }));
jest.mock('@/components/page/jobs/SubmitRoleModal/SubmitRoleModal', () => ({ SubmitRoleModal: () => null }));
jest.mock('@/components/page/jobs/OpenRoleInterestModal/OpenRoleInterestModal', () => ({
  OpenRoleInterestModal: () => null,
}));
// The store viewer has not loaded yet: only the cookie says the viewer is a Directory Admin.
jest.mock('@/services/auth/store', () => ({ useCurrentUserStore: () => null }));
const mockReview = jest.fn();
jest.mock('@/services/jobs/hooks/useJobSubmissions', () => ({
  useJobSubmissions: () => ({ data: [] }),
  useCanSubmitRole: () => ({ canSubmit: false }),
  useReviewSubmissions: (...args: unknown[]) => mockReview(...args),
}));
jest.mock('@/components/page/jobs/hooks/useJobApplySurface', () => ({
  useJobApplySurface: () => ({
    viewer: { viewer: 'member' },
    flow: { onViewJob: jest.fn(), onSignUp: jest.fn(), onUpdateProfile: jest.fn() },
    applyProps: undefined,
    controller: null,
  }),
}));
jest.mock('@/components/page/jobs/JobBoardBanner/JobBoardBanner', () => ({ JobBoardBanner: () => null }));
jest.mock('@/components/core/loaders/CardsLoader', () => ({ CardsLoader: () => <div>loading</div> }));
jest.mock('@/components/core/dashboard-pages-layout/ContentPanelSkeletonLoader', () => ({
  ContentPanelSkeletonLoader: () => null,
}));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('@/components/core/error', () => ({ __esModule: true, default: () => <div>error</div> }));
const mockCard = jest.fn();
jest.mock('@/components/page/jobs/TeamGroupCard', () => ({
  __esModule: true,
  default: (props: { group: { team: { uid: string }; roles: { uid: string }[] } }) => {
    mockCard(props);
    return (
      <section data-testid="card" data-team={props.group.team.uid}>
        {props.group.roles.map((role) => (
          <span key={role.uid} data-testid="row">
            {role.uid}
          </span>
        ))}
      </section>
    );
  },
}));
const mockAlertBanner = jest.fn();
jest.mock('@/components/page/jobs/JobAlertBanner', () => ({
  JobAlertBanner: (props: { resultCount: number }) => {
    mockAlertBanner(props);
    return null;
  },
}));
jest.mock('@/components/page/jobs/JobAlertEmptyState/JobAlertEmptyState', () => ({
  __esModule: true,
  default: () => <div>no matches</div>,
}));
jest.mock('@/components/page/jobs/JobAlertIndicator', () => ({ JobAlertIndicator: () => null }));
jest.mock('@/components/page/jobs/JobsMobileFilters', () => ({ __esModule: true, default: () => null }));
jest.mock('@/components/page/team-details/TeamNews', () => ({ TeamNewsModal: () => null }));
jest.mock('@/services/team-news/hooks/useTeamNewsCounts', () => ({ useTeamNewsCounts: jest.fn() }));
jest.mock('@/hooks/useIsMobile', () => ({ useIsMobile: () => false }));
jest.mock('@/components/core/login/utils', () => ({ useLoginRedirect: () => jest.fn() }));

import JobsContent from '@/app/jobs/(jobs-page)/@content/JobsContent';
import type { IUserInfo } from '@/types/shared.types';
import { reviewQueueRoleCategoryFacet, type JobSubmissionItem } from '@/services/jobs/job-submissions';

const ADMIN = { uid: 'admin-1', roles: ['DIRECTORYADMIN'], leadingTeams: [] } as unknown as IUserInfo;

const row = (uid: string, teamUid: string, roleCategory: string, title: string) =>
  ({
    uid,
    submissionUid: uid,
    teamUid,
    teamName: `Team ${teamUid}`,
    title,
    status: 'IN_REVIEW',
    roleCategory,
    location: [],
  }) as unknown as JobSubmissionItem;

const QUEUE = [
  row('r1', 'a', 'Engineering', 'Rust Engineer'),
  row('r2', 'a', 'Product', 'Product Manager'),
  row('r3', 'b', 'Product', 'Product Lead'),
  row('r4', 'c', 'Design', 'Brand Designer'),
];

const renderBoard = (query: string) => {
  mockParams = new URLSearchParams(query);
  return render(<JobsContent userInfo={ADMIN} isLoggedIn />);
};
/* Both the desktop h1 and the mobile copy show the count. */
const expectHeader = (text: string) => {
  const headings = screen.getAllByRole('heading', { level: 1, name: /Job Board/ });
  expect(headings).toHaveLength(2);
  for (const node of headings) expect(node.textContent).toContain(text);
};
const rows = () => screen.queryAllByTestId('row').map((node) => node.textContent);
const expectCards = (props: object) => {
  expect(mockCard).toHaveBeenCalled();
  for (const [call] of mockCard.mock.calls) expect(call).toMatchObject(props);
};

beforeEach(() => {
  mockPublicState = { isLoading: false, isError: false };
  mockCard.mockReset();
  mockAlertBanner.mockReset();
  mockReview.mockReset();
  mockReview.mockReturnValue({ data: QUEUE, isSuccess: true, isError: false, count: QUEUE.length });
});

describe('JobsContent Directory Admin In review queue', () => {
  it('counts the queue rows, not the public total, and keeps card access with no card tabs', () => {
    renderBoard('review=in-review');

    expect(rows()).toEqual(['r1', 'r2', 'r3', 'r4']);
    expectHeader('(4 roles across 3 teams)');
    // The store viewer is not loaded yet: the cookie admin still gets access.
    expectCards({ canReview: true, showReviewTabs: false });
  });

  it('applies Role Category to the rows and the header count', () => {
    renderBoard('review=in-review&roleCategory=Product');
    expect(rows()).toEqual(['r2', 'r3']);
    expectHeader('(2 roles across 2 teams)');
    // A job alert is for public roles: the queue offers none and sends it no pending count.
    expect(mockAlertBanner).not.toHaveBeenCalled();
  });

  it('shows a no-match state and a zero count for a search that matches nothing', () => {
    const { unmount } = renderBoard('review=in-review&q=zzqxnomatch');
    expect(rows()).toEqual([]);
    expectHeader('(0 roles across 0 teams)');
    expect(screen.getByText('No jobs in review match your search')).toBeInTheDocument();
    unmount();

    mockReview.mockReturnValue({ data: [], isSuccess: true, isError: false, count: 0 });
    renderBoard('review=in-review');
    expect(screen.getByText('No jobs in review')).toBeInTheDocument();
  });

  it('shows the queue when the public list fails or still loads', () => {
    mockPublicState = { isLoading: false, isError: true };
    const { unmount } = renderBoard('review=in-review&q=rust');
    expect(rows()).toEqual(['r1']);
    expectHeader('(1 role across 1 team)');
    unmount();

    mockPublicState = { isLoading: true, isError: false, groups: [] };
    renderBoard('review=in-review');
    expect(rows()).toEqual(['r1', 'r2', 'r3', 'r4']);
  });

  it('keeps the public header count, the alert banner and the card tabs on the normal board', () => {
    renderBoard('roleCategory=Product');

    expectHeader('(11 roles across 7 teams)');
    expect(mockAlertBanner).toHaveBeenLastCalledWith(expect.objectContaining({ resultCount: 11 }));
    expectCards({ canReview: true, showReviewTabs: true });
  });

  it('gives Role Category options from the queue rows, with the other filters but not its own', () => {
    // Design has no live role, so the public facet has no option for it.
    expect(reviewQueueRoleCategoryFacet(QUEUE, new URLSearchParams('roleCategory=Product&q=brand'))).toEqual([
      { value: 'Design', count: 1 },
      { value: 'Product', count: 0 },
    ]);
  });
});
