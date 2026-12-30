import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server.node';

import { useFilterStore } from '@/services/members/store';
import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';
import { MembersQuickFilters } from '@/components/page/members/MembersQuickFilters';
import { getActiveMemberFilters } from '@/components/page/members/utils/getActiveMemberFilters';

let mockUrl = '';
jest.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(mockUrl) }));

const TOTALS: Record<string, number> = {
  'collection=founders': 12,
  'collection=investors': 7,
  'collection=researchers': 4,
  'collection=plStaff': 3,
  'isRecent=true': 11,
};

let mockRecentTotal: number | undefined = TOTALS['isRecent=true'];
let mockRecentFailed = false;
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
      return {
        data: mockRecentTotal === undefined ? undefined : { total: mockRecentTotal, items: [] },
        isError: mockRecentFailed,
      };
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

/** Here the list arrives at once: it follows the store, as the page's list does once the server has answered. */
function QuickFilters() {
  const params = useFilterStore((state) => state.params);
  return (
    <MembersQuickFilters
      totalMembers={27}
      isListAtRest={getActiveMemberFilters(params).length === 0}
      listSearchParams={Object.fromEntries(params)}
    />
  );
}

/** The list on screen was rendered for `listQuery`, whatever the store holds; `{ total: undefined }` while it lags. */
const listAt = (listQuery: string, { total }: { total: number | undefined } = { total: 27 }) => {
  const listSearchParams = Object.fromEntries(new URLSearchParams(listQuery));
  return (
    <MembersQuickFilters
      totalMembers={total}
      isListAtRest={getActiveMemberFilters(new URLSearchParams(listQuery)).length === 0}
      listSearchParams={listSearchParams}
    />
  );
};

const setUrlParams = (query: string) => act(() => useFilterStore.getState().setAllParams(new URLSearchParams(query)));
const storeParams = () => Object.fromEntries(useFilterStore.getState().params);
const pill = (name: RegExp) => screen.getByRole('button', { name });
/** Every region on screen, the pill's "About …" header included, so a header that shows too early is counted. */
const regions = () => screen.queryAllByRole('region').map((region) => region.getAttribute('aria-label'));
const cards = () => screen.queryAllByRole('region');
const allMembersHeading = () => screen.queryByRole('heading', { name: 'All members 27' });

describe('MembersQuickFilters', () => {
  beforeEach(() => {
    mockUrl = '';
    mockPreviewCalls.length = 0;
    mockRecentTotal = TOTALS['isRecent=true'];
    mockRecentFailed = false;
    mockCardState = 'ready';
    mockStats = { data: STATS, isLoading: false, isError: false };
    mockStatsQueries.length = 0;
    TOTALS['collection=researchers'] = 4;
    setUrlParams('');
    act(() => useMembersFilterHydration.getState().setHydrated(true));
  });

  it('LAB-3650: presses the pill at once, but swaps the cards, the heading and the header only when the list arrives', () => {
    const view = render(listAt(''));
    expect(regions()).toEqual(['Founders', 'Investors', 'Researchers']);

    fireEvent.click(pill(/^Founders/));
    expect(pill(/^Founders/)).toHaveAttribute('aria-pressed', 'true');
    expect(regions()).toEqual(['Founders', 'Investors', 'Researchers']);
    expect(allMembersHeading()).toBeInTheDocument();

    view.rerender(listAt('collection=founders', { total: undefined }));
    expect(regions()).toEqual(['About Founders']);
    expect(screen.queryByRole('heading', { name: /^All members/ })).not.toBeInTheDocument();
  });

  it('LAB-3650: switching pills keeps the old header over the old list until the new list arrives', () => {
    setUrlParams('collection=founders');
    const view = render(listAt('collection=founders'));
    expect(regions()).toEqual(['About Founders']);

    fireEvent.click(pill(/^Investors/));
    expect(pill(/^Investors/)).toHaveAttribute('aria-pressed', 'true');
    expect(regions()).toEqual(['About Founders']);

    view.rerender(listAt('collection=investors'));
    expect(regions()).toEqual(['About Investors']);
  });

  it('LAB-3650: pressing the active pill keeps its header until the unfiltered list arrives with the cards', () => {
    setUrlParams('collection=founders');
    const view = render(listAt('collection=founders'));

    fireEvent.click(pill(/^Founders/));
    expect(pill(/^All$/)).toHaveAttribute('aria-pressed', 'true');
    expect(regions()).toEqual(['About Founders']);

    view.rerender(listAt(''));
    expect(regions()).toEqual(['Founders', 'Investors', 'Researchers']);
  });

  it("LAB-3835: shows the URL's pill, header and sort before the store has read the URL, not the last visit's", () => {
    mockUrl = 'collection=investors&sort=Name,desc';
    setUrlParams('collection=founders');
    act(() => useMembersFilterHydration.getState().setHydrated(false));
    render(listAt(mockUrl));

    const expectInvestors = () => {
      expect(pill(/^Investors/)).toHaveAttribute('aria-pressed', 'true');
      expect(pill(/^Founders/)).toHaveAttribute('aria-pressed', 'false');
      expect(regions()).toEqual(['About Investors']);
    };
    expectInvestors();
    expect(mockPreviewCalls[0].sort).toBe('name:desc');

    setUrlParams(mockUrl);
    act(() => useMembersFilterHydration.getState().setHydrated(true));
    expectInvestors();
  });

  it('LAB-3835: has the pills, the loading cards and the heading in the server HTML', () => {
    mockCardState = 'loading';
    mockRecentTotal = undefined;
    act(() => useMembersFilterHydration.getState().setHydrated(false));
    document.body.innerHTML = renderToString(listAt(''));

    expect(within(screen.getByRole('group', { name: 'Quick filters' })).getAllByRole('button')).toHaveLength(4);
    expect(regions()).toEqual(['Founders', 'Investors', 'Researchers']);
    expect(allMembersHeading()).toBeInTheDocument();
    document.body.innerHTML = '';
  });

  it('LAB-3835: New this month holds its place unseen while its count loads, and goes when it fails', () => {
    mockRecentTotal = undefined;
    const { rerender } = render(listAt(''));
    const group = screen.getByRole('group', { name: 'Quick filters' });
    const held = within(group).getByText('New this month');
    expect(held).toHaveAttribute('aria-hidden', 'true');
    expect(held).toHaveClass('held');

    mockRecentFailed = true;
    rerender(listAt(''));
    expect(within(group).queryByText('New this month')).not.toBeInTheDocument();
  });

  it('LAB-3835: a pill keeps room for its count until the count comes or fails', () => {
    mockCardState = 'loading';
    const { rerender } = render(listAt(''));
    const rooms = () => document.querySelectorAll('button .countLoading').length;
    expect(rooms()).toBe(3);

    mockCardState = 'error';
    rerender(listAt(''));
    expect(rooms()).toBe(0);
  });

  it('hides a group whose count is 0', () => {
    TOTALS['collection=researchers'] = 0;
    render(<QuickFilters />);

    expect(screen.queryByRole('button', { name: /^Researchers/ })).not.toBeInTheDocument();
    expect(cards().map((card) => card.getAttribute('aria-label'))).toEqual(['Founders', 'Investors']);
  });

  it('shows the five pills with the members-search totals, All pressed at rest', () => {
    render(<QuickFilters />);

    const group = screen.getByRole('group', { name: 'Quick filters' });
    expect(
      within(group)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['All', 'Founders12', 'Investors7', 'Researchers4', 'New this month11']);
    expect(pill(/^All$/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('asks members-search for three members per card and one for the New this month count', () => {
    render(<QuickFilters />);

    expect(mockPreviewCalls.slice(0, 4).map((call) => call.limit)).toEqual([3, 3, 3, 1]);
  });

  it("asks for the cards in the page's sort (Default without one) and for New this month's count in Default", () => {
    const { unmount } = render(<QuickFilters />);
    expect(mockPreviewCalls.slice(0, 4).map((call) => call.sort)).toEqual(Array(4).fill('priority:asc'));
    unmount();

    mockPreviewCalls.length = 0;
    setUrlParams('sort=Name,desc');
    render(<QuickFilters />);
    expect(mockPreviewCalls.slice(0, 4).map((call) => call.sort)).toEqual([
      'name:desc',
      'name:desc',
      'name:desc',
      'priority:asc',
    ]);
  });

  it.each([
    ['fewer than 2', 1],
    ['unknown (loading or failed)', undefined],
  ])('hides New this month while its total is %s', (_label, total) => {
    mockRecentTotal = total;
    render(<QuickFilters />);

    expect(screen.queryByRole('button', { name: /^New this month/ })).not.toBeInTheDocument();
    expect(pill(/^Founders/)).toBeInTheDocument();
  });

  it('shows New this month from 2', () => {
    mockRecentTotal = 2;
    render(<QuickFilters />);

    expect(pill(/^New this month 2$/)).toBeInTheDocument();
  });

  it('keeps an isRecent deep link as a filter with the pill hidden: no pressed pill, no header, no cards', () => {
    mockRecentTotal = 1;
    setUrlParams('isRecent=true');
    render(<QuickFilters />);

    const pressed = screen.getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') === 'true');
    expect(pressed).toHaveLength(0);
    expect(screen.queryByRole('region', { name: /^About / })).not.toBeInTheDocument();
    expect(cards()).toHaveLength(0);
    expect(storeParams()).toEqual({ isRecent: 'true' });
  });

  it('Investors sets collection and clears the params the other pills own, keeping search', () => {
    setUrlParams('roles=Founder&isRecent=true&investorType=FUND&search=mira');
    render(<QuickFilters />);

    fireEvent.click(pill(/^Investors/));

    expect(storeParams()).toEqual({ search: 'mira', collection: 'investors' });
    expect(pill(/^Investors/)).toHaveAttribute('aria-pressed', 'true');
  });

  it("switching collection drops the filters the new collection's rail does not offer (LAB-3630)", () => {
    setUrlParams('collection=founders&topics=AI&hasOfficeHours=true&isPortCoFounder=true&search=mira');
    render(<QuickFilters />);

    fireEvent.click(pill(/^Researchers/));
    expect(storeParams()).toEqual({ collection: 'researchers', topics: 'AI', search: 'mira' });

    act(() => useFilterStore.getState().setParam('researchFocusAreas', 'Digital Human Rights'));
    fireEvent.click(pill(/^Investors/));
    expect(storeParams()).toEqual({ collection: 'investors', search: 'mira' });
  });

  it('Founders sets collection=founders', () => {
    render(<QuickFilters />);

    fireEvent.click(pill(/^Founders/));

    expect(storeParams()).toEqual({ collection: 'founders' });
  });

  it('does not show a PL Staff pill, and an old plStaff link presses no pill', () => {
    const { unmount } = render(<QuickFilters />);
    expect(screen.queryByRole('button', { name: /^PL Staff/ })).not.toBeInTheDocument();
    unmount();

    setUrlParams('collection=plStaff');
    render(<QuickFilters />);
    const pressed = screen.getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') === 'true');
    expect(pressed).toHaveLength(0);
    expect(screen.queryByRole('region', { name: /^About / })).not.toBeInTheDocument();
  });

  it('New this month sets isRecent', () => {
    setUrlParams('isInvestor=true');
    render(<QuickFilters />);

    fireEvent.click(pill(/^New this month/));

    expect(storeParams()).toEqual({ isRecent: 'true' });
  });

  it('pressing the active pill returns to All', () => {
    setUrlParams('isRecent=true&search=mira');
    render(<QuickFilters />);

    fireEvent.click(pill(/^New this month/));

    expect(storeParams()).toEqual({ search: 'mira' });
    expect(pill(/^All$/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('presses no pill when a pill param is set that matches none of them', () => {
    setUrlParams('roles=CTO');
    render(<QuickFilters />);

    const pressed = screen.getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') === 'true');
    expect(pressed).toHaveLength(0);
  });

  it('shows the Founders, Investors and Researchers cards only at rest', () => {
    render(<QuickFilters />);

    expect(cards().map((card) => card.getAttribute('aria-label'))).toEqual(['Founders', 'Investors', 'Researchers']);
    expect(allMembersHeading()).toBeInTheDocument();
    expect(screen.queryByText('People with a current founder role')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /First of collection=investors/ })).toHaveAttribute(
      'href',
      '/members/collection=investors-1',
    );
  });

  it('holds the count and rows with placeholders while the preview loads', () => {
    mockCardState = 'loading';
    render(<QuickFilters />);

    const founders = screen.getByRole('region', { name: 'Founders' });
    expect(founders).toHaveAttribute('aria-busy', 'true');
    expect(within(founders).getByRole('heading', { name: /^Founders/ })).toBeInTheDocument();
    expect(within(founders).queryByText('People with a current founder role')).not.toBeInTheDocument();
    expect(within(founders).getByRole('button', { name: 'See all Founders' })).toBeInTheDocument();
    expect(within(founders).queryByRole('link')).not.toBeInTheDocument();
    expect(founders.querySelectorAll('.react-loading-skeleton')).toHaveLength(10);
  });

  it('leaves the count and rows empty when the preview fails', () => {
    mockCardState = 'error';
    render(<QuickFilters />);

    const founders = screen.getByRole('region', { name: 'Founders' });
    expect(founders).toHaveAttribute('aria-busy', 'false');
    expect(within(founders).queryByText('People with a current founder role')).not.toBeInTheDocument();
    expect(within(founders).queryByRole('link')).not.toBeInTheDocument();
    expect(founders.querySelector('.react-loading-skeleton')).not.toBeInTheDocument();
  });

  it.each([
    ['a search', 'search=mira'],
    ['a pill', 'collection=investors'],
    ['another rail filter', 'topics=AI'],
  ])('hides the cards with %s', (_label, query) => {
    setUrlParams(query);
    render(<QuickFilters />);

    expect(regions().filter((label) => !label?.startsWith('About '))).toEqual([]);
    expect(allMembersHeading()).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Quick filters' })).toBeInTheDocument();
  });

  it('shows the All members heading without a count while the list still has a filtered total', () => {
    render(listAt('', { total: undefined }));

    expect(screen.getByRole('heading', { name: 'All members' })).toBeInTheDocument();
    expect(allMembersHeading()).not.toBeInTheDocument();
  });

  it('keeps the cards with only sort, view type or params that are not list filters', () => {
    setUrlParams('sort=Name,desc&viewType=list&utm_source=email&dialog=invite&searchBy=old');
    render(<QuickFilters />);

    expect(cards()).toHaveLength(3);
  });

  it("a card's See all applies its pill and the cards go", () => {
    render(<QuickFilters />);

    fireEvent.click(screen.getByRole('button', { name: 'See all Researchers' }));

    expect(storeParams()).toEqual({ collection: 'researchers' });
    expect(pill(/^Researchers/)).toHaveAttribute('aria-pressed', 'true');
    expect(regions()).toEqual(['About Researchers']);
    expect(allMembersHeading()).not.toBeInTheDocument();
  });

  it('a press on the card itself applies its pill, but a press on a member link does not', () => {
    render(<QuickFilters />);

    fireEvent.click(screen.getByRole('link', { name: /First of collection=investors/ }));
    expect(storeParams()).toEqual({});

    fireEvent.click(within(screen.getByRole('region', { name: 'Investors' })).getByRole('heading'));
    expect(storeParams()).toEqual({ collection: 'investors' });
  });

  it('Clear All brings back All and the cards', () => {
    setUrlParams('isRecent=true');
    render(<QuickFilters />);
    expect(regions()).toEqual(['About New this month']);

    act(() => useFilterStore.getState().clearParams());

    expect(pill(/^All$/)).toHaveAttribute('aria-pressed', 'true');
    expect(cards()).toHaveLength(3);
  });

  describe('collection header', () => {
    const summary = () => screen.queryByRole('region', { name: /^About / });

    it.each([
      ['collection=founders', 'Founders'],
      ['collection=investors', 'Investors'],
      ['collection=researchers', 'Researchers'],
      ['isRecent=true', 'New this month'],
    ])('shows the header for %s: %s', (query, title) => {
      setUrlParams(query);
      render(<QuickFilters />);

      const header = screen.getByRole('region', { name: `About ${title}` });
      expect(within(header).getByRole('heading', { name: title })).toBeInTheDocument();
      expect(regions()).toEqual([`About ${title}`]);
      expect(allMembersHeading()).not.toBeInTheDocument();
    });

    it('is not busy once the figures are in', () => {
      setUrlParams('collection=investors');
      render(<QuickFilters />);

      expect(summary()).toHaveAttribute('aria-busy', 'false');
    });

    it('is not shown at rest', () => {
      render(<QuickFilters />);
      expect(summary()).not.toBeInTheDocument();
    });

    it('is not shown when the pill params match no pill', () => {
      setUrlParams('roles=CTO');
      render(<QuickFilters />);
      expect(summary()).not.toBeInTheDocument();
    });

    it('links teams and projects to the counted lists, and leaves members and office hours as text', () => {
      mockStats = {
        data: { members: 12, teams: 4, officeHoursHeld: 1, projects: 5 },
        isLoading: false,
        isError: false,
      };
      setUrlParams('collection=investors');
      render(<QuickFilters />);

      const header = summary()!;
      expect(within(header).getByRole('link', { name: '4 teams' })).toHaveAttribute(
        'href',
        '/teams?memberCollection=investors',
      );
      expect(within(header).getByRole('link', { name: '5 projects' })).toHaveAttribute(
        'href',
        '/projects?memberCollection=investors',
      );
      expect(within(header).queryByRole('link', { name: /members/ })).not.toBeInTheDocument();
      expect(within(header).queryByRole('link', { name: /office hour/ })).not.toBeInTheDocument();
    });

    it('opens New this month counts with memberCollection=recent', () => {
      mockStats = {
        data: { members: 2, teams: 2, officeHoursHeld: 0, projects: 1 },
        isLoading: false,
        isError: false,
      };
      setUrlParams('isRecent=true');
      render(<QuickFilters />);

      expect(within(summary()!).getByRole('link', { name: '2 teams' })).toHaveAttribute(
        'href',
        '/teams?memberCollection=recent',
      );
      expect(within(summary()!).getByRole('link', { name: '1 project' })).toHaveAttribute(
        'href',
        '/projects?memberCollection=recent',
      );
      expect(within(summary()!).queryByRole('link', { name: /members/ })).not.toBeInTheDocument();
    });

    it('shows the non-zero stats as figures, singular for one, and leaves zeros out', () => {
      setUrlParams('collection=investors');
      render(<QuickFilters />);

      const terms = within(summary()!)
        .getAllByRole('term')
        .map((term) => term.textContent);
      const figures = within(summary()!)
        .getAllByRole('definition')
        .map((figure) => figure.textContent);
      expect(terms).toEqual(['members', 'projects', 'office hour held']);
      expect(figures).toEqual(['12', '5', '1']);
    });

    it('keeps the title but no stats when the stats fail', () => {
      mockStats = { data: undefined, isLoading: false, isError: true };
      setUrlParams('isRecent=true');
      render(<QuickFilters />);

      expect(within(summary()!).getByRole('heading', { name: 'New this month' })).toBeInTheDocument();
      expect(within(summary()!).queryByRole('term')).not.toBeInTheDocument();
    });

    it('holds the stats row with placeholders while the stats load', () => {
      mockStats = { data: undefined, isLoading: true, isError: false };
      setUrlParams('collection=investors');
      const { container } = render(<QuickFilters />);

      expect(within(summary()!).getByRole('heading', { name: 'Investors' })).toBeInTheDocument();
      expect(summary()).toHaveAttribute('aria-busy', 'true');
      expect(container.querySelectorAll('.react-loading-skeleton').length).toBeGreaterThan(0);
      expect(within(summary()!).queryByRole('term')).not.toBeInTheDocument();
    });

    it("asks for the stats of the pill's own params, not the search", () => {
      setUrlParams('collection=founders&search=ada');
      render(<QuickFilters />);

      expect(mockStatsQueries.filter(Boolean).map((query) => decodeURIComponent(query!))).toContain(
        'collection=founders',
      );
      expect(mockStatsQueries.filter(Boolean).every((query) => !query!.includes('search'))).toBe(true);
    });
  });
});
