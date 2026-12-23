import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useCurrentUserStore } from '@/services/auth/store';
import * as service from '@/services/events/calendars.service';
import type { EventCalendar, MyEventCalendars } from '@/services/events/calendars.types';
import {
  myCalendarsKey,
  useCreateEventCalendar,
  useDeleteEventCalendar,
  useEventFacets,
  useFollowCalendarTarget,
  useMyEventCalendars,
  useUnfollowCalendarTarget,
  useUpdateEventCalendar,
  withFollow,
} from '@/services/events/hooks/useEventCalendars';

/* LAB-3663: React Query over the calendars API. Writes keep "mine" current; follows change it at once and roll back. */

jest.unmock('@tanstack/react-query');
jest.mock('@/services/events/calendars.service', () => ({
  ...jest.requireActual('@/services/events/calendars.service'),
  getMyEventCalendars: jest.fn(),
  getEventFacets: jest.fn(),
  createEventCalendar: jest.fn(),
  updateEventCalendar: jest.fn(),
  deleteEventCalendar: jest.fn(),
  followCalendarTarget: jest.fn(),
  unfollowCalendarTarget: jest.fn(),
}));
const api = service as jest.Mocked<typeof service>;

export const calendar = (over: Partial<EventCalendar> = {}): EventCalendar => ({
  uid: 'c1',
  name: 'Berlin AI',
  description: null,
  filters: { focus: ['FA3'], city: ['Berlin'], host: [], topic: [] },
  visibility: 'PRIVATE',
  owner: { uid: 'm1', name: 'Me', image: null },
  isOwner: true,
  isFollowed: false,
  createdAt: '2026-12-17T10:00:00.000Z',
  updatedAt: '2026-12-17T10:00:00.000Z',
  ...over,
});

const MINE: MyEventCalendars = {
  created: [calendar()],
  followed: { focusAreas: ['FA1', 'FA4'], cities: ['Lisbon'], calendars: [] },
};

let client: QueryClient;
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);
const mine = () => client.getQueryData<MyEventCalendars>(myCalendarsKey('m1'));

/** A promise the test settles. */
function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  jest.clearAllMocks();
  client = new QueryClient({
    defaultOptions: { queries: { retry: false, retryDelay: 1, staleTime: Infinity }, mutations: { retry: false } },
  });
  client.setQueryData(myCalendarsKey('m1'), MINE);
  useCurrentUserStore.setState({ currentUser: { uid: 'm1' } as never });
  api.getMyEventCalendars.mockResolvedValue(MINE);
});

describe('useMyEventCalendars', () => {
  it.each([
    ['a 404', 1, new service.CalendarApiError(404, 'Not found')],
    ['a 403', 1, new service.CalendarApiError(403, null)],
    ['no session', 1, new service.CalendarApiError(0, null)],
    ['a 500', 2, new service.CalendarApiError(500, null)],
    ['a network error', 2, new TypeError('Failed to fetch')],
  ])('after %s: %i call(s) in all, then the error', async (_name, calls, error) => {
    client.clear();
    api.getMyEventCalendars.mockReset().mockRejectedValue(error);
    const { result } = renderHook(() => useMyEventCalendars(true), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(api.getMyEventCalendars).toHaveBeenCalledTimes(calls);
  });

  it('asks for nothing signed out, nor when disabled', () => {
    useCurrentUserStore.setState({ currentUser: null });
    renderHook(() => useMyEventCalendars(true), { wrapper }).unmount();
    useCurrentUserStore.setState({ currentUser: { uid: 'm2' } as never });
    renderHook(() => useMyEventCalendars(false), { wrapper });
    expect(api.getMyEventCalendars).not.toHaveBeenCalled();
  });

  it("reads the viewer's own list", async () => {
    client.clear();
    const { result } = renderHook(() => useMyEventCalendars(true), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual(MINE));
    expect(api.getMyEventCalendars).toHaveBeenCalledTimes(1);
  });
});

describe('useEventFacets (LAB-3713)', () => {
  const FACETS = { cities: [{ name: 'Lisbon', count: 2 }], hosts: [] };
  const real = () => new QueryClient({ defaultOptions: { queries: { retryDelay: 1 } } });

  it('asks for nothing signed out', () => {
    useCurrentUserStore.setState({ currentUser: null });
    renderHook(() => useEventFacets(), { wrapper });
    expect(api.getEventFacets).not.toHaveBeenCalled();
  });

  it('asks once for both fields, and not again when the modal opens within 5 minutes', async () => {
    client = real();
    api.getEventFacets.mockResolvedValue(FACETS);
    const both = renderHook(() => [useEventFacets(), useEventFacets()], { wrapper });
    await waitFor(() => expect(both.result.current.map((q) => q.data)).toEqual([FACETS, FACETS]));
    both.unmount();
    const now = jest.spyOn(Date, 'now');
    now.mockReturnValue(Date.now() + 4 * 60_000);
    renderHook(() => useEventFacets(), { wrapper }).unmount();
    expect(api.getEventFacets).toHaveBeenCalledTimes(1);
    now.mockReturnValue(Date.now() + 2 * 60_000);
    renderHook(() => useEventFacets(), { wrapper });
    now.mockRestore();
    expect(api.getEventFacets).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['a 404 (an older backend)', 1, 404],
    ['a 500', 2, 500],
  ])('after %s: %i call(s) in all, then the error', async (_name, calls, status) => {
    client = real();
    api.getEventFacets.mockRejectedValue(new service.CalendarApiError(status, null));
    const { result } = renderHook(() => useEventFacets(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(api.getEventFacets).toHaveBeenCalledTimes(calls);
  });
});

describe('create, edit, delete', () => {
  it('a new calendar leads "mine" at once', async () => {
    const made = calendar({ uid: 'c2', name: 'Neuro' });
    api.createEventCalendar.mockResolvedValue(made);
    api.getMyEventCalendars.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useCreateEventCalendar(), { wrapper });
    await act(() => result.current.mutateAsync({ name: 'Neuro', filters: made.filters }));
    expect(api.createEventCalendar).toHaveBeenCalledWith({ name: 'Neuro', filters: made.filters });
    expect(mine()?.created.map((c) => c.uid)).toEqual(['c2', 'c1']);
  });

  it('an edit replaces the calendar in "mine"', async () => {
    api.updateEventCalendar.mockResolvedValue(calendar({ name: 'Renamed' }));
    api.getMyEventCalendars.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useUpdateEventCalendar(), { wrapper });
    await act(() => result.current.mutateAsync({ uid: 'c1', body: { name: 'Renamed' } }));
    expect(api.updateEventCalendar).toHaveBeenCalledWith('c1', { name: 'Renamed' });
    expect(mine()?.created.map((c) => c.name)).toEqual(['Renamed']);
  });

  it('a delete takes it out of "mine"', async () => {
    api.deleteEventCalendar.mockResolvedValue({ uid: 'c1', deleted: true });
    api.getMyEventCalendars.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useDeleteEventCalendar(), { wrapper });
    await act(() => result.current.mutateAsync('c1'));
    expect(mine()?.created).toEqual([]);
  });

  it('a failed create leaves "mine" alone', async () => {
    api.createEventCalendar.mockRejectedValue(new service.CalendarApiError(400, 'name is required'));
    const { result } = renderHook(() => useCreateEventCalendar(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ name: '', filters: MINE.created[0].filters }).catch(() => {});
    });
    expect(mine()).toEqual(MINE);
  });
});

describe('follow and unfollow', () => {
  it('a follow shows at once, before the API answers, and keeps the stored city spelling', async () => {
    const call = deferred<{ following: boolean; type: 'CITY'; value: string }>();
    api.followCalendarTarget.mockReturnValue(call.promise);
    api.getMyEventCalendars.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useFollowCalendarTarget(), { wrapper });
    act(() => result.current.mutate({ target: { type: 'CITY', value: 'berlin' } }));
    await waitFor(() => expect(mine()?.followed.cities).toEqual(['Lisbon', 'berlin']));
    expect(api.followCalendarTarget).toHaveBeenCalledWith({ type: 'CITY', value: 'berlin' });
    await act(async () => call.resolve({ following: true, type: 'CITY', value: 'Berlin' }));
    await waitFor(() => expect(mine()?.followed.cities).toEqual(['Lisbon', 'Berlin']));
  });

  it('a failed follow puts "mine" back', async () => {
    const call = deferred<never>();
    api.followCalendarTarget.mockReturnValue(call.promise);
    api.getMyEventCalendars.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useFollowCalendarTarget(), { wrapper });
    act(() => result.current.mutate({ target: { type: 'FOCUS_AREA', value: 'fa3' } }));
    await waitFor(() => expect(mine()?.followed.focusAreas).toEqual(['FA1', 'FA3', 'FA4']));
    await act(async () => call.reject(new service.CalendarApiError(500, null)));
    await waitFor(() => expect(mine()?.followed.focusAreas).toEqual(['FA1', 'FA4']));
  });

  it('an unfollow shows at once and rolls back on failure', async () => {
    const call = deferred<never>();
    api.unfollowCalendarTarget.mockReturnValue(call.promise);
    api.getMyEventCalendars.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useUnfollowCalendarTarget(), { wrapper });
    act(() => result.current.mutate({ target: { type: 'CITY', value: 'LISBON' } }));
    await waitFor(() => expect(mine()?.followed.cities).toEqual([]));
    expect(api.unfollowCalendarTarget).toHaveBeenCalledWith({ type: 'CITY', value: 'LISBON' });
    await act(async () => call.reject(new Error('offline')));
    await waitFor(() => expect(mine()?.followed.cities).toEqual(['Lisbon']));
  });

  it('refetches "mine" once the call settles', async () => {
    api.followCalendarTarget.mockResolvedValue({ following: true, type: 'FOCUS_AREA', value: 'FA2' });
    const { result } = renderHook(() => useFollowCalendarTarget(), { wrapper });
    renderHook(() => useMyEventCalendars(true), { wrapper });
    await act(() => result.current.mutateAsync({ target: { type: 'FOCUS_AREA', value: 'FA2' } }));
    await waitFor(() => expect(api.getMyEventCalendars).toHaveBeenCalledTimes(1));
  });
});

describe('withFollow', () => {
  it('adds a shared calendar it knows, marked followed, and removes it by uid', () => {
    const shared = calendar({ uid: 's1', isOwner: false, visibility: 'MEMBERS' });
    const on = withFollow(MINE, { type: 'EVENT_CALENDAR', value: 's1' }, true, shared);
    expect(on.followed.calendars).toEqual([{ ...shared, isFollowed: true }]);
    expect(withFollow(on, { type: 'EVENT_CALENDAR', value: 's1' }, false).followed.calendars).toEqual([]);
  });

  it('an own calendar changes where it is, among the created ones, and never joins the followed (LAB-3751)', () => {
    const target = { type: 'EVENT_CALENDAR' as const, value: 'c1' };
    const other = calendar({ uid: 'c2' });
    const two = { ...MINE, created: [calendar(), other] };
    const on = withFollow(two, target, true, two.created[0]);
    expect(on).toEqual({ ...two, created: [calendar({ isFollowed: true }), other] });
    expect(withFollow(on, target, false)).toEqual(two);
  });

  it('keeps focus areas in FA order and a city once whatever its case', () => {
    expect(withFollow(MINE, { type: 'FOCUS_AREA', value: 'FA2' }, true).followed.focusAreas).toEqual([
      'FA1',
      'FA2',
      'FA4',
    ]);
    expect(withFollow(MINE, { type: 'CITY', value: 'LISBON' }, true).followed.cities).toEqual(['Lisbon']);
  });
});
