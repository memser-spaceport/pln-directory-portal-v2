/**
 * LAB-3820: the bar that heads the teams list. Its chips, the "Filters" badge and every Clear read one description of
 * the filters; its count is the list on screen's.
 */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { notifyManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useTeamFilterStore } from '@/services/teams';
import { FilterHydrationMark } from '@/components/common/filters/FilterHydrationMark';
import { FilterStoreUrlSync } from '@/components/common/filters/FilterStoreUrlSync';
import { useTeamsFilterHydration } from '@/services/teams/useTeamsFilterHydration';
import type { IUserInfo } from '@/types/shared.types';

jest.mock('next/server', () => ({ NextResponse: {}, NextRequest: class {} }));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), refresh: jest.fn() }),
  usePathname: () => '/teams',
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

type Page = { isError: false; data: unknown[]; totalItems: number; followingTotal: number };
const pending: { query: string; resolve: (page: Page) => void }[] = [];
jest.mock('@/app/actions/teams.actions', () => ({
  getTeamList: (query: string) => new Promise<Page>((resolve) => pending.push({ query, resolve })),
}));
jest.mock('@/utils/third-party.helper', () => ({ getCookiesFromClient: () => ({ authToken: '' }) }));
const option = (value: string) => ({ value, count: 1, selected: false, disabled: false });
const mockFilterValues = {
  tags: ['AI', 'DeSci', 'BCI', 'Web3'].map(option),
  priorities: ['1', '99'].map(option),
};
jest.mock('@/app/teams/(teams-page)/hooks/useGetTeamsFilterValues', () => ({
  useTeamsFilters: () => ({ filterValues: mockFilterValues, isLoading: false, isError: false }),
}));
const STORED_VIEWER = { rbac: { effectivePermissions: [{ code: 'team.priority.read' }] } };
let mockCurrentUser: typeof STORED_VIEWER | null = STORED_VIEWER;
jest.mock('@/services/auth/store', () => {
  const state = {
    get currentUser() {
      return mockCurrentUser;
    },
  };
  const useStore = (select?: (s: unknown) => unknown) => (select ? select(state) : state);
  return { useCurrentUserStore: Object.assign(useStore, { getState: () => state }) };
});
let mockRecentTotal = 12;
jest.mock('@/components/page/teams/TeamsQuickFilters/hooks/useGetTeamsPreview', () => ({
  useGetTeamsPreview: ({ query }: { query: string }) => ({
    data: { total: query === 'isRecent=true' ? mockRecentTotal : 5, entries: [] },
  }),
}));
jest.mock('@/components/page/teams/TeamsQuickFilters/hooks/useGetTeamsStats', () => ({
  useGetTeamsStats: () => ({ data: undefined, isLoading: false }),
}));
jest.mock('@/services/team-news/hooks/useTeamNewsCounts', () => ({
  useTeamNewsCounts: () => undefined,
  useTeamNewsCount: () => undefined,
}));
jest.mock('@/services/follow/hooks/useFollowingTeamsCount', () => ({ useFollowingTeamsCount: (n: number) => n }));
jest.mock('@/components/page/teams/TeamsToolbar', () => ({ TeamsToolbar: () => null }));
jest.mock('@/components/page/team-details/TeamNews', () => ({ TeamNewsModal: () => null }));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { error: jest.fn() } }));
jest.mock('@/components/page/teams/TeamsSearch', () => ({ TeamsSearch: () => null }));
const mockFiltersChange = jest.fn();
jest.mock('@/analytics/teams.analytics', () => ({
  useTeamAnalytics: () =>
    new Proxy({}, { get: (_target, name) => (name === 'onTeamsFiltersChange' ? mockFiltersChange : jest.fn()) }),
}));
jest.mock('@/components/page/teams/TeamList/components/TeamGridView', () => ({
  TeamGridView: ({ team }: { team: { name: string } }) => <div>{team.name}</div>,
}));

import TeamsContent from '@/app/teams/(teams-page)/@content/TeamsContent';
import { TeamsAppliedFilters } from '@/components/page/teams/TeamsAppliedFilters';
import { TeamsFilter } from '@/components/page/teams/TeamsFilter';

const flush = () => act(async () => void jest.advanceTimersByTime(0));
const answer = async (total: number) => {
  const next = pending.shift();
  if (!next) throw new Error('no request is waiting');
  const data = Array.from({ length: total }, (_, index) => ({ id: `t${index}`, name: `Team ${index}` }));
  await act(async () => next.resolve({ isError: false, data, totalItems: total, followingTotal: 0 }));
};

async function open(search: string, total: number, userInfo?: IUserInfo) {
  window.history.replaceState(null, '', `/teams?${search}`);
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <FilterStoreUrlSync store={useTeamFilterStore} strategy="history">
        <FilterHydrationMark store={useTeamsFilterHydration} />
        <aside aria-label="Rail">
          <TeamsFilter filterValues={mockFilterValues as never} searchParams={{}} />
        </aside>
        <TeamsContent userInfo={userInfo} isLoggedIn={false} />
      </FilterStoreUrlSync>
    </QueryClientProvider>,
  );
  await flush();
  // A request sent before the URL was read is for another list.
  pending.splice(0, pending.length - 1);
  await answer(total);
}

const url = () => Object.fromEntries(new URLSearchParams(window.location.search));
const rail = () => within(screen.getByRole('complementary', { name: 'Rail' }));
const chips = () =>
  screen.queryAllByRole('button', { name: /^Remove filter / }).map((button) => button.getAttribute('title'));
const press = async (name: string) => {
  const button = screen.getByRole('button', { name });
  button.focus();
  fireEvent.click(button);
  await flush();
};
const bar = () => document.querySelector<HTMLElement>('[data-stuck]')!;
const count = () => (bar().hidden ? undefined : bar().querySelector('p')?.textContent);
const announced = () => screen.getByRole('status').textContent;

// The bar watches a mark that leaves the top of the screen when it sticks.
let observers: { callback: IntersectionObserverCallback; targets: Element[] }[] = [];
class FakeIntersectionObserver {
  private entry: (typeof observers)[number];
  constructor(callback: IntersectionObserverCallback) {
    this.entry = { callback, targets: [] };
    observers.push(this.entry);
  }
  observe(target: Element) {
    this.entry.targets.push(target);
  }
  unobserve() {}
  disconnect() {
    observers = observers.filter((observer) => observer !== this.entry);
  }
}
const scrollPast = (isPast: boolean) =>
  act(() => {
    const mark = bar().previousElementSibling!.firstElementChild!;
    const entry = { isIntersecting: !isPast, boundingClientRect: { top: isPast ? -10 : 200 } };
    observers
      .filter(({ targets }) => targets.includes(mark))
      .forEach(({ callback }) => callback([entry as IntersectionObserverEntry], {} as IntersectionObserver));
  });

describe('Teams applied filters bar', () => {
  beforeAll(() => notifyManager.setScheduler((callback) => callback()));
  beforeEach(() => {
    jest.useFakeTimers();
    window.IntersectionObserver = FakeIntersectionObserver as unknown as typeof IntersectionObserver;
    observers = [];
    pending.length = 0;
    mockRecentTotal = 12;
    mockFiltersChange.mockClear();
    // jsdom has no layout: a wide row, so every chip fits.
    jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1200);
    act(() => useTeamFilterStore.getState().setAllParams(new URLSearchParams()));
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('is not there with nothing applied', async () => {
    await open('sort=Name,desc&utm_source=x', 3);
    expect(count()).toBeUndefined();
    expect(chips()).toEqual([]);
  });

  it('takes a filter off the list, the address and the rail with one request', async () => {
    await open('tags=AI|Web3&sort=Name,desc', 3);
    expect(chips()).toEqual(['AI', 'Web3']);
    expect(rail().getByRole('heading', { name: /Filters/ })).toHaveTextContent('2');
    const pushState = jest.spyOn(window.history, 'pushState');

    await press('Remove filter AI');

    expect(url()).toEqual({ tags: 'Web3', sort: 'Name,desc' });
    expect(pushState).toHaveBeenCalledTimes(1);
    expect(pending).toHaveLength(1);
    expect(mockFiltersChange).toHaveBeenCalledTimes(1);
    expect(rail().getByRole('heading', { name: /Filters/ })).toHaveTextContent('1');
  });

  it('keeps a removed value off when the rail changes next, and takes it back on a new tick', async () => {
    await open('tags=AI|Web3', 3);
    await press('Remove filter AI');
    fireEvent.click(rail().getByText('BCI'));
    await flush();
    expect(url().tags).toBe('Web3|BCI');
    fireEvent.click(rail().getByText('AI'));
    await flush();
    expect(url().tags).toBe('Web3|BCI|AI');
  });

  it('holds two presses made before the page renders again', async () => {
    await open('tags=AI|Web3|BCI', 3);
    const [first, second] = ['AI', 'Web3'].map((name) => screen.getByRole('button', { name: `Remove filter ${name}` }));
    act(() => {
      first.click();
      second.click();
    });
    await flush();
    expect(url()).toEqual({ tags: 'BCI' });
  });

  it('keeps the count of the list on screen until the new one lands', async () => {
    await open('startups=true', 5);
    expect(count()).toBe('5 teams in Startups');

    await press('Startups 5');
    fireEvent.click(rail().getByText('AI'));
    await flush();
    expect(count()).toBe('5 teams in Startups');
    expect(announced()).toBe('');

    pending.splice(0, pending.length - 1);
    await answer(1);
    expect(count()).toBe('1 team');
    expect(announced()).toBe('1 team');
  });

  it('names the pressed pill in the count, not as a chip, unless no pill shows it', async () => {
    await open('isFund=true&priorities=1', 5);
    expect(chips()).toEqual(['Priority 1']);
    expect(count()).toBe('5 teams in Investment funds');

    // Another filter of the pills' own: none is pressed.
    act(() => useTeamFilterStore.getState().setParam('tags', 'AI'));
    expect(chips()).toEqual(['Investment funds', 'Priority 1', 'AI']);

    // The Following tab has no pills.
    act(() => useTeamFilterStore.getState().setAllParams(new URLSearchParams('isFund=true&followingOnly=true')));
    expect(chips()).toEqual(['Investment funds']);
  });

  it('shows New this month as a chip while its pill is hidden for too few teams', async () => {
    mockRecentTotal = 1;
    await open('isRecent=true', 1);
    expect(chips()).toEqual(['New this month']);
    expect(count()).toBe('1 team');
  });

  it.each([
    ['the bar', () => screen.getByRole('button', { name: 'Clear all' })],
    ['the rail', () => rail().getByRole('button', { name: 'Clear All' })],
    ['the empty result', () => screen.getByText('clear all the criteria.')],
  ])(
    'clears every filter from %s, "Priority NA" too, and keeps sort and the address of other things',
    async (_from, button) => {
      await open('priorities=99&tags=AI&officeHoursOnly=true&sort=Name,desc&utm_source=x', 0);
      expect(chips()).toEqual(['Priority NA', 'AI']);

      fireEvent.click(button());
      await flush();

      expect(url()).toEqual({ sort: 'Name,desc', utm_source: 'x' });
      expect(chips()).toEqual([]);
    },
  );

  it('keeps the Following tab on Clear', async () => {
    await open('followingOnly=true&tags=AI|Web3', 3);
    await press('Clear all');
    expect(url()).toEqual({ followingOnly: 'true' });
  });

  it('brings the list back to its start for a press while the bar is stuck, not for one at rest', async () => {
    await open('tags=AI|Web3|BCI', 3);
    const start = bar().previousElementSibling;
    const scrolled = () => (Element.prototype.scrollIntoView as jest.Mock).mock.contexts.filter((el) => el === start);

    await press('Remove filter AI');
    expect(scrolled()).toHaveLength(0);

    scrollPast(true);
    await press('Remove filter Web3');
    expect(scrolled()).toHaveLength(1);
  });

  it('says the count when the list changes, not when the bar comes in on scroll', async () => {
    await open('startups=true', 5);
    const region = screen.getByRole('status');
    expect(bar()).not.toContainElement(region);
    expect(region).toHaveTextContent('5 teams in Startups');
    const changes = jest.fn();
    const observer = new MutationObserver(changes);
    observer.observe(region, { childList: true, characterData: true, subtree: true });
    scrollPast(true);
    await flush();
    expect(observer.takeRecords()).toHaveLength(0);
    expect(changes).not.toHaveBeenCalled();
    observer.disconnect();
  });

  it('does not animate a page that opens scrolled down, only a scroll after that', async () => {
    await open('startups=true', 5);
    scrollPast(true);
    expect(bar()).toHaveAttribute('data-stuck', 'true');
    expect(bar()).not.toHaveClass('moving');
    scrollPast(false);
    expect(bar()).toHaveClass('moving');
  });

  it('is one line on a phone only while it is stuck: the count and the number of filters', async () => {
    const isPhone = (query: string) => query.includes('639');
    jest.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        ({
          matches: isPhone(query),
          addEventListener: jest.fn(),
          removeEventListener: jest.fn(),
          addListener: jest.fn(),
          removeListener: jest.fn(),
        }) as unknown as MediaQueryList,
    );
    jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(90);
    jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(80);
    await open('tags=AI|Web3', 3);
    expect(chips()).toEqual(['AI']);

    scrollPast(true);
    expect(chips()).toEqual([]);
    expect(screen.getByRole('button', { name: 'Show 2 filters' })).toHaveTextContent('+2 filters');

    scrollPast(false);
    expect(chips()).toEqual(['AI']);
  });

  it('counts each value on the phone button too', async () => {
    await open('tags=AI|Web3&priorities=1&sort=Name,desc', 3);
    expect(screen.getByRole('button', { name: /^Filters/ })).toHaveTextContent('3');
  });

  it('shows no chip for a team status the API would ignore', async () => {
    await open('status=INACTIVE&tags=AI', 3);
    expect(chips()).toEqual(['AI']);
  });

  it('reads the filters from the URL until the store has them, as on the server', () => {
    window.history.replaceState(null, '', '/teams?startups=true&focusAreas=Neurotech');
    render(
      <QueryClientProvider client={new QueryClient()}>
        <TeamsAppliedFilters totalTeams={7} shownSearchParams={{} as never} isListStale={false} onEmptied={jest.fn()} />
      </QueryClientProvider>,
    );
    expect(count()).toBe('7 teams in Startups');
    expect(chips()).toEqual(['Neurotech']);
  });

  it("LAB-3835: an admin's team status link has its chip and no cards before the stored viewer is there", async () => {
    mockCurrentUser = null;
    const admin = { rbac: { effectivePermissions: [{ code: 'directory.admin.full' }] } } as unknown as IUserInfo;
    await open('status=INACTIVE', 3, admin);

    expect(chips()).toEqual(['Inactive teams']);
    expect(screen.queryByRole('region', { name: 'Startups' })).not.toBeInTheDocument();
    mockCurrentUser = STORED_VIEWER;
  });

  it('hands the focus to the list when the last chip goes', async () => {
    await open('tags=AI', 3);
    await press('Remove filter AI');
    expect(screen.getByRole('group', { name: 'Teams list' })).toHaveFocus();
  });
});
