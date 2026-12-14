import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { useFilterStore } from '@/services/members/store';
import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';
import { MembersQuickFilters } from '@/components/page/members/MembersQuickFilters';

const TOTALS: Record<string, number> = {
  'collection=founders': 12,
  'collection=investors': 7,
  'collection=researchers': 4,
  'collection=plStaff': 3,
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
    mockStats = { data: STATS, isLoading: false, isError: false };
    mockStatsQueries.length = 0;
    TOTALS['collection=researchers'] = 4;
    setUrlParams('');
    act(() => useMembersFilterHydration.getState().setHydrated(true));
  });

  it('shows nothing until the URL sync has read the URL into the filter store', () => {
    // A filtered URL (`?collection=investors`) while the store still holds nothing: before the sync, All and the
    // cards would claim the list is unfiltered.
    act(() => useMembersFilterHydration.getState().setHydrated(false));
    render(<MembersQuickFilters totalMembers={27} />);

    expect(screen.queryByRole('group', { name: 'Quick filters' })).not.toBeInTheDocument();
    expect(cards()).toHaveLength(0);

    setUrlParams('collection=investors');
    act(() => useMembersFilterHydration.getState().setHydrated(true));

    expect(pill(/^Investors/)).toHaveAttribute('aria-pressed', 'true');
    expect(cards()).toHaveLength(0);
  });

  it('hides a group whose count is 0', () => {
    TOTALS['collection=researchers'] = 0;
    render(<MembersQuickFilters totalMembers={27} />);

    expect(screen.queryByRole('button', { name: /^Researchers/ })).not.toBeInTheDocument();
    expect(cards().map((card) => card.getAttribute('aria-label'))).toEqual(['Founders', 'Investors', 'PL Staff']);
  });

  it('shows the six pills with the members-search totals, All pressed at rest', () => {
    render(<MembersQuickFilters totalMembers={27} />);

    const group = screen.getByRole('group', { name: 'Quick filters' });
    expect(
      within(group)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['All', 'Founders12', 'Investors7', 'Researchers4', 'PL Staff3', 'New this month11']);
    expect(pill(/^All$/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('asks members-search for three members per card and one for the New this month count', () => {
    render(<MembersQuickFilters totalMembers={27} />);

    expect(mockPreviewCalls.slice(0, 5).map((call) => call.limit)).toEqual([3, 3, 3, 3, 1]);
  });

  it("asks for the cards in the page's sort (Default without one) and for New this month's count in Default", () => {
    const { unmount } = render(<MembersQuickFilters totalMembers={27} />);
    expect(mockPreviewCalls.slice(0, 5).map((call) => call.sort)).toEqual(Array(5).fill('priority:asc'));
    unmount();

    mockPreviewCalls.length = 0;
    setUrlParams('sort=Name,desc');
    render(<MembersQuickFilters totalMembers={27} />);
    expect(mockPreviewCalls.slice(0, 5).map((call) => call.sort)).toEqual([
      'name:desc',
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

  it('Investors sets collection and clears the params the other pills own, keeping search', () => {
    setUrlParams('roles=Founder&isRecent=true&investorType=FUND&search=mira');
    render(<MembersQuickFilters totalMembers={27} />);

    fireEvent.click(pill(/^Investors/));

    expect(storeParams()).toEqual({ search: 'mira', collection: 'investors' });
    expect(pill(/^Investors/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('Founders sets collection=founders', () => {
    render(<MembersQuickFilters totalMembers={27} />);

    fireEvent.click(pill(/^Founders/));

    expect(storeParams()).toEqual({ collection: 'founders' });
  });

  it('PL Staff sets collection=plStaff', () => {
    render(<MembersQuickFilters totalMembers={27} />);

    fireEvent.click(pill(/^PL Staff/));

    expect(storeParams()).toEqual({ collection: 'plStaff' });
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

  it('shows the Founders, Investors, Researchers and PL Staff cards only at rest', () => {
    render(<MembersQuickFilters totalMembers={27} />);

    expect(cards().map((card) => card.getAttribute('aria-label'))).toEqual([
      'Founders',
      'Investors',
      'Researchers',
      'PL Staff',
    ]);
    expect(allMembersHeading()).toBeInTheDocument();
    expect(screen.getByText('People with a current founder role')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /First of collection=investors/ })).toHaveAttribute(
      'href',
      '/members/collection=investors-1',
    );
  });

  it('holds the count and rows with placeholders while the preview loads', () => {
    mockCardState = 'loading';
    render(<MembersQuickFilters totalMembers={27} />);

    const founders = screen.getByRole('region', { name: 'Founders' });
    expect(founders).toHaveAttribute('aria-busy', 'true');
    expect(within(founders).getByText('People with a current founder role')).toBeInTheDocument();
    expect(within(founders).getByRole('button', { name: 'See all Founders' })).toBeInTheDocument();
    expect(within(founders).queryByRole('link')).not.toBeInTheDocument();
    expect(founders.querySelectorAll('.react-loading-skeleton')).toHaveLength(10);
  });

  it('leaves the count and rows empty when the preview fails', () => {
    mockCardState = 'error';
    render(<MembersQuickFilters totalMembers={27} />);

    const founders = screen.getByRole('region', { name: 'Founders' });
    expect(founders).toHaveAttribute('aria-busy', 'false');
    expect(within(founders).getByText('People with a current founder role')).toBeInTheDocument();
    expect(within(founders).queryByRole('link')).not.toBeInTheDocument();
    expect(founders.querySelector('.react-loading-skeleton')).not.toBeInTheDocument();
  });

  it.each([
    ['a search', 'search=mira'],
    ['a pill', 'collection=investors'],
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

    expect(cards()).toHaveLength(4);
  });

  it("a card's See all applies its pill and the cards go", () => {
    render(<MembersQuickFilters totalMembers={27} />);

    fireEvent.click(screen.getByRole('button', { name: 'See all Researchers' }));

    expect(storeParams()).toEqual({ collection: 'researchers' });
    expect(pill(/^Researchers/)).toHaveAttribute('aria-pressed', 'true');
    expect(cards()).toHaveLength(0);
    expect(allMembersHeading()).not.toBeInTheDocument();
  });

  it('a press on the card itself applies its pill, but a press on a member link does not', () => {
    render(<MembersQuickFilters totalMembers={27} />);

    fireEvent.click(screen.getByRole('link', { name: /First of collection=investors/ }));
    expect(storeParams()).toEqual({});

    fireEvent.click(screen.getByText('Members with an investor profile'));
    expect(storeParams()).toEqual({ collection: 'investors' });
  });

  it('Clear All brings back All and the cards', () => {
    setUrlParams('isRecent=true');
    render(<MembersQuickFilters totalMembers={27} />);
    expect(cards()).toHaveLength(0);

    act(() => useFilterStore.getState().clearParams());

    expect(pill(/^All$/)).toHaveAttribute('aria-pressed', 'true');
    expect(cards()).toHaveLength(4);
  });

  describe('collection header', () => {
    const summary = () => screen.queryByRole('region', { name: /^About / });

    it.each([
      ['collection=founders', 'Founders', 'People with a current founder role'],
      ['collection=investors', 'Investors', 'Members with an investor profile'],
      [
        'collection=researchers',
        'Researchers',
        'Researchers, scientists, professors, and members of research teams',
      ],
      ['collection=plStaff', 'PL Staff', 'People on the Protocol Labs team'],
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
      setUrlParams('collection=investors');
      render(<MembersQuickFilters totalMembers={27} />);

      expect(summary()).toHaveAttribute('aria-busy', 'false');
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
      setUrlParams('collection=investors');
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
      setUrlParams('collection=investors');
      const { container } = render(<MembersQuickFilters totalMembers={27} />);

      expect(within(summary()!).getByRole('heading', { name: 'Investors' })).toBeInTheDocument();
      expect(summary()).toHaveAttribute('aria-busy', 'true');
      expect(container.querySelectorAll('.react-loading-skeleton').length).toBeGreaterThan(0);
      expect(within(summary()!).queryByRole('term')).not.toBeInTheDocument();
    });

    it("asks for the stats of the pill's own params, not the search", () => {
      setUrlParams('collection=founders&search=ada');
      render(<MembersQuickFilters totalMembers={27} />);

      expect(mockStatsQueries.filter(Boolean).map((query) => decodeURIComponent(query!))).toContain(
        'collection=founders',
      );
      expect(mockStatsQueries.filter(Boolean).every((query) => !query!.includes('search'))).toBe(true);
    });
  });
});
