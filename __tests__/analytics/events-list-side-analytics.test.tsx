import { renderHook } from '@testing-library/react';

import { useEventsAnalytics } from '@/analytics/events.analytics';
import { useCurrentUserStore } from '@/services/auth/store';

/* LAB-3576: the recent past unfolded above Today, presses in the List's side cards, and the share banner. */

const capture = jest.fn();
jest.mock('posthog-js/react', () => ({ usePostHog: () => ({ capture }) }));

beforeEach(() => {
  capture.mockReset();
  useCurrentUserStore.setState({ currentUser: { uid: 'm1', email: 'ann@example.com', name: 'Ann' } } as never);
});

it('sends events-past-unfolded with how many past events unfolded', () => {
  const { result } = renderHook(() => useEventsAnalytics());
  result.current.onEventsPastUnfolded({ count: 10 });
  expect(capture).toHaveBeenCalledWith(
    'events-past-unfolded',
    expect.objectContaining({ count: 10, loggedInUserUid: 'm1' }),
  );
});

it('sends events-side-card-clicked with the card and what was pressed', () => {
  const { result } = renderHook(() => useEventsAnalytics());
  result.current.onEventsSideCardClicked({ card: 'going', action: 'profile' });
  result.current.onEventsSideCardClicked({ card: 'hosts', action: 'host' });
  expect(capture.mock.calls.map(([name, props]) => [name, props.card, props.action])).toEqual([
    ['events-side-card-clicked', 'going', 'profile'],
    ['events-side-card-clicked', 'hosts', 'host'],
  ]);
});

it('sends events-share-banner-link-copied with the view and how many filters the link carries', () => {
  const { result } = renderHook(() => useEventsAnalytics());
  result.current.onEventsShareBannerLinkCopied({ view: 'map', filters_count: 2 });
  expect(capture).toHaveBeenCalledWith(
    'events-share-banner-link-copied',
    expect.objectContaining({ view: 'map', filters_count: 2 }),
  );
});

it('sends events-share-banner-dismissed with the view and how many filters were applied (LAB-3592)', () => {
  const { result } = renderHook(() => useEventsAnalytics());
  result.current.onEventsShareBannerDismissed({ view: 'calendar', filters_count: 3 });
  expect(capture).toHaveBeenCalledWith(
    'events-share-banner-dismissed',
    expect.objectContaining({ view: 'calendar', filters_count: 3 }),
  );
});
