import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server.node';

import { useCurrentUserStore } from '@/services/auth/store';
import { useTeamFilterStore } from '@/services/teams';
import { useTeamsFilterHydration } from '@/services/teams/useTeamsFilterHydration';
import type { IUserInfo } from '@/types/shared.types';
import { TeamsQuickFilters } from '@/components/page/teams/TeamsQuickFilters';

let mockUrl = '';
jest.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(mockUrl) }));

const TOTALS: Record<string, number> = {
  'startups=true': 9,
  'isFund=true': 2,
  'tags=DeSci|BCI': 3,
  'isRecent=true': 12,
};

let mockRecentTotal: number | undefined = TOTALS['isRecent=true'];
let mockRecentFailed = false;
let mockCardState: 'ready' | 'loading' | 'error' = 'ready';

const mockPreviewCalls: { query: string; limit: number; sort: string | undefined }[] = [];

const STATS = { teams: 9, members: 40, projects: 0, postsThisMonth: 1 };
let mockStats: { data?: typeof STATS; isLoading: boolean; isError: boolean } = {
  data: STATS,
  isLoading: false,
  isError: false,
};
const mockStatsQueries: (string | undefined)[] = [];

jest.mock('@/components/page/teams/TeamsQuickFilters/hooks/useGetTeamsStats', () => ({
  useGetTeamsStats: (query: string | undefined) => {
    mockStatsQueries.push(query);
    return query === undefined ? { data: undefined, isLoading: false, isError: false } : mockStats;
  },
}));

jest.mock('@/components/page/teams/TeamsQuickFilters/hooks/useGetTeamsPreview', () => ({
  useGetTeamsPreview: (input: { query: string; limit: number; sort: string | undefined }) => {
    mockPreviewCalls.push(input);
    const query = decodeURIComponent(input.query);
    if (query === 'isRecent=true') {
      return {
        data: mockRecentTotal === undefined ? undefined : { total: mockRecentTotal, entries: [] },
        isError: mockRecentFailed,
      };
    }
    if (mockCardState !== 'ready') {
      return { data: undefined, isError: mockCardState === 'error' };
    }
    return {
      data: {
        total: TOTALS[query],
        entries: [
          { id: `${query}-1`, href: `/teams/${query}-1`, name: `First of ${query}`, image: 'l.png', subline: 'AI' },
        ],
      },
    };
  },
}));

const setUrlParams = (query: string) =>
  act(() => useTeamFilterStore.getState().setAllParams(new URLSearchParams(query)));
const storeParams = () => Object.fromEntries(useTeamFilterStore.getState().params);
const pill = (name: RegExp) => screen.getByRole('button', { name });
const cards = () =>
  screen.queryAllByRole('region').filter((region) => !region.getAttribute('aria-label')?.startsWith('About '));
const allTeamsHeading = () => screen.queryByRole('heading', { name: 'All teams 25' });

describe('TeamsQuickFilters', () => {
  beforeEach(() => {
    mockUrl = '';
    mockPreviewCalls.length = 0;
    mockRecentTotal = TOTALS['isRecent=true'];
    mockRecentFailed = false;
    mockCardState = 'ready';
    mockStats = { data: STATS, isLoading: false, isError: false };
    mockStatsQueries.length = 0;
    setUrlParams('');
    act(() => useTeamsFilterHydration.getState().setHydrated(true));
  });

  it("LAB-3835: shows the URL's pill, header and sort before the store has read the URL, not the last visit's", () => {
    mockUrl = 'isFund=true&sort=Name,desc';
    act(() => useTeamsFilterHydration.getState().setHydrated(false));
    render(<TeamsQuickFilters totalTeams={25} />);

    const expectFunds = () => {
      expect(pill(/^Investment funds/)).toHaveAttribute('aria-pressed', 'true');
      expect(pill(/^All$/)).toHaveAttribute('aria-pressed', 'false');
      expect(screen.getByRole('region', { name: 'About Investment funds' })).toBeInTheDocument();
      expect(cards()).toHaveLength(0);
    };
    expectFunds();
    expect(mockPreviewCalls[0].sort).toBe('name:desc');

    setUrlParams(mockUrl);
    act(() => useTeamsFilterHydration.getState().setHydrated(true));
    expectFunds();
  });

  it('LAB-3835: shows the cards for an unfiltered URL while the store still holds the last visit', () => {
    setUrlParams('isFund=true');
    act(() => useTeamsFilterHydration.getState().setHydrated(false));
    render(<TeamsQuickFilters totalTeams={25} />);

    expect(cards()).toHaveLength(3);
    expect(allTeamsHeading()).toBeInTheDocument();
  });

  it('LAB-3835: shows nothing for a Following URL before the store has read it', () => {
    mockUrl = 'followingOnly=true';
    act(() => useTeamsFilterHydration.getState().setHydrated(false));
    render(<TeamsQuickFilters totalTeams={25} />);

    expect(screen.queryByRole('group', { name: 'Quick filters' })).not.toBeInTheDocument();
  });

  it('LAB-3835: has the pills, the loading cards and the heading in the server HTML', () => {
    mockCardState = 'loading';
    mockRecentTotal = undefined;
    act(() => useTeamsFilterHydration.getState().setHydrated(false));
    document.body.innerHTML = renderToString(<TeamsQuickFilters totalTeams={25} />);

    expect(within(screen.getByRole('group', { name: 'Quick filters' })).getAllByRole('button')).toHaveLength(4);
    expect(cards()).toHaveLength(3);
    expect(allTeamsHeading()).toBeInTheDocument();
    document.body.innerHTML = '';
  });

  it('LAB-3835: New this month holds its place unseen while its count loads, and goes when it fails', () => {
    mockRecentTotal = undefined;
    const { rerender } = render(<TeamsQuickFilters totalTeams={25} />);
    const group = screen.getByRole('group', { name: 'Quick filters' });
    const held = within(group).getByText('New this month');
    expect(held).toHaveAttribute('aria-hidden', 'true');
    expect(held).toHaveClass('held');

    mockRecentFailed = true;
    rerender(<TeamsQuickFilters totalTeams={25} />);
    expect(within(group).queryByText('New this month')).not.toBeInTheDocument();
  });

  it('LAB-3835: a pill keeps room for its count until the count comes or fails', () => {
    mockCardState = 'loading';
    const { rerender } = render(<TeamsQuickFilters totalTeams={25} />);
    const rooms = () => document.querySelectorAll('button .countLoading').length;
    expect(rooms()).toBe(3);

    mockCardState = 'error';
    rerender(<TeamsQuickFilters totalTeams={25} />);
    expect(rooms()).toBe(0);
  });

  it.each([
    ['an admin', { rbac: { effectivePermissions: [{ code: 'directory.admin.full' }] } }, 0],
    ['a viewer whose role is not known yet', {}, 0],
    ['a member', { rbac: { effectivePermissions: [] } }, 3],
  ])('LAB-3835: the server HTML of a team status link for %s', (_label, rbac, count) => {
    mockUrl = 'status=INACTIVE';
    act(() => useTeamsFilterHydration.getState().setHydrated(false));
    const userInfo = { uid: 'u1', ...rbac } as unknown as IUserInfo;
    document.body.innerHTML = renderToString(<TeamsQuickFilters totalTeams={25} userInfo={userInfo} />);

    expect(cards()).toHaveLength(count);
    document.body.innerHTML = '';
  });

  it('LAB-3835: the cards of a team status link come once the API says the viewer is not an admin', () => {
    setUrlParams('status=INACTIVE');
    const { setCurrentUser, setCurrentUserFromApi } = useCurrentUserStore.getState().actions;
    const viewer = { uid: 'u1' } as unknown as IUserInfo;
    act(() => setCurrentUser(viewer));
    render(<TeamsQuickFilters totalTeams={25} userInfo={viewer} />);
    expect(cards()).toHaveLength(0);

    act(() => setCurrentUserFromApi(viewer));
    expect(cards()).toHaveLength(3);
    act(() => setCurrentUser(null));
  });

  it('shows the five pills with the teams-search totals, All pressed at rest', () => {
    render(<TeamsQuickFilters totalTeams={25} />);

    const group = screen.getByRole('group', { name: 'Quick filters' });
    expect(
      within(group)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['All', 'Startups9', 'Investment funds2', 'R&D focused3', 'New this month12']);
    expect(pill(/^All$/)).toHaveAttribute('aria-pressed', 'true');
  });

  it("asks teams-search for three teams per card in the page's sort, and New this month's count in a fixed one", () => {
    const { unmount } = render(<TeamsQuickFilters totalTeams={25} />);
    expect(mockPreviewCalls.slice(0, 4).map((call) => call.limit)).toEqual([3, 3, 3, 1]);
    expect(mockPreviewCalls.slice(0, 4).map((call) => call.sort)).toEqual(Array(4).fill(undefined));
    unmount();

    mockPreviewCalls.length = 0;
    setUrlParams('sort=Name,desc');
    render(<TeamsQuickFilters totalTeams={25} />);
    expect(mockPreviewCalls.slice(0, 4).map((call) => call.sort)).toEqual([
      'name:desc',
      'name:desc',
      'name:desc',
      undefined,
    ]);
  });

  it.each([
    ['fewer than 2', 1],
    ['unknown (loading or failed)', undefined],
  ])('hides New this month while its total is %s', (_label, total) => {
    mockRecentTotal = total;
    render(<TeamsQuickFilters totalTeams={25} />);

    expect(screen.queryByRole('button', { name: /^New this month/ })).not.toBeInTheDocument();
    expect(pill(/^Startups/)).toBeInTheDocument();
  });

  it('shows New this month from 2', () => {
    mockRecentTotal = 2;
    render(<TeamsQuickFilters totalTeams={25} />);

    expect(pill(/^New this month 2$/)).toBeInTheDocument();
  });

  it('keeps an isRecent deep link as a filter with the pill hidden: no pressed pill, no header, no cards', () => {
    mockRecentTotal = 1;
    setUrlParams('isRecent=true');
    render(<TeamsQuickFilters totalTeams={25} />);

    const pressed = screen.getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') === 'true');
    expect(pressed).toHaveLength(0);
    expect(screen.queryByRole('region', { name: /^About / })).not.toBeInTheDocument();
    expect(cards()).toHaveLength(0);
    expect(storeParams()).toEqual({ isRecent: 'true' });
  });

  it('Startups sets startups and clears the other pill params, keeping search', () => {
    setUrlParams('isFund=true&minTypicalCheckSize=10&tags=AI&searchBy=lab');
    render(<TeamsQuickFilters totalTeams={25} />);

    fireEvent.click(pill(/^Startups/));

    expect(storeParams()).toEqual({
      searchBy: 'lab',
      startups: 'true',
    });
    expect(pill(/^Startups/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('R&D focused sets the research tags; New this month sets isRecent', () => {
    render(<TeamsQuickFilters totalTeams={25} />);

    fireEvent.click(pill(/^R&D focused/));
    expect(storeParams()).toEqual({ tags: 'DeSci|BCI' });

    fireEvent.click(pill(/^New this month/));
    expect(storeParams()).toEqual({ isRecent: 'true' });
  });

  it('pressing the active pill returns to All', () => {
    setUrlParams('isFund=true&searchBy=lab');
    render(<TeamsQuickFilters totalTeams={25} />);

    fireEvent.click(pill(/^Investment funds/));

    expect(storeParams()).toEqual({ searchBy: 'lab' });
    expect(pill(/^All$/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('takes the research tags in another order for R&D focused', () => {
    setUrlParams('tags=BCI|DeSci');
    render(<TeamsQuickFilters totalTeams={25} />);

    expect(pill(/^R&D focused/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('presses no pill when a pill param is set that matches none of them', () => {
    setUrlParams('tags=AI');
    render(<TeamsQuickFilters totalTeams={25} />);

    const pressed = screen.getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') === 'true');
    expect(pressed).toHaveLength(0);
  });

  it('shows the three collection cards and the All teams heading at rest', () => {
    render(<TeamsQuickFilters totalTeams={25} />);

    expect(cards().map((card) => card.getAttribute('aria-label'))).toEqual([
      'Startups',
      'Investment funds',
      'R&D focused',
    ]);
    expect(allTeamsHeading()).toBeInTheDocument();
    expect(screen.queryByText('Teams with an investment fund profile')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /First of isFund=true/ })).toHaveAttribute('href', '/teams/isFund=true-1');
  });

  it('holds the count and rows with placeholders while the preview loads', () => {
    mockCardState = 'loading';
    render(<TeamsQuickFilters totalTeams={25} />);

    const startups = screen.getByRole('region', { name: 'Startups' });
    expect(startups).toHaveAttribute('aria-busy', 'true');
    expect(within(startups).getByRole('heading', { name: 'Startups' })).toBeInTheDocument();
    expect(within(startups).queryByText('Teams at Pre-seed to Series E')).not.toBeInTheDocument();
    expect(within(startups).getByRole('button', { name: 'See all Startups' })).toBeInTheDocument();
    expect(within(startups).queryByRole('link')).not.toBeInTheDocument();
    expect(startups.querySelectorAll('.react-loading-skeleton')).toHaveLength(10);
  });

  it('leaves the count and rows empty when the preview fails', () => {
    mockCardState = 'error';
    render(<TeamsQuickFilters totalTeams={25} />);

    const startups = screen.getByRole('region', { name: 'Startups' });
    expect(startups).toHaveAttribute('aria-busy', 'false');
    expect(within(startups).queryByText('Teams at Pre-seed to Series E')).not.toBeInTheDocument();
    expect(within(startups).queryByRole('link')).not.toBeInTheDocument();
    expect(startups.querySelector('.react-loading-skeleton')).not.toBeInTheDocument();
  });

  it.each([
    ['a search', 'searchBy=lab'],
    ['a pill', 'isFund=true'],
    ['another rail filter', 'membershipSources=Direct'],
  ])('hides the cards with %s', (_label, query) => {
    setUrlParams(query);
    render(<TeamsQuickFilters totalTeams={25} />);

    expect(cards()).toHaveLength(0);
    expect(allTeamsHeading()).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Quick filters' })).toBeInTheDocument();
  });

  it('keeps the cards with only sort, page or params that are not list filters', () => {
    setUrlParams('sort=Name,desc&page=2&viewType=list&utm_source=email');
    render(<TeamsQuickFilters totalTeams={25} />);

    expect(cards()).toHaveLength(3);
  });

  it("a card's See all applies its pill and the cards go", () => {
    render(<TeamsQuickFilters totalTeams={25} />);

    fireEvent.click(screen.getByRole('button', { name: 'See all R&D focused' }));

    expect(storeParams()).toEqual({ tags: 'DeSci|BCI' });
    expect(cards()).toHaveLength(0);
  });

  it('Clear All brings back All and the cards', () => {
    setUrlParams('isRecent=true');
    render(<TeamsQuickFilters totalTeams={25} />);
    expect(cards()).toHaveLength(0);

    act(() => useTeamFilterStore.getState().clearParams());

    expect(pill(/^All$/)).toHaveAttribute('aria-pressed', 'true');
    expect(cards()).toHaveLength(3);
  });

  describe('collection header', () => {
    const summary = () => screen.queryByRole('region', { name: /^About / });

    it.each([
      ['startups=true', 'Startups'],
      ['isFund=true', 'Investment funds'],
      ['tags=DeSci|BCI', 'R&D focused'],
      ['isRecent=true', 'New this month'],
    ])('shows the header for %s: %s', (query, title) => {
      setUrlParams(query);
      render(<TeamsQuickFilters totalTeams={25} />);

      const header = screen.getByRole('region', { name: `About ${title}` });
      expect(within(header).getByRole('heading', { name: title })).toBeInTheDocument();
      expect(cards()).toHaveLength(0);
    });

    it('is not shown at rest or when the pill params match no pill', () => {
      const { unmount } = render(<TeamsQuickFilters totalTeams={25} />);
      expect(summary()).not.toBeInTheDocument();
      unmount();

      setUrlParams('tags=AI');
      render(<TeamsQuickFilters totalTeams={25} />);
      expect(summary()).not.toBeInTheDocument();
    });

    it('shows teams, members, projects and posts this month, singular for one, zeros left out', () => {
      setUrlParams('isFund=true');
      render(<TeamsQuickFilters totalTeams={25} />);

      const terms = within(summary()!)
        .getAllByRole('term')
        .map((term) => term.textContent);
      const figures = within(summary()!)
        .getAllByRole('definition')
        .map((figure) => figure.textContent);
      expect(terms).toEqual(['teams', 'members', 'post this month']);
      expect(figures).toEqual(['9', '40', '1']);
    });

    it('links members and projects to the counted lists, and leaves teams and posts as text', () => {
      mockStats = {
        data: { teams: 9, members: 40, projects: 3, postsThisMonth: 1 },
        isLoading: false,
        isError: false,
      };
      setUrlParams('isFund=true');
      render(<TeamsQuickFilters totalTeams={25} />);

      const header = summary()!;
      expect(within(header).getByRole('link', { name: '40 members' })).toHaveAttribute(
        'href',
        '/members?teamCollection=funds',
      );
      expect(within(header).getByRole('link', { name: '3 projects' })).toHaveAttribute(
        'href',
        '/projects?teamCollection=funds',
      );
      expect(within(header).queryByRole('link', { name: /teams/ })).not.toBeInTheDocument();
      expect(within(header).queryByRole('link', { name: /post/ })).not.toBeInTheDocument();
    });

    it('opens New this month members and projects with teamCollection=recent', () => {
      mockStats = {
        data: { teams: 2, members: 1, projects: 1, postsThisMonth: 0 },
        isLoading: false,
        isError: false,
      };
      setUrlParams('isRecent=true');
      render(<TeamsQuickFilters totalTeams={25} />);

      expect(within(summary()!).getByRole('link', { name: '1 member' })).toHaveAttribute(
        'href',
        '/members?teamCollection=recent',
      );
      expect(within(summary()!).getByRole('link', { name: '1 project' })).toHaveAttribute(
        'href',
        '/projects?teamCollection=recent',
      );
    });

    it('keeps the title but no stats when the stats fail', () => {
      mockStats = { data: undefined, isLoading: false, isError: true };
      setUrlParams('isRecent=true');
      render(<TeamsQuickFilters totalTeams={25} />);

      expect(within(summary()!).getByRole('heading', { name: 'New this month' })).toBeInTheDocument();
      expect(within(summary()!).queryByRole('term')).not.toBeInTheDocument();
    });

    it('holds the stats row with placeholders while the stats load', () => {
      mockStats = { data: undefined, isLoading: true, isError: false };
      setUrlParams('isFund=true');
      const { container } = render(<TeamsQuickFilters totalTeams={25} />);

      expect(summary()).toHaveAttribute('aria-busy', 'true');
      expect(container.querySelectorAll('.react-loading-skeleton').length).toBeGreaterThan(0);
    });

    it("asks for the stats of the pill's own params, not the search", () => {
      setUrlParams('tags=DeSci|BCI&searchBy=lab');
      render(<TeamsQuickFilters totalTeams={25} />);

      const queries = mockStatsQueries.filter(Boolean).map((query) => decodeURIComponent(query!));
      expect(queries).toContain('tags=DeSci|BCI');
      expect(queries.every((query) => !query.includes('searchBy'))).toBe(true);
    });
  });
});
