import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query';

import { isFollowing } from '@/components/page/events/calendars/useCalendarFollow';
import { CalendarFollowButton } from '@/components/page/events/calendars/FollowButton/CalendarFollowButton';
import { useCurrentUserStore } from '@/services/auth/store';
import * as service from '@/services/events/calendars.service';
import type { CalendarFollowResult, MyEventCalendars } from '@/services/events/calendars.types';
import {
  myCalendarsKey,
  useCreateEventCalendar,
  useDeleteEventCalendar,
  useMyEventCalendars,
  useUnfollowCalendarTarget,
  useUpdateEventCalendar,
} from '@/services/events/hooks/useEventCalendars';

/*
 * LAB-3667 design check: Follow on the Calendars page blinked Following → Follow → Following. The follow adds a cell to
 * "Your calendars" whose button mounts a new "mine" observer; with stale data it refetched on mount, after onMutate's
 * cancelQueries, and the pre-follow answer overwrote the optimistic follow. "Mine" must not refetch while a calendar
 * write is in flight, and must refetch once it settles. A real QueryClient with the app's defaults (staleTime 0).
 */

jest.unmock('@tanstack/react-query');
jest.mock('@/services/events/calendars.service', () => ({
  ...jest.requireActual('@/services/events/calendars.service'),
  getMyEventCalendars: jest.fn(),
  followCalendarTarget: jest.fn(),
  unfollowCalendarTarget: jest.fn(),
  createEventCalendar: jest.fn(),
  updateEventCalendar: jest.fn(),
  deleteEventCalendar: jest.fn(),
}));
const api = service as jest.Mocked<typeof service>;
jest.mock('@/analytics/event-calendars.analytics', () => ({
  ...jest.requireActual('@/analytics/event-calendars.analytics'),
  useEventCalendarsAnalytics: () => ({ onCalendarFollowed: jest.fn(), onCalendarUnfollowed: jest.fn() }),
}));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const BEFORE: MyEventCalendars = { created: [], followed: { focusAreas: [], cities: [], calendars: [] } };
const AFTER: MyEventCalendars = { created: [], followed: { focusAreas: ['FA3'], cities: [], calendars: [] } };
const TARGET = { type: 'FOCUS_AREA' as const, value: 'FA3' };

/** The Calendars page in small: a Follow button, and a "Your calendars" cell (its own button) once followed. */
function Page() {
  const { data } = useMyEventCalendars();
  return (
    <>
      <div data-testid="card">
        <CalendarFollowButton target={TARGET} name="AI & Robotics" signedIn source="calendars-page" />
      </div>
      {isFollowing(data, TARGET) && (
        <div data-testid="your-calendars">
          <CalendarFollowButton target={TARGET} name="AI & Robotics" signedIn source="calendars-page" size="xs" />
        </div>
      )}
    </>
  );
}

let client: QueryClient;
let post: { resolve: (v: CalendarFollowResult) => void; reject: (e: unknown) => void };

beforeEach(() => {
  jest.clearAllMocks();
  client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  // Loaded a minute ago: stale under the app's staleTime 0, so any new observer refetches on mount.
  client.setQueryData(myCalendarsKey('m1'), BEFORE, { updatedAt: Date.now() - 60_000 });
  useCurrentUserStore.setState({ currentUser: { uid: 'm1' } as never });
  // Until the follow is stored, the API answers with the pre-follow list, at once.
  api.getMyEventCalendars.mockResolvedValue(BEFORE);
  api.followCalendarTarget.mockImplementation(
    () =>
      new Promise((resolve, reject) => {
        post = { resolve, reject };
      }),
  );
});

/** Every label the card's button has shown, in order, from the moment this is called. */
function recordCardLabels() {
  const card = screen.getByTestId('card');
  const seen: string[] = [card.querySelector('button')!.getAttribute('aria-label')!];
  const observer = new MutationObserver(() => {
    const label = card.querySelector('button')!.getAttribute('aria-label')!;
    if (label !== seen[seen.length - 1]) seen.push(label);
  });
  observer.observe(card, { subtree: true, attributes: true, childList: true, characterData: true });
  return { seen, stop: () => observer.disconnect() };
}

const settleTicks = () => act(async () => new Promise((r) => setTimeout(r, 30)));

describe('Follow holds while the follow is in flight', () => {
  it('never shows Follow between the press and the answer, though "mine" is stale and a new cell mounts', async () => {
    render(
      <QueryClientProvider client={client}>
        <Page />
      </QueryClientProvider>,
    );
    await settleTicks();
    api.getMyEventCalendars.mockClear();
    const labels = recordCardLabels();

    fireEvent.click(screen.getByRole('button', { name: 'Subscribe to AI & Robotics' }));
    await waitFor(() => expect(api.followCalendarTarget).toHaveBeenCalledTimes(1));
    expect(screen.getByTestId('your-calendars')).toBeInTheDocument();
    await settleTicks();
    // A window focus mid-follow refetches nothing either.
    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    await settleTicks();
    expect(labels.seen).toEqual(['Subscribe to AI & Robotics', 'Subscribed to AI & Robotics']);
    expect(api.getMyEventCalendars).not.toHaveBeenCalled();

    // Stored: the reload after the write still runs, and reads the follow back.
    api.getMyEventCalendars.mockResolvedValue(AFTER);
    await act(async () => post.resolve({ type: 'FOCUS_AREA', value: 'FA3', following: true }));
    await waitFor(() => expect(api.getMyEventCalendars).toHaveBeenCalled());
    await settleTicks();
    expect(labels.seen).toEqual(['Subscribe to AI & Robotics', 'Subscribed to AI & Robotics']);
    expect(client.getQueryData(myCalendarsKey('m1'))).toEqual(AFTER);
    labels.stop();
  });

  it('a failed follow goes back to Follow, then reloads "mine"', async () => {
    render(
      <QueryClientProvider client={client}>
        <Page />
      </QueryClientProvider>,
    );
    await settleTicks();
    api.getMyEventCalendars.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe to AI & Robotics' }));
    await waitFor(() => expect(api.followCalendarTarget).toHaveBeenCalledTimes(1));
    await settleTicks();
    expect(api.getMyEventCalendars).not.toHaveBeenCalled();
    await act(async () => post.reject(new Error('offline')));
    await waitFor(() => expect(api.getMyEventCalendars).toHaveBeenCalled());
    expect(await screen.findByRole('button', { name: 'Subscribe to AI & Robotics' })).toBeInTheDocument();
    expect(screen.queryByTestId('your-calendars')).toBeNull();
  });
});

describe('"mine" holds during every calendar write', () => {
  /** Starts the write and returns what settles it. */
  const writes = {
    create: () => {
      const { result } = renderHook(() => useCreateEventCalendar(), { wrapper });
      return start(api.createEventCalendar, () =>
        result.current.mutate({ name: 'X', filters: { focus: ['FA3'], city: [], host: [], topic: [] } } as never),
      );
    },
    edit: () => {
      const { result } = renderHook(() => useUpdateEventCalendar(), { wrapper });
      return start(api.updateEventCalendar, () => result.current.mutate({ uid: 'c1', body: { name: 'Y' } } as never));
    },
    delete: () => {
      const { result } = renderHook(() => useDeleteEventCalendar(), { wrapper });
      return start(api.deleteEventCalendar, () => result.current.mutate('c1'));
    },
    unfollow: () => {
      const { result } = renderHook(() => useUnfollowCalendarTarget(), { wrapper });
      return start(api.unfollowCalendarTarget, () => result.current.mutate({ target: TARGET }));
    },
  };
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  function start(service: unknown, run: () => void) {
    const fn = service as jest.Mock;
    let settle!: (v: unknown) => void;
    fn.mockImplementation(() => new Promise((resolve) => (settle = resolve)));
    act(run);
    return { fn, settled: () => settle({ uid: 'c1', deleted: true, type: 'FOCUS_AREA', value: 'FA3' }) };
  }

  it.each(Object.keys(writes) as (keyof typeof writes)[])(
    'while a %s is in flight a new "mine" reader fetches nothing; once it settles "mine" reloads',
    async (write) => {
      const pending = writes[write]();
      await waitFor(() => expect(pending.fn).toHaveBeenCalledTimes(1));
      api.getMyEventCalendars.mockClear();
      // A new reader on stale data: this is what refetched before.
      const reader = renderHook(() => useMyEventCalendars(), { wrapper });
      await settleTicks();
      expect(api.getMyEventCalendars).not.toHaveBeenCalled();
      expect(reader.result.current.data).toBeDefined();
      await act(async () => pending.settled());
      await waitFor(() => expect(api.getMyEventCalendars).toHaveBeenCalled());
    },
  );
});
