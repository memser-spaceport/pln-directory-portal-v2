/**
 * LAB-3653: Teams loads its list in the browser (React Query, 'history' URL strategy). A filter change used to swap the
 * whole panel for the skeleton, which also unmounted the phone filter sheet. Now the previous filters' teams stay,
 * dimmed, while the new list fetches; the results-only skeleton shows 400 ms after that fetch starts.
 */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { notifyManager, onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { EVENTS } from '@/utils/constants';
import { useTeamFilterStore } from '@/services/teams';

jest.mock('next/server', () => ({ NextResponse: {}, NextRequest: class {} }));

type Page = { isError: false; data: unknown[]; totalItems: number; followingTotal: number };
const pending: { query: string; resolve: (page: Page) => void }[] = [];
const mockGetTeamList = jest.fn(
  (query: string) => new Promise<Page>((resolve) => pending.push({ query: String(query), resolve })),
);
jest.mock('@/app/actions/teams.actions', () => ({ getTeamList: (query: string) => mockGetTeamList(query) }));
jest.mock('@/utils/third-party.helper', () => ({ getCookiesFromClient: () => ({ authToken: '' }) }));
jest.mock('@/app/teams/(teams-page)/hooks/useGetTeamsFilterValues', () => ({
  useTeamsFilters: () => ({ filterValues: undefined, isLoading: false, isError: false }),
}));
jest.mock('@/services/team-news/hooks/useTeamNewsCounts', () => ({
  useTeamNewsCounts: () => undefined,
  useTeamNewsCount: () => undefined,
}));
jest.mock('@/services/follow/hooks/useFollowingTeamsCount', () => ({ useFollowingTeamsCount: (n: number) => n }));
jest.mock('@/components/page/teams/TeamsToolbar', () => ({ TeamsToolbar: () => <div>toolbar</div> }));
jest.mock('@/components/page/team-details/TeamNews', () => ({ TeamNewsModal: () => null }));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { error: jest.fn() } }));
jest.mock('@/components/page/teams/TeamsSearch', () => ({ TeamsSearch: () => null }));
jest.mock('@/components/page/DirectoryCollections/hooks/useCanSeeDirectoryCollections', () => ({
  useCanSeeDirectoryCollections: () => false,
}));
jest.mock('@/analytics/teams.analytics', () => ({
  useTeamAnalytics: () => new Proxy({}, { get: () => jest.fn() }),
}));
// The sheet's filter panel: one button that changes a filter, as a tick in the real panel does.
jest.mock('@/components/page/teams/TeamsFilter', () => ({
  TeamsFilter: () => (
    <button type="button" onClick={() => useTeamFilterStore.getState().setParam('tags', 'AI')}>
      Tick AI
    </button>
  ),
}));
jest.mock('@/components/page/teams/TeamList/components/TeamGridView', () => ({
  TeamGridView: ({ team }: { team: { name: string } }) => <div>{team.name}</div>,
}));
jest.mock('@/components/page/teams/TeamList/components/TeamAddCard', () => ({
  TeamAddCard: () => <div>ADD-CARD</div>,
}));
jest.mock('@/components/page/teams/FollowingEmptyState', () => ({
  FollowingEmptyState: () => <div>FOLLOWING-EMPTY</div>,
}));
jest.mock('@/components/core/empty-result', () => ({ __esModule: true, default: () => <div>ALL-EMPTY</div> }));

import TeamsContent from '@/app/teams/(teams-page)/@content/TeamsContent';

const page = (...names: string[]): Page => ({
  isError: false,
  data: names.map((name) => ({ id: name, name })),
  totalItems: names.length,
  followingTotal: 0,
});

/** Answers the oldest request still waiting. */
const answer = async (...names: string[]) => {
  const next = pending.shift();
  if (!next) throw new Error('no request is waiting');
  await act(async () => next.resolve(page(...names)));
};
const wait = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));
const setFilter = (query: string) => act(() => useTeamFilterStore.getState().setAllParams(new URLSearchParams(query)));

const isDimmed = () => screen.getByText('Alpha').closest('[data-loading="dimmed"]') !== null;
const skeleton = () => screen.queryByTestId('teams-grid-skeleton');
const loaderEvents: boolean[] = [];
const onLoader = (event: Event) => loaderEvents.push((event as CustomEvent<boolean>).detail);

const APPROVED = { uid: 'viewer', rbac: { status: 'APPROVED' } } as never;

async function renderLoaded(userInfo?: never, first: string[] = ['Alpha', 'Beta']) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <TeamsContent userInfo={userInfo} isLoggedIn={!!userInfo} />
    </QueryClientProvider>,
  );
  await answer(...first);
  return client;
}

describe('Teams filter loading (LAB-3653)', () => {
  beforeAll(() => {
    document.addEventListener(EVENTS.TRIGGER_LOADER, onLoader);
    // React Query batches its updates on a 0 ms timer, which fake timers would hold back.
    notifyManager.setScheduler((callback) => callback());
  });
  afterAll(() => document.removeEventListener(EVENTS.TRIGGER_LOADER, onLoader));

  beforeEach(() => {
    jest.useFakeTimers();
    pending.length = 0;
    loaderEvents.length = 0;
    mockGetTeamList.mockClear();
    act(() => useTeamFilterStore.getState().setAllParams(new URLSearchParams()));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  // LAB-3658: before the first list, the page's own skeleton (the same as the route's loading screen).
  it('shows the teams page skeleton until the first list arrives', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { container } = render(
      <QueryClientProvider client={client}>
        <TeamsContent userInfo={undefined} isLoggedIn={false} />
      </QueryClientProvider>,
    );
    expect(container.querySelector('[data-skeleton="teams-page"] [data-skeleton="teams-results"]')).toBeInTheDocument();
    expect(container.querySelectorAll('[data-skeleton-tile="team"]')).toHaveLength(50);

    await answer('Alpha');
    expect(container.querySelector('[data-skeleton="teams-page"]')).toBeNull();
    expect(screen.getByText('Alpha')).toBeInTheDocument();
  });

  it('keeps the toolbar and the old teams on screen, dimmed, while the new list fetches; no panel skeleton', async () => {
    await renderLoaded();

    setFilter('tags=AI');
    expect(mockGetTeamList).toHaveBeenCalledTimes(2);
    expect(screen.getByText('toolbar')).toBeInTheDocument();
    expect(screen.getByText('Alpha')).toBeInTheDocument();
    expect(isDimmed()).toBe(true);
    expect(loaderEvents.at(-1)).toBe(true);

    await answer('Gamma');
    expect(screen.queryByText('Alpha')).not.toBeInTheDocument();
    expect(screen.getByText('Gamma').closest('[data-loading="dimmed"]')).toBeNull();
    expect(loaderEvents.at(-1)).toBe(false);
    expect(skeleton()).not.toBeInTheDocument();
  });

  it('shows the grid skeleton 400 ms after the fetch starts, and the new teams when they land', async () => {
    await renderLoaded();

    setFilter('tags=AI');
    await wait(399);
    expect(skeleton()).not.toBeInTheDocument();
    await wait(1);
    expect(skeleton()).toBeInTheDocument();

    await answer('Gamma');
    expect(screen.getByText('Gamma')).toBeVisible();
    expect(isDimmedText('Gamma')).toBe(false);
  });

  it('shows no skeleton when the list lands within 400 ms', async () => {
    await renderLoaded();

    setFilter('tags=AI');
    await wait(399);
    await answer('Gamma');
    await wait(1000);
    expect(skeleton()).not.toBeInTheDocument();
    expect(screen.getByText('Gamma')).toBeVisible();
  });

  it('times a second change from its own fetch', async () => {
    await renderLoaded();

    setFilter('tags=AI');
    await wait(300);
    setFilter('tags=Web3');
    await wait(399);
    expect(skeleton()).not.toBeInTheDocument();
    await wait(1);
    expect(skeleton()).toBeInTheDocument();
  });

  it('does not dim for a refetch of the filters on screen (e.g. after a follow)', async () => {
    const client = await renderLoaded();

    await act(async () => void client.invalidateQueries());
    expect(pending).toHaveLength(1);
    expect(isDimmed()).toBe(false);
    await wait(1000);
    expect(skeleton()).not.toBeInTheDocument();
  });

  it('keeps the phone filter sheet open while a filter inside it changes the list', async () => {
    await renderLoaded();

    fireEvent.click(screen.getByRole('button', { name: /Filters/ }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Tick AI' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await wait(400);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await answer('Gamma');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Gamma')).toBeInTheDocument();
  });
});

// The dimmed list is the previous tab's: what belongs to a list (the Add card, the empty state) follows the list on
// screen, not the tab just picked (LAB-3653 review).
describe('Teams All and Following while the other list loads', () => {
  beforeAll(() => notifyManager.setScheduler((callback) => callback()));

  beforeEach(() => {
    jest.useFakeTimers();
    pending.length = 0;
    act(() => useTeamFilterStore.getState().setAllParams(new URLSearchParams()));
  });

  afterEach(() => {
    act(() => onlineManager.setOnline(true));
    jest.useRealTimers();
  });

  it('keeps the Add card on the dimmed All list, and drops it when the Following list lands', async () => {
    await renderLoaded(APPROVED);
    expect(screen.getByText('ADD-CARD')).toBeInTheDocument();

    setFilter('followingOnly=true');
    expect(isDimmed()).toBe(true);
    expect(screen.getByText('ADD-CARD')).toBeInTheDocument();

    await answer('Gamma');
    expect(screen.getByText('Gamma')).toBeInTheDocument();
    expect(screen.queryByText('ADD-CARD')).not.toBeInTheDocument();
  });

  it('adds no Add card to the dimmed Following list, and shows it when the All list lands', async () => {
    act(() => useTeamFilterStore.getState().setAllParams(new URLSearchParams('followingOnly=true')));
    await renderLoaded(APPROVED);
    expect(screen.queryByText('ADD-CARD')).not.toBeInTheDocument();

    setFilter('');
    expect(isDimmed()).toBe(true);
    expect(screen.queryByText('ADD-CARD')).not.toBeInTheDocument();

    await answer('Gamma');
    expect(screen.getByText('ADD-CARD')).toBeInTheDocument();
  });

  it("keeps the empty state of the list on screen until the other tab's list lands", async () => {
    await renderLoaded(APPROVED, []);
    expect(screen.getByText('ALL-EMPTY')).toBeInTheDocument();

    setFilter('followingOnly=true');
    expect(screen.getByText('ALL-EMPTY')).toBeInTheDocument();
    expect(screen.queryByText('FOLLOWING-EMPTY')).not.toBeInTheDocument();

    await answer();
    expect(screen.getByText('FOLLOWING-EMPTY')).toBeInTheDocument();
    expect(screen.queryByText('ALL-EMPTY')).not.toBeInTheDocument();
  });

  it('shows the skeleton, not the old list dimmed for good, when the request waits for the network', async () => {
    await renderLoaded();

    act(() => onlineManager.setOnline(false));
    setFilter('tags=AI');
    expect(pending).toHaveLength(0);
    await wait(400);
    expect(skeleton()).toBeInTheDocument();

    await act(async () => onlineManager.setOnline(true));
    await wait(0);
    expect(pending).toHaveLength(1);
    await answer('Gamma');
    expect(screen.getByText('Gamma')).toBeVisible();
    expect(skeleton()).not.toBeInTheDocument();
  });
});

function isDimmedText(text: string) {
  return screen.getByText(text).closest('[data-loading="dimmed"]') !== null;
}
