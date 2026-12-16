import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';

import { useFilterStore } from '@/services/members/store';
import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';
import { useMembersListRequest } from '@/services/members/useMembersListRequest';
import { MembersFilterUrlSync } from '@/components/page/members/MembersFilterUrlSync';
import { MembersContentLoader, MembersListResults } from '@/components/page/members/MembersContentLoader';

/*
 * LAB-3650 review: the real URL sync writes the URL 700 ms after a filter change, and the server renders the list only
 * after that. The skeleton wait must start at the write, or it fires before any list could have arrived.
 */

const push = jest.fn();
const refresh = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: jest.fn(), refresh, prefetch: jest.fn() }),
  usePathname: () => '/members',
  useSearchParams: () => new URLSearchParams(),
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

describe('Members loader with the real URL sync (LAB-3650)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    push.mockClear();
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
