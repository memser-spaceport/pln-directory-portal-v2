import { act, render } from '@testing-library/react';

import { useFilterStore } from '@/services/members/store';
import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';
import { MembersFilterUrlSync } from '@/components/page/members/MembersFilterUrlSync';

const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: jest.fn() }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

jest.mock('@/analytics/members.analytics', () => ({
  useMemberAnalytics: () => ({ onMembersFiltersChange: jest.fn() }),
}));

const setLocation = (search: string) => window.history.replaceState(null, '', `/members${search ? `?${search}` : ''}`);

describe('MembersFilterUrlSync and the Joined this month pill', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockPush.mockClear();
    act(() => useFilterStore.getState().setAllParams(new URLSearchParams()));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('writes isRecent to the URL', () => {
    setLocation('viewType=list');
    render(<MembersFilterUrlSync debounceTime={0}>{null}</MembersFilterUrlSync>);

    act(() => useFilterStore.getState().setParam('isRecent', 'true'));
    act(() => jest.advanceTimersByTime(10));

    expect(mockPush).toHaveBeenCalledWith('/members?viewType=list&isRecent=true', { scroll: false });
  });

  it('removes isRecent from the URL on Clear All', () => {
    setLocation('isRecent=true&search=mira');
    render(<MembersFilterUrlSync debounceTime={0}>{null}</MembersFilterUrlSync>);
    expect(useFilterStore.getState().params.get('isRecent')).toBe('true');

    act(() => useFilterStore.getState().clearParams());
    act(() => jest.advanceTimersByTime(10));

    expect(mockPush).toHaveBeenCalledWith('/members', { scroll: false });
  });

  it('marks the filter store as read from the URL while it is mounted', () => {
    setLocation('isInvestor=true');
    act(() => useMembersFilterHydration.getState().setHydrated(false));

    const { unmount } = render(<MembersFilterUrlSync>{null}</MembersFilterUrlSync>);

    expect(useMembersFilterHydration.getState().isHydrated).toBe(true);
    expect(useFilterStore.getState().params.get('isInvestor')).toBe('true');

    unmount();

    expect(useMembersFilterHydration.getState().isHydrated).toBe(false);
  });
});
