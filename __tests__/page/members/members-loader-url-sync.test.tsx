import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';

import { useFilterStore } from '@/services/members/store';
import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';
import { useMembersListRequest } from '@/services/members/useMembersListRequest';
import { MembersFilterUrlSync } from '@/components/page/members/MembersFilterUrlSync';
import { MembersContentLoader, MembersListResults } from '@/components/page/members/MembersContentLoader';
import { toTrackedParamsKey } from '@/components/page/members/MembersContentLoader/utils/toTrackedParamsKey';

/*
 * LAB-3650 review: the real URL sync writes the URL 700 ms after a filter change, and the server renders the list only
 * after that. The skeleton wait must start at the write, or it fires before any list could have arrived.
 */

const push = jest.fn();
const refresh = jest.fn();
const replace = jest.fn();
let mockSearch = '';
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace, refresh, prefetch: jest.fn() }),
  usePathname: () => '/members',
  useSearchParams: () => new URLSearchParams(mockSearch),
}));
jest.mock('@/analytics/members.analytics', () => ({
  useMemberAnalytics: () => ({ onMembersFiltersChange: jest.fn() }),
}));
jest.mock('@/components/core/dashboard-pages-layout/ContentPanelSkeletonLoader', () => ({
  ContentPanelSkeletonLoader: () => <div data-testid="panel-skeleton" />,
}));

const ui = (listQuery: string) => (
  <MembersFilterUrlSync>
    <MembersContentLoader listSearchParams={Object.fromEntries(new URLSearchParams(listQuery))}>
      <MembersListResults>
        <p>members list</p>
      </MembersListResults>
    </MembersContentLoader>
  </MembersFilterUrlSync>
);

const skeleton = () => screen.queryByTestId('panel-skeleton');
const isDimmed = () => screen.getByText('members list').parentElement?.getAttribute('data-loading') === 'dimmed';
const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));
/** Next commits a navigation (a push landing, or Back): the URL, `useSearchParams` and the list change together. */
const commit = (view: ReturnType<typeof render>, query: string) => {
  mockSearch = query;
  window.history.replaceState(null, '', query ? `/members?${query}` : '/members');
  view.rerender(ui(query));
};

/** Back/Forward: the browser moves the URL and fires popstate, then Next renders that URL (its pending pushes dropped). */
const back = (view: ReturnType<typeof render>, query: string) => {
  window.history.replaceState(null, '', query ? `/members?${query}` : '/members');
  act(() => {
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  mockSearch = query;
  view.rerender(ui(query));
};

describe('Members loader with the real URL sync (LAB-3650)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    push.mockClear();
    replace.mockClear();
    mockSearch = '';
    act(() => {
      useFilterStore.getState().setAllParams(new URLSearchParams());
      useMembersFilterHydration.getState().setHydrated(false);
      useMembersListRequest.setState({ requestedKey: null });
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    window.history.replaceState(null, '', '/');
  });

  it('does not count an old write of the same filters (a remount, a demo-day page) as the request', () => {
    // An earlier visit wrote topics=AI; this /members visit starts unfiltered.
    act(() => useMembersListRequest.getState().setRequestedKey(toTrackedParamsKey(new URLSearchParams('topics=AI'))));
    render(ui(''));

    act(() => useFilterStore.getState().setParam('topics', 'AI'));
    wait(699);
    expect(push).not.toHaveBeenCalled();
    expect(skeleton()).not.toBeInTheDocument();
    expect(isDimmed()).toBe(true);

    wait(1);
    expect(push).toHaveBeenCalledWith('/?topics=AI', { scroll: false });
    wait(399);
    expect(skeleton()).not.toBeInTheDocument();
    wait(1);
    expect(skeleton()).toBeInTheDocument();
  });

  // Past the debounce the unpick is a change of its own: it is written, so a push still loading cannot bring the filter
  // back (LAB-3651), and the re-pick is written again, its skeleton timed from that write.
  it.each([
    ['inside the URL debounce', 50, 1250, ['/?topics=AI']],
    ['past the URL debounce', 800, 2700, ['/?topics=AI', '/', '/?topics=AI']],
  ])(
    'keeps a request in flight when its filter is unpicked and picked again %s',
    (_, unpickedFor, skeletonAt, pushed) => {
      const view = render(ui(''));
      act(() => useFilterStore.getState().setParam('topics', 'AI'));
      wait(800);
      expect(push).toHaveBeenCalledTimes(1);

      act(() => useFilterStore.getState().setParam('topics', ''));
      wait(unpickedFor);
      act(() => useFilterStore.getState().setParam('topics', 'AI'));

      // In 50 ms steps, as a real clock runs: the re-pick's push lands inside this wait, and its effects must run then.
      for (let left = skeletonAt - 800 - unpickedFor - 1; left > 0; left -= 50) wait(Math.min(50, left));
      expect(skeleton()).not.toBeInTheDocument();
      wait(1);
      expect(skeleton()).toBeInTheDocument();
      expect(push.mock.calls.map(([url]) => url)).toEqual(pushed);

      commit(view, 'topics=AI');
      expect(skeleton()).not.toBeInTheDocument();
      expect(isDimmed()).toBe(false);
    },
  );

  it.each(['before', 'after'])(
    'times the skeleton from the write that normalizes the URL at hydration (sync %s the loader)',
    (order) => {
      const query = 'collection=founders&roles=Engineer';
      mockSearch = query;
      window.history.replaceState(null, '', `/?${query}`);
      const sync = <MembersFilterUrlSync key="sync">{null}</MembersFilterUrlSync>;
      const loader = (
        <MembersContentLoader key="loader" listSearchParams={Object.fromEntries(new URLSearchParams(query))}>
          <MembersListResults>
            <p>members list</p>
          </MembersListResults>
        </MembersContentLoader>
      );
      render(<>{order === 'before' ? [sync, loader] : [loader, sync]}</>);
      expect(replace).toHaveBeenCalledWith('/?collection=founders', { scroll: false });
      expect(isDimmed()).toBe(true);

      wait(399);
      expect(skeleton()).not.toBeInTheDocument();
      wait(1);
      expect(skeleton()).toBeInTheDocument();
    },
  );

  it('forgets a push that Back dropped, so picking those filters again times the skeleton from the new push', () => {
    const view = render(ui(''));
    act(() => useFilterStore.getState().setParam('roles', 'Engineer'));
    wait(700);
    commit(view, 'roles=Engineer');
    wait(100);
    act(() => useFilterStore.getState().setParam('topics', 'AI'));
    wait(800);
    expect(push).toHaveBeenCalledTimes(2);
    commit(view, ''); // Back, before the list for both filters landed
    wait(200);

    act(() => {
      useFilterStore.getState().setParam('roles', 'Engineer');
      useFilterStore.getState().setParam('topics', 'AI');
    });
    wait(700);
    expect(push).toHaveBeenCalledTimes(3);
    wait(399);
    expect(skeleton()).not.toBeInTheDocument();
    wait(1);
    expect(skeleton()).toBeInTheDocument();
  });

  it('after Back, picking the same filter again pushes it and times the skeleton from that push', () => {
    const view = render(ui(''));
    act(() => useFilterStore.getState().setParam('topics', 'AI'));
    wait(700);
    expect(push).toHaveBeenCalledTimes(1);
    commit(view, 'topics=AI');
    wait(100);

    commit(view, ''); // Back, from the router cache
    expect(useFilterStore.getState().params.toString()).toBe('');
    expect(isDimmed()).toBe(false);

    act(() => useFilterStore.getState().setParam('topics', 'AI'));
    wait(699);
    expect(skeleton()).not.toBeInTheDocument();
    expect(push).toHaveBeenCalledTimes(1);
    wait(1);
    expect(push).toHaveBeenCalledTimes(2);
    wait(399);
    expect(skeleton()).not.toBeInTheDocument();
    wait(1);
    expect(skeleton()).toBeInTheDocument();

    commit(view, 'topics=AI');
    expect(skeleton()).not.toBeInTheDocument();
    expect(isDimmed()).toBe(false);
  });

  // LAB-3651 review: Back to a URL whose string equals a push still pending is Back, not that push landing.
  describe('Back to a URL equal to a pending write (LAB-3651)', () => {
    /** On `topics=AI`, the viewer unticks AI and that list lands: the history is [topics=AI, bare]. */
    const leaveAi = () => {
      mockSearch = 'topics=AI';
      window.history.replaceState(null, '', '/members?topics=AI');
      const view = render(ui('topics=AI'));
      act(() => useFilterStore.getState().setParam('topics', ''));
      wait(700);
      commit(view, '');
      return view;
    };

    it('reads it, and the page settles on it, when Back comes after both pushes', () => {
      const view = leaveAi();
      act(() => useFilterStore.getState().setParam('topics', 'AI'));
      wait(700);
      act(() => useFilterStore.getState().setParam('sort', 'name,asc'));
      wait(700);
      expect(push).toHaveBeenCalledTimes(3);

      back(view, 'topics=AI'); // before either push lands

      expect(useFilterStore.getState().params.toString()).toBe('topics=AI');
      for (let t = 0; t < 2000; t += 50) wait(50);
      expect(isDimmed()).toBe(false);
      expect(skeleton()).not.toBeInTheDocument();
      expect(push).toHaveBeenCalledTimes(3);
    });

    it('reads it, and does not push the change still in its debounce, when Back comes 100 ms after the push', () => {
      const view = leaveAi();
      act(() => useFilterStore.getState().setParam('topics', 'AI'));
      wait(700);
      expect(push).toHaveBeenCalledTimes(2);
      wait(50);
      act(() => useFilterStore.getState().setParam('sort', 'name,asc'));
      wait(50);

      back(view, 'topics=AI');

      expect(useFilterStore.getState().params.toString()).toBe('topics=AI');
      for (let t = 0; t < 2000; t += 50) wait(50);
      expect(push).toHaveBeenCalledTimes(2);
      expect(useFilterStore.getState().params.toString()).toBe('topics=AI');
      expect(isDimmed()).toBe(false);
    });

    it('still treats its own push landing after a same-page #hash link as its own', () => {
      const view = render(ui(''));
      act(() => useFilterStore.getState().setParam('topics', 'AI'));
      wait(700);
      wait(100);
      act(() => useFilterStore.getState().setParam('roles', 'Engineer'));
      wait(100);
      // A `#section` link fires popstate on the same URL; the topics push then lands inside the roles debounce.
      act(() => {
        window.dispatchEvent(new PopStateEvent('popstate'));
      });
      commit(view, 'topics=AI');

      expect(useFilterStore.getState().params.get('roles')).toBe('Engineer');
      wait(600);
      expect(push).toHaveBeenLastCalledWith('/members?topics=AI&roles=Engineer', { scroll: false });
    });
  });

  it('dims at the change, writes the URL at 700 ms, and shows the skeleton only 400 ms after that', () => {
    render(ui(''));
    expect(isDimmed()).toBe(false);

    act(() => useFilterStore.getState().setParam('topics', 'AI'));
    expect(isDimmed()).toBe(true);

    wait(699);
    expect(push).not.toHaveBeenCalled();
    wait(1);
    expect(push).toHaveBeenCalledWith('/?topics=AI', { scroll: false });

    wait(399);
    expect(skeleton()).not.toBeInTheDocument();
    expect(isDimmed()).toBe(true);
    wait(2);
    expect(skeleton()).toBeInTheDocument();
  });

  it('never shows the skeleton when the list arrives 200 ms after the URL write', () => {
    const view = render(ui(''));

    act(() => useFilterStore.getState().setParam('topics', 'AI'));
    wait(899);
    expect(push).toHaveBeenCalledTimes(1);
    expect(skeleton()).not.toBeInTheDocument();
    wait(1);
    view.rerender(ui('topics=AI'));
    wait(2000);

    expect(skeleton()).not.toBeInTheDocument();
    expect(isDimmed()).toBe(false);
  });

  it('Clear writes the URL at once, so its skeleton wait starts at once', () => {
    window.history.replaceState(null, '', '/?topics=AI');
    render(ui('topics=AI'));
    expect(isDimmed()).toBe(false);

    act(() => useFilterStore.getState().clearParams());
    wait(0);
    expect(push).toHaveBeenCalledWith('/', { scroll: false });

    wait(399);
    expect(skeleton()).not.toBeInTheDocument();
    wait(2);
    expect(skeleton()).toBeInTheDocument();
  });
});
