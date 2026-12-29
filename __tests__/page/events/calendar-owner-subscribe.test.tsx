import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { YourCalendarsCard } from '@/components/page/events/all-events/YourCalendarsCard/YourCalendarsCard';
import { CalendarNotificationsProvider } from '@/components/page/events/calendars/CalendarNotificationsContext';
import { CalendarsPage } from '@/components/page/events/calendars/CalendarsPage/CalendarsPage';
import { CalendarFollowButton } from '@/components/page/events/calendars/FollowButton/CalendarFollowButton';
import { useCurrentUserStore } from '@/services/auth/store';
import * as service from '@/services/events/calendars.service';
import type { CalendarFollowResult, EventCalendar, MyEventCalendars } from '@/services/events/calendars.types';
import { myCalendarsKey } from '@/services/events/hooks/useEventCalendars';

/*
 * LAB-3751: an owner gets notices about their own calendar and can turn them off. Their Subscribe reads the calendar's
 * own `isFollowed`, since `followed.calendars` never lists it, and a press must not put it there: it would show twice in
 * Your calendars. A real QueryClient, so the state between the press and the answer is the app's.
 */

jest.unmock('@tanstack/react-query');
jest.mock('@/services/events/calendars.service', () => ({
  ...jest.requireActual('@/services/events/calendars.service'),
  getMyEventCalendars: jest.fn(),
  getEventFacets: jest.fn(() => new Promise(() => {})),
  followCalendarTarget: jest.fn(),
  unfollowCalendarTarget: jest.fn(),
}));
const api = service as jest.Mocked<typeof service>;
const mockAnalytics = { onCalendarFollowed: jest.fn(), onCalendarUnfollowed: jest.fn() };
jest.mock('@/analytics/event-calendars.analytics', () => ({
  ...jest.requireActual('@/analytics/event-calendars.analytics'),
  useEventCalendarsAnalytics: () => ({ ...mockAnalytics, onCalendarsPageViewed: jest.fn() }),
}));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
const mockLaunch = jest.fn();
jest.mock('@/components/page/events/calendars/subscribeMotion/subscribeMotion', () => ({
  ...jest.requireActual('@/components/page/events/calendars/subscribeMotion/subscribeMotion'),
  launchSubscribeMotion: (...args: unknown[]) => mockLaunch(...args),
}));
const { toast } = jest.requireMock('@/components/core/ToastContainer');

const UID = 'AbCdEfGhIjKlMnOpQrStUv';
const TARGET = { type: 'EVENT_CALENDAR' as const, value: UID };
const own = (isFollowed: boolean, over: Partial<EventCalendar> = {}): EventCalendar => ({
  uid: UID,
  name: 'Lisbon AI',
  description: null,
  filters: { focus: ['FA3'], city: ['Lisbon'], host: [], topic: [] },
  visibility: 'PRIVATE',
  owner: { uid: 'm1', name: 'Me', image: null },
  isOwner: true,
  isFollowed,
  createdAt: '2030-11-01T00:00:00.000Z',
  updatedAt: '2030-11-01T00:00:00.000Z',
  ...over,
});
const mineWith = (isFollowed: boolean): MyEventCalendars => ({
  created: [own(isFollowed)],
  followed: { focusAreas: [], cities: [], calendars: [] },
});

let client: QueryClient;
let answer: { resolve: (v: CalendarFollowResult) => void; reject: (e: unknown) => void };
const pending = () => new Promise<CalendarFollowResult>((resolve, reject) => (answer = { resolve, reject }));
const mine = () => client.getQueryData<MyEventCalendars>(myCalendarsKey('m1'));

beforeEach(() => {
  jest.clearAllMocks();
  client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  useCurrentUserStore.setState({ currentUser: { uid: 'm1' } as never });
  api.followCalendarTarget.mockImplementation(pending);
  api.unfollowCalendarTarget.mockImplementation(pending);
  window.localStorage.clear();
});

const show = async (page: React.ReactElement, inApp = true) => {
  render(
    <QueryClientProvider client={client}>
      <CalendarNotificationsProvider value={{ inApp, email: false }}>{page}</CalendarNotificationsProvider>
    </QueryClientProvider>,
  );
  await waitFor(() => expect(client.isFetching()).toBe(0));
};
const settled = () => waitFor(() => expect(client.isFetching() + client.isMutating()).toBe(0));
const calendarsPage = (
  <CalendarsPage result={{ ok: true, items: [] }} signedIn memberCity={null} serverTodayIso="2030-11-01" />
);
const yours = () => within(screen.getByTestId('your-calendars'));

describe('Your calendars on the Calendars page: the member’s own calendar', () => {
  it('has Subscribed; turning it off and on again shows at once, with one row all along and no toast', async () => {
    api.getMyEventCalendars.mockResolvedValue(mineWith(true));
    await show(calendarsPage);

    fireEvent.click(yours().getByRole('button', { name: 'Subscribed to Lisbon AI' }));
    expect(await yours().findByRole('button', { name: 'Subscribe to Lisbon AI' })).toBeInTheDocument();
    await waitFor(() => expect(api.unfollowCalendarTarget).toHaveBeenCalledWith(TARGET));
    expect(yours().getAllByRole('listitem')).toHaveLength(1);
    api.getMyEventCalendars.mockResolvedValue(mineWith(false));
    await act(async () => answer.resolve({ ...TARGET, following: false }));
    await settled();

    fireEvent.click(yours().getByRole('button', { name: 'Subscribe to Lisbon AI' }), { detail: 1 });
    expect(await yours().findByRole('button', { name: 'Subscribed to Lisbon AI' })).toBeInTheDocument();
    await waitFor(() => expect(api.followCalendarTarget).toHaveBeenCalledWith(TARGET));
    // Before the answer and after it: the calendar is in the list once.
    expect(yours().getAllByRole('listitem')).toHaveLength(1);
    expect(mine()?.followed.calendars).toEqual([]);
    api.getMyEventCalendars.mockResolvedValue(mineWith(true));
    await act(async () => answer.resolve({ ...TARGET, following: true }));
    await settled();
    expect(yours().getAllByRole('listitem')).toHaveLength(1);
    expect(yours().getByRole('button', { name: 'Subscribed to Lisbon AI' })).toBeInTheDocument();

    // It was in Your calendars all along: nothing to announce, nothing flies in.
    expect(toast.success).not.toHaveBeenCalled();
    expect(mockLaunch).not.toHaveBeenCalled();
  });

  it.each([
    ['on', false, 'Subscribe to Lisbon AI', 'Subscribed to Lisbon AI'],
    ['off', true, 'Subscribed to Lisbon AI', 'Subscribe to Lisbon AI'],
  ])('a failed turn %s goes back and says so', async (_way, before, label, pressed) => {
    api.getMyEventCalendars.mockResolvedValue(mineWith(before));
    await show(calendarsPage);
    fireEvent.click(yours().getByRole('button', { name: label }));
    expect(await yours().findByRole('button', { name: pressed })).toBeInTheDocument();
    await act(async () => answer.reject(new service.CalendarApiError(500, null)));
    expect(await yours().findByRole('button', { name: label })).toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledWith('Could not update your calendars. Try again.');
  });

  it('while calendars do not notify it has no control, as before', async () => {
    api.getMyEventCalendars.mockResolvedValue(mineWith(true));
    await show(calendarsPage, false);
    expect(yours().getByText('Lisbon AI')).toBeInTheDocument();
    expect(yours().queryByRole('button')).toBeNull();
  });
});

describe('Subscribe on an own calendar', () => {
  const button = (calendar: EventCalendar) => (
    <CalendarFollowButton target={TARGET} calendar={calendar} name={calendar.name} signedIn source="calendar-page" />
  );

  it('reads the calendar itself until the member’s list is there, then the list, which a press changes', async () => {
    let load!: (v: MyEventCalendars) => void;
    api.getMyEventCalendars.mockReturnValue(new Promise((resolve) => (load = resolve)));
    render(<QueryClientProvider client={client}>{button(own(true))}</QueryClientProvider>);
    expect(screen.getByRole('button', { name: 'Subscribed to Lisbon AI' })).toBeInTheDocument();
    // Turned off in another tab since the server read the page.
    await act(async () => load(mineWith(false)));
    expect(await screen.findByRole('button', { name: 'Subscribe to Lisbon AI' })).toBeInTheDocument();
  });

  it('does not add an own calendar the list does not have yet', async () => {
    api.getMyEventCalendars.mockResolvedValue({
      created: [],
      followed: { focusAreas: [], cities: [], calendars: [] },
    });
    await show(button(own(false)));
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe to Lisbon AI' }));
    await waitFor(() => expect(api.followCalendarTarget).toHaveBeenCalled());
    expect(mine()?.followed.calendars).toEqual([]);
  });

  it('its events say the presser is the owner; another member’s say what they said before', async () => {
    api.getMyEventCalendars.mockResolvedValue(mineWith(true));
    await show(
      <>
        {button(own(true))}
        <CalendarFollowButton
          target={{ type: 'EVENT_CALENDAR', value: 's1' }}
          calendar={own(false, { uid: 's1', name: 'Shared', isOwner: false })}
          name="Shared"
          signedIn
          source="calendar-page"
        />
      </>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Subscribed to Lisbon AI' }));
    expect(mockAnalytics.onCalendarUnfollowed.mock.calls).toEqual([
      [{ type: 'EVENT_CALENDAR', source: 'calendar-page', is_owner: true }],
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe to Shared' }));
    expect(mockAnalytics.onCalendarFollowed.mock.calls).toEqual([
      [{ type: 'EVENT_CALENDAR', source: 'calendar-page' }],
    ]);
  });

  it('All Events’ card lists the calendar once after its owner subscribes again', async () => {
    api.getMyEventCalendars.mockResolvedValue(mineWith(false));
    await show(
      <>
        {button(own(false))}
        <YourCalendarsCard signedIn liveItems={[]} todayIso="2030-11-01" cities={[]} onPickCity={jest.fn()} />
      </>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe to Lisbon AI' }));
    expect(await screen.findByRole('button', { name: 'Subscribed to Lisbon AI' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });
});
