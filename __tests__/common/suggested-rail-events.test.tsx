/** LAB-3798: the view and click events of the suggestion rail. All PostHog calls go to a mock. */
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));
jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ prefetch, ...props }: { prefetch?: boolean }) => <a data-prefetch={String(prefetch)} {...props} />,
}));
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/services/follow/follow.service', () => ({
  followTeam: jest.fn(async () => ({ following: true, followerCount: 1 })),
  unfollowTeam: jest.fn(),
  getFollowedTeams: jest.fn(async () => ({ page: 1, limit: 200, total: 0, items: [] })),
}));
const mockCapture = jest.fn();
jest.mock('posthog-js/react', () => ({ usePostHog: () => ({ capture: mockCapture }) }));

import { SuggestedRail } from '@/components/common/profile/SuggestedRail';
import { useCurrentUserStore } from '@/services/auth/store';

const VIEWED = 'profile-suggestions-viewed';
const CLICKED = 'profile-suggestion-clicked';

/** An IntersectionObserver that the test drives. A rail that CSS hides never gets an entry. */
type Watch = { callback: IntersectionObserverCallback; target: Element | null; options?: IntersectionObserverInit };
let watches: Watch[] = [];
class MockObserver {
  private watch: Watch;
  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.watch = { callback, target: null, options };
    watches.push(this.watch);
  }
  observe = (target: Element) => void (this.watch.target = target);
  disconnect = () => void (this.watch.target = null);
}
/** Give the rail an entry at `ratio`, then let `ms` pass. By default, the full 1 s dwell passes. */
const intersect = (rail: Element, ratios: number | number[], ms = 1000) =>
  act(() => {
    for (const watch of watches.filter((item) => item.target === rail)) {
      const entries = [ratios]
        .flat()
        .map((ratio) => ({ target: rail, isIntersecting: ratio > 0, intersectionRatio: ratio }));
      watch.callback(entries as IntersectionObserverEntry[], {} as IntersectionObserver);
    }
    jest.advanceTimersByTime(ms);
  });
const wait = (ms: number) => act(() => void jest.advanceTimersByTime(ms));

const ITEMS = ['a', 'b', 'c'].map((uid) => ({ uid, name: `Name ${uid}`, image: '', subtitle: `Subtitle ${uid}` }));
let page = 0;
const renderRails = (kind: 'member' | 'team', copies = 1, items = ITEMS) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {Array.from({ length: copies }, (_, index) => (
        <div key={index} data-testid={`copy-${index}`}>
          <SuggestedRail kind={kind} items={items} />
        </div>
      ))}
    </QueryClientProvider>,
  );
const railIn = (copy: number) => screen.getByTestId(`copy-${copy}`).querySelector('section')!;
const clickName = (name: string) => fireEvent.click(within(railIn(0)).getByRole('link', { name }));
const names = () => mockCapture.mock.calls.map(([name]) => name);
const setUser = (uid: string | null, isHydrated = true) =>
  useCurrentUserStore.setState({ currentUser: uid ? ({ uid, name: 'Viewer Example' } as never) : null, isHydrated });

afterEach(() => jest.useRealTimers());
beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  watches = [];
  global.IntersectionObserver = MockObserver as never;
  // Each test is a new profile page: the view is once for each page load and profile page.
  window.history.replaceState(null, '', `/members/profile-${++page}`);
  document.cookie = 'userInfo=; max-age=0; path=/';
  setUser('viewer-1');
});

describe('profile-suggestions-viewed', () => {
  it.each(['member', 'team'] as const)('%s: sends one view after half of the rail stays on screen for 1 s', (kind) => {
    renderRails(kind);
    expect(watches[0].options).toEqual({ threshold: 0.5 });
    intersect(railIn(0), 0.2);
    intersect(railIn(0), 0.5, 600);
    // A higher ratio in the same period does not start the dwell again.
    intersect(railIn(0), 1, 399);
    expect(mockCapture).not.toHaveBeenCalled();
    wait(1);
    expect(mockCapture.mock.calls).toEqual([[VIEWED, { kind, item_count: 3, is_authenticated: true }]]);
  });

  it('sends nothing when the page load moves the rail out of view first, and starts the dwell again', () => {
    renderRails('member');
    // Dana's preview case: 97% in view at load, then the profile content moves the rail down after 0.7 s.
    intersect(railIn(0), 0.97, 700);
    intersect(railIn(0), 0, 5000);
    intersect(railIn(0), 0.6, 900);
    intersect(railIn(0), [0.4, 0.6], 999);
    expect(mockCapture).not.toHaveBeenCalled();
    wait(1);
    expect(names()).toEqual([VIEWED]);
  });

  it('stops the dwell on unmount, and a click still goes out at once', () => {
    const view = renderRails('team');
    intersect(railIn(0), 1, 500);
    clickName('Name a');
    expect(names()).toEqual([CLICKED]);
    view.unmount();
    wait(5000);
    expect(names()).toEqual([CLICKED]);
    expect(watches[0].target).toBeNull();
  });

  it('sends one view for two responsive copies, at either width and after a resize', () => {
    renderRails('member', 2);
    intersect(railIn(1), 1);
    intersect(railIn(0), 1);
    expect(names()).toEqual([VIEWED]);
  });

  it('sends nothing for an empty rail', () => {
    expect(renderRails('member', 1, []).container.querySelector('section')).toBeNull();
    expect(watches).toEqual([]);
  });

  it('sends no second view for a remount on the same page, and one for the next profile', () => {
    for (let load = 0; load < 2; load += 1) {
      const view = renderRails('team');
      intersect(railIn(0), 1);
      view.unmount();
    }
    expect(names()).toEqual([VIEWED]);
    window.history.replaceState(null, '', `/members/profile-${page}-next`);
    renderRails('team');
    intersect(railIn(0), 1);
    expect(names()).toEqual([VIEWED, VIEWED]);
  });
});

describe('profile-suggestion-clicked', () => {
  it.each(['member', 'team'] as const)('%s: sends one event with the 0-based position of the name', (kind) => {
    renderRails(kind);
    clickName('Name c');
    clickName('Name a');
    expect(mockCapture.mock.calls).toEqual([
      [CLICKED, { kind, position: 2, item_count: 3, is_authenticated: true }],
      [CLICKED, { kind, position: 0, item_count: 3, is_authenticated: true }],
    ]);
  });

  it('sends one event for a middle click, and nothing for a right click', () => {
    renderRails('member');
    const link = within(railIn(0)).getByRole('link', { name: 'Name b' });
    fireEvent(link, new MouseEvent('auxclick', { bubbles: true, button: 2 }));
    expect(mockCapture).not.toHaveBeenCalled();
    fireEvent(link, new MouseEvent('auxclick', { bubbles: true, button: 1 }));
    expect(mockCapture.mock.calls[0][1]).toMatchObject({ position: 1 });
  });

  it('counts only the marked name links: Follow, the subtitle and other links send nothing', () => {
    renderRails('team');
    const other = Object.assign(document.createElement('a'), { href: '/elsewhere', textContent: 'Other' });
    railIn(0).prepend(other);
    fireEvent.click(other);
    fireEvent.click(within(railIn(0)).getByRole('button', { name: 'Follow Name a' }));
    fireEvent.click(screen.getByText('Subtitle b'));
    expect(mockCapture).not.toHaveBeenCalled();
    clickName('Name b');
    expect(mockCapture.mock.calls[0][1]).toMatchObject({ position: 1 });
  });

  it('keeps the server links and marks each name with a data attribute only', () => {
    renderRails('team');
    const links = within(railIn(0)).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/teams/a', '/teams/b', '/teams/c']);
    for (const link of links) expect({ ...link.dataset }).toEqual({ prefetch: 'false', suggestionLink: '' });
  });
});

describe('the payload', () => {
  it.each([
    ['viewer-1', true],
    [null, false],
  ])('user %s: holds is_authenticated %s and no member field, name, email or uid', (uid, signedIn) => {
    setUser(uid);
    renderRails('team');
    intersect(railIn(0), 1);
    clickName('Name a');
    expect(mockCapture.mock.calls).toEqual([
      [VIEWED, { kind: 'team', item_count: 3, is_authenticated: signedIn }],
      [CLICKED, { kind: 'team', position: 0, item_count: 3, is_authenticated: signedIn }],
    ]);
  });

  it('reads the server userInfo cookie before the store fills', () => {
    setUser(null, false);
    renderRails('member');
    clickName('Name a');
    document.cookie = `userInfo=${encodeURIComponent(JSON.stringify({ uid: 'viewer-1' }))}; path=/`;
    clickName('Name b');
    intersect(railIn(0), 1);
    expect(mockCapture.mock.calls.map(([, payload]) => payload.is_authenticated)).toEqual([false, true, true]);
  });
});
