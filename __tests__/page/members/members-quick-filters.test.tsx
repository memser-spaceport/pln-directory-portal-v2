import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { useFilterStore } from '@/services/members/store';
import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';
import { MembersQuickFilters } from '@/components/page/members/MembersQuickFilters';

const DEFAULT_ROLES: Record<string, { data?: string[]; isError: boolean; isLoading?: boolean }> = {
  founder: { data: ['Founder', 'Co-Founder'], isError: false },
  research: { data: ['Researcher'], isError: false },
};
let mockRoles = { ...DEFAULT_ROLES };

const TOTALS: Record<string, number> = {
  'roles=Founder&roles=Co-Founder': 12,
  'isInvestor=true': 7,
  'roles=Researcher': 4,
  'isRecent=true': 11,
};

let mockRecentTotal: number | undefined = TOTALS['isRecent=true'];
let mockCardState: 'ready' | 'loading' | 'error' = 'ready';

const mockPreviewCalls: { query: string | undefined; limit: number; sort: string }[] = [];

const STATS = { members: 12, teams: 0, officeHoursHeld: 1, projects: 5 };
let mockStats: { data?: typeof STATS; isLoading: boolean; isError: boolean } = {
  data: STATS,
  isLoading: false,
  isError: false,
};
const mockStatsQueries: (string | undefined)[] = [];

jest.mock('@/components/page/members/MembersQuickFilters/hooks/useGetMembersStats', () => ({
  useGetMembersStats: (query: string | undefined) => {
    mockStatsQueries.push(query);
    return query === undefined ? { data: undefined, isLoading: false, isError: false } : mockStats;
  },
}));

jest.mock('@/components/page/members/MembersQuickFilters/hooks/useGetCollectionRoles', () => ({
  useGetCollectionRoles: (query: string) => mockRoles[query],
}));

jest.mock('@/components/page/members/MembersQuickFilters/hooks/useGetMembersPreview', () => ({
  useGetMembersPreview: (input: { query: string | undefined; limit: number; sort: string }) => {
    mockPreviewCalls.push(input);
    if (input.query === undefined) {
      return { data: undefined };
    }
    const query = decodeURIComponent(input.query);
    if (query === 'isRecent=true') {
      return { data: mockRecentTotal === undefined ? undefined : { total: mockRecentTotal, items: [] } };
    }
    if (mockCardState !== 'ready') {
      return { data: undefined, isError: mockCardState === 'error' };
    }
    return {
      data: {
        total: TOTALS[query],
        items: [{ id: `${query}-1`, name: `First of ${query}`, image: null, subline: 'Lab · Lead' }],
      },
    };
  },
}));

const setUrlParams = (query: string) => act(() => useFilterStore.getState().setAllParams(new URLSearchParams(query)));
const storeParams = () => Object.fromEntries(useFilterStore.getState().params);
const pill = (name: RegExp) => screen.getByRole('button', { name });
const cards = () =>
  screen.queryAllByRole('region').filter((region) => !region.getAttribute('aria-label')?.startsWith('About '));
const allMembersHeading = () => screen.queryByRole('heading', { name: 'All members 27' });

describe('MembersQuickFilters', () => {
  beforeEach(() => {
    mockPreviewCalls.length = 0;
    mockRecentTotal = TOTALS['isRecent=true'];
    mockCardState = 'ready';
    mockRoles = { ...DEFAULT_ROLES };
    mockStats = { data: STATS, isLoading: false, isError: false };
    mockStatsQueries.length = 0;
    setUrlParams('');
    act(() => useMembersFilterHydration.getState().setHydrated(true));
  });

  it('shows nothing until the URL sync has read the URL into the filter store', () => {
    // A filtered URL (`?isInvestor=true`) while the store still holds nothing: before the sync, All and the
    // cards would claim the list is unfiltered.
    act(() => useMembersFilterHydration.getState().setHydrated(false));
    render(<MembersQuickFilters totalMembers={27} />);

    expect(screen.queryByRole('group', { name: 'Quick filters' })).not.toBeInTheDocument();
    expect(cards()).toHaveLength(0);

    setUrlParams('isInvestor=true');
    act(() => useMembersFilterHydration.getState().setHydrated(true));

    expect(pill(/^Investors/)).toHaveAttribute('aria-pressed', 'true');
    expect(cards()).toHaveLength(0);
  });

  it.each([
    ['fails to load', { isError: true }],
    ['match no role', { data: [], isError: false }],
  ])('hides the Researchers pill and card when its roles %s', (_label, roles) => {
    mockRoles = { ...DEFAULT_ROLES, research: roles };
    render(<MembersQuickFilters totalMembers={27} />);

    expect(screen.queryByRole('button', { name: /^Researchers/ })).not.toBeInTheDocument();
    expect(cards().map((card) => card.getAttribute('aria-label'))).toEqual(['Founders', 'Investors']);
  });

  it('disables the Founders pill while its roles load', () => {
    mockRoles = { ...DEFAULT_ROLES, founder: { data: undefined, isError: false } };
    render(<MembersQuickFilters totalMembers={27} />);

    expect(pill(/^Founders/)).toBeDisabled();
  });

  it('shows the five pills with the members-search totals, All pressed at rest', () => {
    render(<MembersQuickFilters totalMembers={27} />);

    const group = screen.getByRole('group', { name: 'Quick filters' });
    expect(
      within(group)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['All', 'Founders12', 'Investors7', 'Researchers4', 'New this month11']);
    expect(pill(/^All$/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('asks members-search for three members per card and one for the New this month count', () => {
    render(<MembersQuickFilters totalMembers={27} />);

    expect(mockPreviewCalls.slice(0, 4).map((call) => call.limit)).toEqual([3, 3, 3, 1]);
  });

  it("asks for the cards in the page's sort (Default without one) and for New this month's count in Default", () => {
    const { unmount } = render(<MembersQuickFilters totalMembers={27} />);
    expect(mockPreviewCalls.slice(0, 4).map((call) => call.sort)).toEqual(Array(4).fill('priority:asc'));
    unmount();

    mockPreviewCalls.length = 0;
    setUrlParams('sort=Name,desc');
    render(<MembersQuickFilters totalMembers={27} />);
    expect(mockPreviewCalls.slice(0, 4).map((call) => call.sort)).toEqual([
      'name:desc',
      'name:desc',
      'name:desc',
      'priority:asc',
    ]);
  });

  it.each([
    ['fewer than 10', 9],
    ['unknown (loading or failed)', undefined],
  ])('hides New this month while its total is %s', (_label, total) => {
    mockRecentTotal = total;
    render(<MembersQuickFilters totalMembers={27} />);

    expect(screen.queryByRole('button', { name: /^New this month/ })).not.toBeInTheDocument();
    expect(pill(/^Founders/)).toBeInTheDocument();
  });

  it('shows New this month from 10', () => {
    mockRecentTotal = 10;
    render(<MembersQuickFilters totalMembers={27} />);

    expect(pill(/^New this month 10$/)).toBeInTheDocument();
  });

  it('keeps an isRecent deep link as a filter with the pill hidden: no pressed pill, no header, no cards', () => {
    mockRecentTotal = 3;
    setUrlParams('isRecent=true');
    render(<MembersQuickFilters totalMembers={27} />);

    const pressed = screen.getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') === 'true');
    expect(pressed).toHaveLength(0);
    expect(screen.queryByRole('region', { name: /^About / })).not.toBeInTheDocument();
    expect(cards()).toHaveLength(0);
    expect(storeParams()).toEqual({ isRecent: 'true' });
  });

  it('Investors sets isInvestor and clears the params the other pills own, keeping search', () => {
    setUrlParams('roles=Founder&isRecent=true&investorType=FUND&search=mira');
    render(<MembersQuickFilters totalMembers={27} />);

    fireEvent.click(pill(/^Investors/));

    expect(storeParams()).toEqual({ search: 'mira', isInvestor: 'true' });
    expect(pill(/^Investors/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('Founders sets roles to every loaded founder role, pipe-joined', () => {
    render(<MembersQuickFilters totalMembers={27} />);

    fireEvent.click(pill(/^Founders/));

    expect(storeParams()).toEqual({ roles: 'Founder|Co-Founder' });
  });

  it('New this month sets isRecent', () => {
    setUrlParams('isInvestor=true');
    render(<MembersQuickFilters totalMembers={27} />);

    fireEvent.click(pill(/^New this month/));

    expect(storeParams()).toEqual({ isRecent: 'true' });
  });

  it('pressing the active pill returns to All', () => {
    setUrlParams('isRecent=true&search=mira');
    render(<MembersQuickFilters totalMembers={27} />);

    fireEvent.click(pill(/^New this month/));

    expect(storeParams()).toEqual({ search: 'mira' });
    expect(pill(/^All$/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('presses no pill when a pill param is set that matches none of them', () => {
    setUrlParams('roles=CTO');
    render(<MembersQuickFilters totalMembers={27} />);

    const pressed = screen.getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') === 'true');
    expect(pressed).toHaveLength(0);
  });

  it('shows the Founders, Investors and Researchers cards only at rest', () => {
    render(<MembersQuickFilters totalMembers={27} />);

    expect(cards().map((card) => card.getAttribute('aria-label'))).toEqual(['Founders', 'Investors', 'Researchers']);
    expect(allMembersHeading()).toBeInTheDocument();
    expect(screen.getByText('Anyone with founder in their role')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /First of isInvestor=true/ })).toHaveAttribute(
      'href',
      '/members/isInvestor=true-1',
    );
  });

  it('holds the count and rows with placeholders while the preview loads', () => {
    mockCardState = 'loading';
    render(<MembersQuickFilters totalMembers={27} />);

    const founders = screen.getByRole('region', { name: 'Founders' });
    expect(founders).toHaveAttribute('aria-busy', 'true');
    expect(within(founders).getByText('Anyone with founder in their role')).toBeInTheDocument();
    expect(within(founders).getByRole('button', { name: 'See all Founders' })).toBeInTheDocument();
    expect(within(founders).queryByRole('link')).not.toBeInTheDocument();
    expect(founders.querySelectorAll('.react-loading-skeleton')).toHaveLength(10);
  });

  it('leaves the count and rows empty when the preview fails', () => {
    mockCardState = 'error';
    render(<MembersQuickFilters totalMembers={27} />);

    const founders = screen.getByRole('region', { name: 'Founders' });
    expect(founders).toHaveAttribute('aria-busy', 'false');
    expect(within(founders).getByText('Anyone with founder in their role')).toBeInTheDocument();
    expect(within(founders).queryByRole('link')).not.toBeInTheDocument();
    expect(founders.querySelector('.react-loading-skeleton')).not.toBeInTheDocument();
  });

  it.each([
    ['a search', 'search=mira'],
    ['a pill', 'isInvestor=true'],
    ['another rail filter', 'topics=AI'],
  ])('hides the cards with %s', (_label, query) => {
    setUrlParams(query);
    render(<MembersQuickFilters totalMembers={27} />);

    expect(cards()).toHaveLength(0);
    expect(allMembersHeading()).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Quick filters' })).toBeInTheDocument();
  });

  it('shows the All members heading without a count while the list still has a filtered total', () => {
    render(<MembersQuickFilters totalMembers={undefined} />);

    expect(screen.getByRole('heading', { name: 'All members' })).toBeInTheDocument();
    expect(allMembersHeading()).not.toBeInTheDocument();
  });

  it('keeps the cards with only sort, view type or params that are not list filters', () => {
    setUrlParams('sort=Name,desc&viewType=list&utm_source=email&dialog=invite&searchBy=old');
    render(<MembersQuickFilters totalMembers={27} />);

    expect(cards()).toHaveLength(3);
  });

  it("a card's See all applies its pill and the cards go", () => {
    render(<MembersQuickFilters totalMembers={27} />);

    fireEvent.click(screen.getByRole('button', { name: 'See all Researchers' }));

    expect(storeParams()).toEqual({ roles: 'Researcher' });
    expect(pill(/^Researchers/)).toHaveAttribute('aria-pressed', 'true');
    expect(cards()).toHaveLength(0);
    expect(allMembersHeading()).not.toBeInTheDocument();
  });

  it('a press on the card itself applies its pill, but a press on a member link does not', () => {
    render(<MembersQuickFilters totalMembers={27} />);

    fireEvent.click(screen.getByRole('link', { name: /First of isInvestor=true/ }));
    expect(storeParams()).toEqual({});

    fireEvent.click(screen.getByText('Members with an investor profile'));
    expect(storeParams()).toEqual({ isInvestor: 'true' });
  });

  it('Clear All brings back All and the cards', () => {
    setUrlParams('isRecent=true');
    render(<MembersQuickFilters totalMembers={27} />);
    expect(cards()).toHaveLength(0);

    act(() => useFilterStore.getState().clearParams());

    expect(pill(/^All$/)).toHaveAttribute('aria-pressed', 'true');
    expect(cards()).toHaveLength(3);
  });

  describe('collection header', () => {
    const summary = () => screen.queryByRole('region', { name: /^About / });

    it.each([
      ['roles=Founder|Co-Founder', 'Founders', 'Anyone with founder in their role'],
      ['isInvestor=true', 'Investors', 'Members with an investor profile'],
      ['roles=Researcher', 'Researchers', 'Anyone with research in their role'],
      ['isRecent=true', 'New this month', 'Who joined in the last 30 days'],
    ])('shows the header for %s: %s', (query, title, description) => {
      setUrlParams(query);
      render(<MembersQuickFilters totalMembers={27} />);

      const header = screen.getByRole('region', { name: `About ${title}` });
      expect(within(header).getByRole('heading', { name: title })).toBeInTheDocument();
      expect(within(header).getByText(description)).toBeInTheDocument();
      expect(cards()).toHaveLength(0);
      expect(allMembersHeading()).not.toBeInTheDocument();
    });

    it('is not busy once the figures are in', () => {
      setUrlParams('isInvestor=true');
      render(<MembersQuickFilters totalMembers={27} />);

      expect(summary()).toHaveAttribute('aria-busy', 'false');
    });

    it('holds a pending header, with no title, for a roles deep link while the role sets load', () => {
      mockRoles = {
        founder: { data: undefined, isError: false, isLoading: true },
        research: { data: undefined, isError: false, isLoading: true },
      };
      setUrlParams('roles=Founder|Co-Founder&search=ada');
      render(<MembersQuickFilters totalMembers={27} />);

      const pending = screen.getByRole('region', { name: 'Loading collection' });
      expect(pending).toHaveAttribute('aria-busy', 'true');
      expect(within(pending).queryByText(/Founders|Researchers/)).not.toBeInTheDocument();
      expect(summary()).not.toBeInTheDocument();
    });

    it('has no pending header when another pill param is set alongside roles', () => {
      mockRoles = { ...DEFAULT_ROLES, founder: { data: undefined, isError: false, isLoading: true } };
      setUrlParams('roles=Founder&isInvestor=true');
      render(<MembersQuickFilters totalMembers={27} />);

      expect(screen.queryByRole('region', { name: 'Loading collection' })).not.toBeInTheDocument();
    });

    it('is not shown at rest', () => {
      render(<MembersQuickFilters totalMembers={27} />);
      expect(summary()).not.toBeInTheDocument();
    });

    it('is not shown when the pill params match no pill', () => {
      setUrlParams('roles=CTO');
      render(<MembersQuickFilters totalMembers={27} />);
      expect(summary()).not.toBeInTheDocument();
    });

    it('shows the non-zero stats as figures, singular for one, and leaves zeros out', () => {
      setUrlParams('isInvestor=true');
      render(<MembersQuickFilters totalMembers={27} />);

      const terms = within(summary()!)
        .getAllByRole('term')
        .map((term) => term.textContent);
      const figures = within(summary()!)
        .getAllByRole('definition')
        .map((figure) => figure.textContent);
      expect(terms).toEqual(['members', 'office hour held', 'projects']);
      expect(figures).toEqual(['12', '1', '5']);
    });

    it('keeps the title and description but no stats when the stats fail', () => {
      mockStats = { data: undefined, isLoading: false, isError: true };
      setUrlParams('isRecent=true');
      render(<MembersQuickFilters totalMembers={27} />);

      expect(within(summary()!).getByText('Who joined in the last 30 days')).toBeInTheDocument();
      expect(within(summary()!).queryByRole('term')).not.toBeInTheDocument();
    });

    it('holds the stats row with placeholders while the stats load', () => {
      mockStats = { data: undefined, isLoading: true, isError: false };
      setUrlParams('isInvestor=true');
      const { container } = render(<MembersQuickFilters totalMembers={27} />);

      expect(within(summary()!).getByRole('heading', { name: 'Investors' })).toBeInTheDocument();
      expect(summary()).toHaveAttribute('aria-busy', 'true');
      expect(container.querySelectorAll('.react-loading-skeleton').length).toBeGreaterThan(0);
      expect(within(summary()!).queryByRole('term')).not.toBeInTheDocument();
    });

    it("asks for the stats of the pill's own params, with repeated keys, not the search", () => {
      setUrlParams('roles=Founder|Co-Founder&search=ada');
      render(<MembersQuickFilters totalMembers={27} />);

      expect(mockStatsQueries.filter(Boolean).map((query) => decodeURIComponent(query!))).toContain(
        'roles=Founder&roles=Co-Founder',
      );
      expect(mockStatsQueries.filter(Boolean).every((query) => !query!.includes('search'))).toBe(true);
    });
  });
});
