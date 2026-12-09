import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { useFilterStore } from '@/services/members/store';
import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';
import { MembersQuickFilters } from '@/components/page/members/MembersQuickFilters';

const DEFAULT_ROLES: Record<string, { data?: string[]; isError: boolean }> = {
  founder: { data: ['Founder', 'Co-Founder'], isError: false },
  research: { data: ['Researcher'], isError: false },
};
let mockRoles = { ...DEFAULT_ROLES };

const TOTALS: Record<string, number> = {
  'roles=Founder&roles=Co-Founder': 12,
  'isInvestor=true': 7,
  'roles=Researcher': 4,
  'isRecent=true': 2,
};

const mockPreviewCalls: { query: string | undefined; limit: number }[] = [];

jest.mock('@/components/page/members/MembersQuickFilters/hooks/useGetCollectionRoles', () => ({
  useGetCollectionRoles: (query: string) => mockRoles[query],
}));

jest.mock('@/components/page/members/MembersQuickFilters/hooks/useGetMembersPreview', () => ({
  useGetMembersPreview: (input: { query: string | undefined; limit: number }) => {
    mockPreviewCalls.push(input);
    if (input.query === undefined) {
      return { data: undefined };
    }
    const query = decodeURIComponent(input.query);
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
const cards = () => screen.queryAllByRole('region');
const allMembersHeading = () => screen.queryByRole('heading', { name: 'All members 27' });

describe('MembersQuickFilters', () => {
  beforeEach(() => {
    mockPreviewCalls.length = 0;
    mockRoles = { ...DEFAULT_ROLES };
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
    ).toEqual(['All', 'Founders12', 'Investors7', 'Researchers4', 'Joined this month2']);
    expect(pill(/^All$/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('asks members-search for three members per card and one for the Joined this month count', () => {
    render(<MembersQuickFilters totalMembers={27} />);

    expect(mockPreviewCalls.slice(0, 4).map((call) => call.limit)).toEqual([3, 3, 3, 1]);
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

  it('Joined this month sets isRecent', () => {
    setUrlParams('isInvestor=true');
    render(<MembersQuickFilters totalMembers={27} />);

    fireEvent.click(pill(/^Joined this month/));

    expect(storeParams()).toEqual({ isRecent: 'true' });
  });

  it('pressing the active pill returns to All', () => {
    setUrlParams('isRecent=true&search=mira');
    render(<MembersQuickFilters totalMembers={27} />);

    fireEvent.click(pill(/^Joined this month/));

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
});
