import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { useTeamFilterStore } from '@/services/teams';
import { useTeamsFilterHydration } from '@/services/teams/useTeamsFilterHydration';
import { TeamsQuickFilters } from '@/components/page/teams/TeamsQuickFilters';

const TOTALS: Record<string, number> = {
  'fundingStage=Pre-seed|Seed|Series A|Series B|Series C|Series D|Series E': 9,
  'isFund=true': 2,
  'tags=DeSci|Frontier Tech|BCI': 3,
  'isRecent=true': 12,
};

let mockRecentTotal: number | undefined = TOTALS['isRecent=true'];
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
      return { data: mockRecentTotal === undefined ? undefined : { total: mockRecentTotal, entries: [] } };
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
    mockPreviewCalls.length = 0;
    mockRecentTotal = TOTALS['isRecent=true'];
    mockCardState = 'ready';
    mockStats = { data: STATS, isLoading: false, isError: false };
    mockStatsQueries.length = 0;
    setUrlParams('');
    act(() => useTeamsFilterHydration.getState().setHydrated(true));
  });

  it('shows nothing until the URL sync has read the URL into the filter store', () => {
    act(() => useTeamsFilterHydration.getState().setHydrated(false));
    render(<TeamsQuickFilters totalTeams={25} />);

    expect(screen.queryByRole('group', { name: 'Quick filters' })).not.toBeInTheDocument();

    setUrlParams('isFund=true');
    act(() => useTeamsFilterHydration.getState().setHydrated(true));

    expect(pill(/^Investment funds/)).toHaveAttribute('aria-pressed', 'true');
    expect(cards()).toHaveLength(0);
  });

  it('shows the five pills with the teams-search totals, All pressed at rest', () => {
    render(<TeamsQuickFilters totalTeams={25} />);

    const group = screen.getByRole('group', { name: 'Quick filters' });
    expect(
      within(group)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['All', 'Startups9', 'Investment funds2', 'Research teams3', 'New this month12']);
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
    ['fewer than 10', 9],
    ['unknown (loading or failed)', undefined],
  ])('hides New this month while its total is %s', (_label, total) => {
    mockRecentTotal = total;
    render(<TeamsQuickFilters totalTeams={25} />);

    expect(screen.queryByRole('button', { name: /^New this month/ })).not.toBeInTheDocument();
    expect(pill(/^Startups/)).toBeInTheDocument();
  });

  it('shows New this month from 10', () => {
    mockRecentTotal = 10;
    render(<TeamsQuickFilters totalTeams={25} />);

    expect(pill(/^New this month 10$/)).toBeInTheDocument();
  });

  it('keeps an isRecent deep link as a filter with the pill hidden: no pressed pill, no header, no cards', () => {
    mockRecentTotal = 3;
    setUrlParams('isRecent=true');
    render(<TeamsQuickFilters totalTeams={25} />);

    const pressed = screen.getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') === 'true');
    expect(pressed).toHaveLength(0);
    expect(screen.queryByRole('region', { name: /^About / })).not.toBeInTheDocument();
    expect(cards()).toHaveLength(0);
    expect(storeParams()).toEqual({ isRecent: 'true' });
  });

  it('Startups sets the funding stages and clears the other pill params, keeping search', () => {
    setUrlParams('isFund=true&minTypicalCheckSize=10&tags=AI&searchBy=lab');
    render(<TeamsQuickFilters totalTeams={25} />);

    fireEvent.click(pill(/^Startups/));

    expect(storeParams()).toEqual({
      searchBy: 'lab',
      fundingStage: 'Pre-seed|Seed|Series A|Series B|Series C|Series D|Series E',
    });
    expect(pill(/^Startups/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('Research teams sets the research tags; New this month sets isRecent', () => {
    render(<TeamsQuickFilters totalTeams={25} />);

    fireEvent.click(pill(/^Research teams/));
    expect(storeParams()).toEqual({ tags: 'DeSci|Frontier Tech|BCI' });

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

  it('takes the research tags in another order for Research teams', () => {
    setUrlParams('tags=BCI|DeSci|Frontier Tech');
    render(<TeamsQuickFilters totalTeams={25} />);

    expect(pill(/^Research teams/)).toHaveAttribute('aria-pressed', 'true');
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
      'Research teams',
    ]);
    expect(allTeamsHeading()).toBeInTheDocument();
    expect(screen.getByText('Teams with an investment fund profile')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /First of isFund=true/ })).toHaveAttribute('href', '/teams/isFund=true-1');
  });

  it('holds the count and rows with placeholders while the preview loads', () => {
    mockCardState = 'loading';
    render(<TeamsQuickFilters totalTeams={25} />);

    const startups = screen.getByRole('region', { name: 'Startups' });
    expect(startups).toHaveAttribute('aria-busy', 'true');
    expect(within(startups).getByRole('heading', { name: 'Startups' })).toBeInTheDocument();
    expect(within(startups).getByText('Teams at Pre-seed to Series E')).toBeInTheDocument();
    expect(within(startups).getByRole('button', { name: 'See all Startups' })).toBeInTheDocument();
    expect(within(startups).queryByRole('link')).not.toBeInTheDocument();
    expect(startups.querySelectorAll('.react-loading-skeleton')).toHaveLength(10);
  });

  it('leaves the count and rows empty when the preview fails', () => {
    mockCardState = 'error';
    render(<TeamsQuickFilters totalTeams={25} />);

    const startups = screen.getByRole('region', { name: 'Startups' });
    expect(startups).toHaveAttribute('aria-busy', 'false');
    expect(within(startups).getByText('Teams at Pre-seed to Series E')).toBeInTheDocument();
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

    fireEvent.click(screen.getByRole('button', { name: 'See all Research teams' }));

    expect(storeParams()).toEqual({ tags: 'DeSci|Frontier Tech|BCI' });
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
      [
        'fundingStage=Pre-seed|Seed|Series A|Series B|Series C|Series D|Series E',
        'Startups',
        'Teams at Pre-seed to Series E',
      ],
      ['isFund=true', 'Investment funds', 'Teams with an investment fund profile'],
      ['tags=DeSci|Frontier Tech|BCI', 'Research teams', 'Teams tagged DeSci, Frontier Tech or BCI'],
      ['isRecent=true', 'New this month', 'Teams that joined in the last 30 days'],
    ])('shows the header for %s: %s', (query, title, description) => {
      setUrlParams(query);
      render(<TeamsQuickFilters totalTeams={25} />);

      const header = screen.getByRole('region', { name: `About ${title}` });
      expect(within(header).getByRole('heading', { name: title })).toBeInTheDocument();
      expect(within(header).getByText(description)).toBeInTheDocument();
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

    it('keeps the title and description but no stats when the stats fail', () => {
      mockStats = { data: undefined, isLoading: false, isError: true };
      setUrlParams('isRecent=true');
      render(<TeamsQuickFilters totalTeams={25} />);

      expect(within(summary()!).getByText('Teams that joined in the last 30 days')).toBeInTheDocument();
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
      setUrlParams('tags=DeSci|Frontier Tech|BCI&searchBy=lab');
      render(<TeamsQuickFilters totalTeams={25} />);

      const queries = mockStatsQueries.filter(Boolean).map((query) => decodeURIComponent(query!));
      expect(queries).toContain('tags=DeSci|Frontier Tech|BCI');
      expect(queries.every((query) => !query.includes('searchBy'))).toBe(true);
    });
  });
});
