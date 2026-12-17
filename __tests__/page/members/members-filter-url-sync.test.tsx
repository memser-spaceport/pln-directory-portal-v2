import { act, render } from '@testing-library/react';

import { useFilterStore } from '@/services/members/store';
import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';
import { MembersFilterUrlSync } from '@/components/page/members/MembersFilterUrlSync';

const mockPush = jest.fn();
const mockReplace = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, refresh: jest.fn() }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

jest.mock('@/analytics/members.analytics', () => ({
  useMemberAnalytics: () => ({ onMembersFiltersChange: jest.fn() }),
}));

const setLocation = (search: string) => window.history.replaceState(null, '', `/members${search ? `?${search}` : ''}`);

describe('MembersFilterUrlSync and the New this month pill', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockPush.mockClear();
    mockReplace.mockClear();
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

  it('writes a chosen Team focus area to the URL (LAB-3630)', () => {
    setLocation('collection=researchers');
    render(<MembersFilterUrlSync debounceTime={0}>{null}</MembersFilterUrlSync>);

    act(() => useFilterStore.getState().setParam('researchFocusAreas', 'Digital Human Rights'));
    act(() => jest.advanceTimersByTime(10));

    expect(mockPush).toHaveBeenCalledWith('/members?collection=researchers&researchFocusAreas=Digital+Human+Rights', {
      scroll: false,
    });
  });

  it("replaces a link's filters that its collection's rail does not offer, without a history entry (LAB-3630)", () => {
    setLocation('collection=investors&topics=AI&hasOfficeHours=true&investorType=ANGEL&viewType=list');
    render(<MembersFilterUrlSync debounceTime={0}>{null}</MembersFilterUrlSync>);

    expect(Object.fromEntries(useFilterStore.getState().params)).toEqual({
      collection: 'investors',
      investorType: 'ANGEL',
      viewType: 'list',
    });
    expect(mockReplace).toHaveBeenCalledWith('/members?collection=investors&investorType=ANGEL&viewType=list', {
      scroll: false,
    });

    act(() => jest.advanceTimersByTime(10));
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('leaves a link whose filters its rail offers as it is', () => {
    setLocation('collection=founders&topics=AI');
    render(<MembersFilterUrlSync debounceTime={0}>{null}</MembersFilterUrlSync>);
    act(() => jest.advanceTimersByTime(10));

    expect(mockReplace).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });
});
