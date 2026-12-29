/**
 * LAB-3821: the bar that heads the members list, with the real rail, URL sync and loader. The list and its total come
 * from the server for the URL, so a test lands each push itself.
 */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { useFilterStore } from '@/services/members/store';
import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';
import { useMembersListRequest } from '@/services/members/useMembersListRequest';

const push = jest.fn();
const replace = jest.fn();
let mockSearch = '';
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace, refresh: jest.fn(), prefetch: jest.fn() }),
  usePathname: () => '/members',
  useSearchParams: () => new URLSearchParams(mockSearch),
}));
const mockFiltersChange = jest.fn();
jest.mock('@/analytics/members.analytics', () => {
  const others = new Proxy(
    {},
    { get: (_target, name) => (name === 'onMembersFiltersChange' ? mockFiltersChange : () => undefined) },
  );
  return { useMemberAnalytics: () => others };
});
const mockTotals: Record<string, number> = { 'collection=founders': 798, 'isRecent=true': 12 };
jest.mock('@/components/page/members/MembersQuickFilters/hooks/useGetMembersPreview', () => ({
  useGetMembersPreview: ({ query }: { query: string }) => ({ data: { total: mockTotals[query] ?? 5, items: [] } }),
}));
jest.mock('@/components/page/members/MembersQuickFilters/hooks/useGetMembersStats', () => ({
  useGetMembersStats: () => ({ data: undefined, isLoading: false }),
}));
jest.mock('@/services/members/hooks/useInfiniteMembersList', () => ({
  useInfiniteMembersList: () => ({ data: [], hasNextPage: false, fetchNextPage: jest.fn() }),
}));
const mockOptions = (values: string[]) => () => ({
  data: values.map((value) => ({ value, label: value, count: 1 })),
  isLoading: false,
});
jest.mock('@/services/members/hooks/useGetTopics', () => ({
  useGetTopics: (...args: []) => mockOptions(['AI', 'DeFi', 'Web3'])(...args),
}));
jest.mock('@/services/members/hooks/useGetRoles', () => ({
  useGetRoles: (...args: []) => mockOptions(['Founder', 'Engineer'])(...args),
}));
jest.mock('@/services/members/hooks/useGetInvestorTypes', () => ({
  useGetInvestorTypes: (...args: []) => mockOptions(['ANGEL', 'FUND'])(...args),
}));
jest.mock('@/services/members/hooks/useGetResearchFocusAreas', () => ({
  useGetResearchFocusAreas: (...args: []) => mockOptions(['Neurotech'])(...args),
}));
jest.mock('@/services/access-control/hooks/useOfficeHoursAccess', () => ({
  useOfficeHoursAccess: () => ({ canViewDemand: true }),
}));
jest.mock('@/services/access-control/hooks/useAffinityAccess', () => ({
  useAffinityAccess: () => ({ hasAccess: false }),
}));
jest.mock('@/components/page/members/MembersSearch', () => ({ MembersSearch: () => null }));
jest.mock('@/components/page/members/MembersInvitePrompt', () => ({ MembersInvitePrompt: () => null }));

import MemberInfiniteList from '@/components/page/members/MemberInfiniteList';
import { MembersContentLoader } from '@/components/page/members/MembersContentLoader';
import { MembersFilter } from '@/components/page/members/MembersFilter';
import { MembersFilterUrlSync } from '@/components/page/members/MembersFilterUrlSync';

const page = (query: string, total: number) => {
  const listSearchParams = Object.fromEntries(new URLSearchParams(query));
  return (
    <>
      <MembersFilterUrlSync>
        <aside aria-label="Rail">
          <MembersFilter filterValues={undefined} userInfo={{} as never} isUserLoggedIn searchParams={{}} />
        </aside>
      </MembersFilterUrlSync>
      <MembersContentLoader listSearchParams={listSearchParams}>
        <MemberInfiniteList searchParams={listSearchParams} members={[]} totalItems={total} />
      </MembersContentLoader>
    </>
  );
};

const wait = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));
const setUrl = (query: string) => {
  mockSearch = new URLSearchParams(query).toString();
  window.history.replaceState(null, '', mockSearch ? `/members?${mockSearch}` : '/members');
};
let view: ReturnType<typeof render>;
const open = async (query: string, total: number) => {
  setUrl(query);
  view = render(page(query, total));
  await wait(1000);
  push.mockClear();
  mockFiltersChange.mockClear();
};
/** The server's list for a URL arrives, with that URL. */
const land = async (query: string, total: number) => {
  setUrl(query);
  view.rerender(page(query, total));
  await wait(0);
};
const pushed = () => push.mock.calls.map(([url]) => Object.fromEntries(new URL(url, 'http://x').searchParams));

const rail = () => within(screen.getByRole('complementary', { name: 'Rail' }));
const railCount = () => rail().getByRole('heading', { name: /Filters/ });
const bar = () => document.querySelector<HTMLElement>('[data-stuck]')!;
const count = () => (bar().hidden ? undefined : bar().querySelector('p')?.textContent);
const chips = () =>
  screen.queryAllByRole('button', { name: /^Remove filter / }).map((button) => button.getAttribute('title'));
const press = async (name: string) => {
  const button = screen.getByRole('button', { name });
  button.focus();
  fireEvent.click(button);
  await wait(0);
};

describe('Members applied filters bar', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    window.IntersectionObserver = class {
      observe() {}
      disconnect() {}
    } as unknown as typeof IntersectionObserver;
    push.mockClear();
    replace.mockClear();
    mockTotals['isRecent=true'] = 12;
    // jsdom has no layout: a wide row, so every chip fits.
    jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1200);
    act(() => {
      useFilterStore.getState().setAllParams(new URLSearchParams());
      useMembersFilterHydration.getState().setHydrated(false);
      useMembersListRequest.setState({ requestedKey: null });
    });
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    setUrl('');
  });

  it('is not there with nothing applied, and params the API ignores are nothing', async () => {
    await open('sort=Name,desc&utm_source=x&stage=SEED', 3);
    expect(count()).toBeUndefined();
    expect(railCount()).not.toHaveTextContent(/\d/);
    expect(screen.getByRole('heading', { name: 'All members 3' })).toBeInTheDocument();
  });

  it('removes a filter with one push at once, and none after the debounce', async () => {
    await open('roles=Founder|Engineer&sort=Name,desc', 9);
    expect(chips()).toEqual(['Founder', 'Engineer']);
    expect(railCount()).toHaveTextContent('2');

    await press('Remove filter Founder');
    expect(pushed()).toEqual([{ roles: 'Engineer', sort: 'Name,desc' }]);
    expect(chips()).toEqual(['Engineer']);
    expect(railCount()).toHaveTextContent('1');

    await land('roles=Engineer&sort=Name,desc', 4);
    await wait(3000);
    expect(push).toHaveBeenCalledTimes(1);
    expect(mockFiltersChange).toHaveBeenCalledTimes(1);
  });

  // The rail's tag input writes its value back when it changes, which used to restart the 700 ms.
  it('removes an investment focus at once, though its input answers the change', async () => {
    await open('investmentFocus=AI|Web3', 81);
    await press('Remove filter Invests in AI');
    expect(pushed()).toEqual([{ investmentFocus: 'Web3' }]);
    await land('investmentFocus=Web3', 11);
    await wait(3000);
    expect(push).toHaveBeenCalledTimes(1);
  });

  it('takes a pick still waiting for the debounce along, in the same push', async () => {
    await open('roles=Founder', 9);
    fireEvent.click(rail().getByText('Engineer'));
    await wait(300);
    expect(push).not.toHaveBeenCalled();

    await press('Remove filter Founder');
    expect(pushed()).toEqual([{ roles: 'Engineer' }]);
    await wait(3000);
    expect(push).toHaveBeenCalledTimes(1);
  });

  it('keeps a removed value off when the rail changes next, and waits again for a rail pick', async () => {
    await open('roles=Founder|Engineer', 9);
    await press('Remove filter Founder');
    await land('roles=Engineer', 4);
    fireEvent.click(rail().getByText('Engineer'));
    await wait(699);
    expect(push).toHaveBeenCalledTimes(1);
    await wait(1);
    expect(pushed()).toEqual([{ roles: 'Engineer' }, {}]);
  });

  it('leaves a pill press behind the debounce, as before', async () => {
    await open('', 3725);
    fireEvent.click(screen.getByRole('button', { name: /^Founders/ }));
    await wait(699);
    expect(push).not.toHaveBeenCalled();
    await wait(1);
    expect(pushed()).toEqual([{ collection: 'founders' }]);
  });

  it('holds two presses made before the page renders again', async () => {
    await open('roles=Founder|Engineer&search=anna', 9);
    const buttons = ['Founder', 'Engineer'].map((name) =>
      screen.getByRole('button', { name: `Remove filter ${name}` }),
    );
    act(() => buttons.forEach((button) => button.click()));
    await wait(0);
    expect(pushed()).toEqual([{ search: 'anna' }]);
  });

  it('keeps the count of the list on screen, dimmed, until the new list lands', async () => {
    await open('collection=founders&search=anna', 7);
    expect(count()).toBe('7 members in Founders');
    expect(chips()).toEqual(['“anna”']);

    await press('Remove filter “anna”');
    expect(count()).toBe('7 members in Founders');
    expect(bar().querySelector('p')).toHaveClass('stale');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();

    await land('collection=founders', 798);
    expect(count()).toBe('798 members in Founders');
    expect(bar().querySelector('p')).not.toHaveClass('stale');
    expect(screen.getByRole('status')).toHaveTextContent('798 members in Founders');
  });

  it('names the pressed pill in the count, not as a chip, unless no pill shows it', async () => {
    await open('collection=founders', 1);
    expect(chips()).toEqual([]);
    expect(count()).toBe('1 member in Founders');

    // Set by a link from Teams: no pill is pressed for the two together.
    act(() => useFilterStore.getState().setParam('teamCollection', 'startups'));
    expect(chips()).toEqual(['Founders', 'Teams: Startups']);
  });

  it('shows New this month as a chip while its pill is hidden for too few members', async () => {
    mockTotals['isRecent=true'] = 1;
    await open('isRecent=true', 1);
    expect(chips()).toEqual(['New this month']);
    expect(count()).toBe('1 member');
  });

  it('shows no office hours chip beside topics, and shows it once they are gone', async () => {
    await open('topics=AI&hasOfficeHours=true', 77);
    expect(chips()).toEqual(['AI']);
    expect(railCount()).toHaveTextContent('1');

    await press('Remove filter AI');
    expect(chips()).toEqual(['Office hours']);
  });

  it('takes the filters only that collection offers out with it', async () => {
    await open('collection=researchers&researchFocusAreas=Neurotech&teamCollection=startups', 2);
    expect(chips()).toEqual(['Researchers', 'Teams: Startups', 'Neurotech']);
    await press('Remove filter Researchers');
    expect(pushed()).toEqual([{ teamCollection: 'startups' }]);
  });

  it.each([
    ['the bar', () => screen.getByRole('button', { name: 'Clear all' })],
    ['the rail', () => rail().getByRole('button', { name: 'Clear All' })],
    ['the empty result', () => screen.getByText('clear all the criteria.')],
  ])('clears every filter from %s with one push at once, and keeps the sort and the view', async (_from, button) => {
    await open('topics=AI|DeFi&hasOfficeHours=true&stage=SEED&sort=Name,desc&viewType=list&utm_source=x', 0);

    fireEvent.click(button());
    await wait(0);

    const left = { sort: 'Name,desc', viewType: 'list', utm_source: 'x' };
    expect(pushed()).toEqual([left]);
    expect(chips()).toEqual([]);
    await land(new URLSearchParams(left).toString(), 3725);
    await wait(3000);
    expect(push).toHaveBeenCalledTimes(1);
  });

  it('brings a removed chip back on Back', async () => {
    await open('roles=Founder|Engineer', 9);
    await press('Remove filter Founder');
    await land('roles=Engineer', 4);

    window.history.replaceState(null, '', '/members?roles=Founder%7CEngineer');
    act(() => void window.dispatchEvent(new PopStateEvent('popstate')));
    await land('roles=Founder|Engineer', 9);
    await wait(3000);

    expect(chips()).toEqual(['Founder', 'Engineer']);
    expect(push).toHaveBeenCalledTimes(1);
  });

  it('reads the filters from the URL, not the last visit, until the store has them', () => {
    act(() => useFilterStore.getState().setAllParams(new URLSearchParams('roles=Founder')));
    setUrl('collection=founders&topics=AI');
    render(<MemberInfiniteList searchParams={{ collection: 'founders', topics: 'AI' }} members={[]} totalItems={7} />);
    expect(count()).toBe('7 members in Founders');
    expect(chips()).toEqual(['AI']);
  });

  it('counts each value on the phone button too', async () => {
    await open('roles=Founder|Engineer&sort=Name,desc', 9);
    expect(screen.getByRole('button', { name: /^Filters/ })).toHaveTextContent('2');
  });

  it('hands the focus to the list when the last chip goes', async () => {
    await open('roles=Founder', 9);
    await press('Remove filter Founder');
    expect(screen.getByRole('group', { name: 'Members list' })).toHaveFocus();
  });
});
