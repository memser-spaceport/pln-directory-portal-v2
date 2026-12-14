import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';

import { useCurrentUserStore } from '@/services/auth/store';
import { EventsQueryKeys } from '@/services/events/constants';
import * as service from '@/services/events/event-drawer.service';
import { useMarkGoing, useRemoveGoing, useUpdateEventPlans } from '@/services/events/hooks/useEventDrawerMutations';
import {
  PREFETCH_BACKOFF_MS,
  useEventAttendees,
  useEventDetail,
  useMyGatheringPlans,
  usePrefetchEventDetail,
} from '@/services/events/hooks/useEventDrawerQueries';

// The real React Query: the global mock in jest.setup.js ignores `enabled` and never settles a mutation.
jest.unmock('@tanstack/react-query');
jest.mock('@/services/events/event-drawer.service', () => ({
  ...jest.requireActual('@/services/events/event-drawer.service'),
  getEventDetail: jest.fn(),
  getEventAttendees: jest.fn(),
  getMyGatheringPlans: jest.fn(),
  createEventAttendance: jest.fn(),
  removeEventAttendance: jest.fn(),
  updateMyGatheringPlans: jest.fn(),
}));

const mocked = service as jest.Mocked<typeof service>;

function setup() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, invalidate, wrapper };
}

const invalidatedKeys = (invalidate: jest.SpyInstance) =>
  invalidate.mock.calls.map(([arg]) => (arg as { queryKey: unknown[] }).queryKey[0]);

const ALL_KEYS = [
  EventsQueryKeys.EVENT_DETAIL,
  EventsQueryKeys.EVENT_ATTENDEES,
  EventsQueryKeys.MY_GATHERING_PLANS,
  EventsQueryKeys.MEMBER_EVENTS,
  EventsQueryKeys.TEAM_EVENTS,
  EventsQueryKeys.TEAM_EVENT_ATTENDANCE,
  EventsQueryKeys.MY_UPCOMING_EVENT_UIDS,
];

describe('event drawer hooks (LAB-3216)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useCurrentUserStore.setState({ currentUser: { uid: 'me', name: 'Me' } as never });
  });

  describe('queries', () => {
    it('reads the event with the token when signed in, and without it when not', async () => {
      mocked.getEventDetail.mockResolvedValue(null);
      const { wrapper } = setup();
      const { result } = renderHook(() => useEventDetail('ev'), { wrapper });
      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(mocked.getEventDetail).toHaveBeenCalledWith('ev', true);

      useCurrentUserStore.setState({ currentUser: null as never });
      const second = setup();
      const { result: anon } = renderHook(() => useEventDetail('ev'), { wrapper: second.wrapper });
      await waitFor(() => expect(anon.current.isSuccess).toBe(true));
      expect(mocked.getEventDetail).toHaveBeenLastCalledWith('ev', false);
    });

    it('does not read the viewer plans without a current user', async () => {
      useCurrentUserStore.setState({ currentUser: null as never });
      const { wrapper } = setup();
      const { result } = renderHook(() => useMyGatheringPlans('loc'), { wrapper });
      await act(async () => {});
      expect(result.current.fetchStatus).toBe('idle');
      expect(mocked.getMyGatheringPlans).not.toHaveBeenCalled();
    });

    it('reads the attendees only once the list is opened, and pages until the total', async () => {
      mocked.getEventAttendees.mockImplementation(async ({ page }) => ({
        rows: [{ memberUid: `m-${page}`, name: '', image: null, role: null, teamName: null, roles: [] }],
        total: 2,
        page,
      }));
      const { wrapper } = setup();
      const { result, rerender } = renderHook(
        ({ enabled }) => useEventAttendees({ locationUid: 'loc', eventUid: 'ev', search: '', enabled }),
        { wrapper, initialProps: { enabled: false } },
      );
      await act(async () => {});
      expect(mocked.getEventAttendees).not.toHaveBeenCalled();

      rerender({ enabled: true });
      await waitFor(() => expect(result.current.hasNextPage).toBe(true));
      await act(async () => {
        await result.current.fetchNextPage();
      });
      await waitFor(() => expect(result.current.data?.pages).toHaveLength(2));
      expect(result.current.hasNextPage).toBe(false);
    });
  });

  // Prod answered 429 to a scroll through Past that prefetched every card the pointer passed.
  describe('prefetch', () => {
    const EVENT = { uid: 'ev' } as never;
    let now = 1_000_000;
    beforeEach(() => {
      now = 1_000_000;
      jest.spyOn(Date, 'now').mockImplementation(() => now);
    });
    afterEach(() => jest.restoreAllMocks());

    /** One page's client, its prefetch, and a press that opens the drawer on `uid`. */
    function prefetchSetup() {
      const { queryClient, wrapper } = setup();
      const { result } = renderHook(() => usePrefetchEventDetail(), { wrapper });
      const press = (uid: string) => renderHook(() => useEventDetail(uid), { wrapper }).result;
      return { queryClient, prefetch: result.current, press };
    }

    it('stops prefetching for 60s after a prefetch got 429; a press still loads its event', async () => {
      mocked.getEventDetail.mockRejectedValueOnce(new service.EventDetailError(429));
      const { prefetch, press } = prefetchSetup();
      prefetch('a');
      await waitFor(() => expect(mocked.getEventDetail).toHaveBeenCalledTimes(1));
      await act(async () => {});

      prefetch('b');
      now += PREFETCH_BACKOFF_MS - 1;
      prefetch('c');
      await act(async () => {});
      expect(mocked.getEventDetail).toHaveBeenCalledTimes(1);

      mocked.getEventDetail.mockResolvedValue(EVENT);
      const pressed = press('b');
      await waitFor(() => expect(pressed.current.data).toBe(EVENT));

      now += 1;
      prefetch('d');
      await waitFor(() => expect(mocked.getEventDetail).toHaveBeenLastCalledWith('d', true));
    });

    it('stops prefetching after a press got 429 too', async () => {
      mocked.getEventDetail.mockRejectedValueOnce(new service.EventDetailError(429));
      const { prefetch, press } = prefetchSetup();
      const pressed = press('a');
      await waitFor(() => expect(pressed.current.isError).toBe(true));

      prefetch('b');
      await act(async () => {});
      expect(mocked.getEventDetail).toHaveBeenCalledTimes(1);
    });

    it('keeps prefetching after other failures', async () => {
      mocked.getEventDetail.mockRejectedValueOnce(new service.EventDetailError(403));
      const { prefetch } = prefetchSetup();
      prefetch('a');
      await waitFor(() => expect(mocked.getEventDetail).toHaveBeenCalledTimes(1));
      await act(async () => {});

      mocked.getEventDetail.mockResolvedValue(EVENT);
      prefetch('b');
      await waitFor(() => expect(mocked.getEventDetail).toHaveBeenLastCalledWith('b', true));
    });

    it('a press on an event whose prefetch failed loads it afresh, never showing the failure', async () => {
      mocked.getEventDetail.mockRejectedValueOnce(new service.EventDetailError(429));
      const { prefetch, press } = prefetchSetup();
      prefetch('a');
      await waitFor(() => expect(mocked.getEventDetail).toHaveBeenCalledTimes(1));
      await act(async () => {});

      mocked.getEventDetail.mockResolvedValue(EVENT);
      const pressed = press('a');
      // The drawer reads `isError` first: it would show its error until the new read came back.
      expect(pressed.current.isError).toBe(false);
      expect(pressed.current.isPending).toBe(true);
      await waitFor(() => expect(pressed.current.data).toBe(EVENT));
      expect(mocked.getEventDetail).toHaveBeenCalledTimes(2);
    });
  });

  describe('mutations invalidate the D3 keys, on success and on failure', () => {
    it.each([
      ['useMarkGoing', () => useMarkGoing(), mocked.createEventAttendance, { locationUid: 'loc', payload: {} }],
      [
        'useRemoveGoing',
        () => useRemoveGoing(),
        mocked.removeEventAttendance,
        { locationUid: 'loc', memberUid: 'me', eventUids: ['a'] },
      ],
    ] as const)('%s', async (_name, useHook, call, variables) => {
      (call as jest.Mock).mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('nope'));
      const { wrapper, invalidate } = setup();
      const { result } = renderHook(() => (useHook as () => { mutateAsync: (v: unknown) => Promise<unknown> })(), {
        wrapper,
      });

      await act(async () => {
        await result.current.mutateAsync(variables);
      });
      expect(invalidatedKeys(invalidate)).toEqual(ALL_KEYS);

      invalidate.mockClear();
      await act(async () => {
        await result.current.mutateAsync(variables).catch(() => {});
      });
      expect(invalidatedKeys(invalidate)).toEqual(ALL_KEYS);
    });

    it('useUpdateEventPlans: one PATCH, nothing created or removed', async () => {
      mocked.updateMyGatheringPlans.mockResolvedValue(undefined);
      const { wrapper, invalidate } = setup();
      const { result } = renderHook(() => useUpdateEventPlans(), { wrapper });
      await act(async () => {
        await result.current.mutateAsync({
          locationUid: 'loc',
          eventUid: 'a',
          roles: ['Host'],
          shared: {
            teamUid: null,
            topics: [],
            reason: '',
            telegramId: '',
            officeHours: '',
            checkInDate: '',
            checkOutDate: '',
          },
        });
      });
      expect(mocked.updateMyGatheringPlans).toHaveBeenCalledTimes(1);
      expect(mocked.updateMyGatheringPlans.mock.calls[0][1].events).toEqual([
        { uid: 'a', isHost: true, isSpeaker: false, isSponsor: false },
      ]);
      expect(mocked.createEventAttendance).not.toHaveBeenCalled();
      expect(mocked.removeEventAttendance).not.toHaveBeenCalled();
      expect(invalidatedKeys(invalidate)).toEqual(ALL_KEYS);
    });
  });
});
