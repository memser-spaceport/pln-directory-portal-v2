import { renderHook } from '@testing-library/react';

import { useEventsAnalytics } from '@/analytics/events.analytics';
import { useCurrentUserStore } from '@/services/auth/store';

/* LAB-3646: the Event contributors page's tab, filters and cards, and the tiles on All Events. */

const capture = jest.fn();
jest.mock('posthog-js/react', () => ({ usePostHog: () => ({ capture }) }));

beforeEach(() => {
  capture.mockReset();
  useCurrentUserStore.setState({ currentUser: { uid: 'm1', email: 'ann@example.com', name: 'Ann' } } as never);
});

it('sends the four contributors events with their enums and counts', () => {
  const { result } = renderHook(() => useEventsAnalytics());
  result.current.onEventsContributorsTabChanged({ tab: 'teams' });
  result.current.onEventsContributorsFilterApplied({ key: 'region', count: 2, tab: 'people' });
  result.current.onEventsContributorsCardClicked({ tab: 'people' });
  result.current.onEventsContributorsTileClicked({ tile: 'teams' });
  expect(capture.mock.calls.map(([name, props]) => [name, props])).toEqual([
    ['events-contributors-tab-changed', expect.objectContaining({ tab: 'teams', loggedInUserUid: 'm1' })],
    [
      'events-contributors-filter-applied',
      expect.objectContaining({ key: 'region', count: 2, tab: 'people', loggedInUserUid: 'm1' }),
    ],
    ['events-contributors-card-clicked', expect.objectContaining({ tab: 'people' })],
    ['events-contributors-tile-clicked', expect.objectContaining({ tile: 'teams' })],
  ]);
});
