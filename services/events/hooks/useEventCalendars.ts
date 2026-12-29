import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useCurrentUserStore } from '@/services/auth/store';
import { EventsQueryKeys } from '@/services/events/constants';

import {
  CalendarApiError,
  createEventCalendar,
  deleteEventCalendar,
  followCalendarTarget,
  getEventCalendar,
  getEventFacets,
  getMyEventCalendars,
  unfollowCalendarTarget,
  updateEventCalendar,
} from '../calendars.service';
import type {
  CalendarFollowTarget,
  CreateEventCalendarBody,
  EventCalendar,
  MyEventCalendars,
  UpdateEventCalendarBody,
} from '../calendars.types';

/*
 * React Query over the calendars API (LAB-3663). "Mine" is the one list every calendars surface reads: a write updates
 * it in place, so the side card shows a new or changed calendar without a reload, then refetches it. Follow and
 * unfollow change it at once and put it back if the call fails.
 */

const useViewerUid = () => useCurrentUserStore((state) => state.currentUser?.uid ?? null);

export const myCalendarsKey = (viewerUid: string | null) => [EventsQueryKeys.MY_EVENT_CALENDARS, viewerUid] as const;

/**
 * One retry for a network error or a 5xx; none for an answer that will not change (a 4xx, or no session: status 0), so
 * "Your calendars" shows its empty line at once.
 */
export const retryCalendarsOnce = (failureCount: number, error: unknown) =>
  failureCount < 1 && !(error instanceof CalendarApiError && error.status < 500);

const WRITE_KEY = [EventsQueryKeys.EVENT_CALENDAR_WRITE] as const;

/**
 * The member's calendars and follows; off signed out, so the token fetch never runs. Also off while a calendar write is
 * in flight: a fetch then (a new observer mounting on stale data, a window focus) would answer with the list from
 * before the write and undo the follow shown at once. The write's own invalidate reloads it once it settles.
 */
export function useMyEventCalendars(enabled = true) {
  const viewerUid = useViewerUid();
  const writing = useIsMutating({ mutationKey: WRITE_KEY }) > 0;
  return useQuery({
    queryKey: myCalendarsKey(viewerUid),
    queryFn: getMyEventCalendars,
    enabled: enabled && !!viewerUid && !writing,
    retry: retryCalendarsOnce,
  });
}

/** One calendar by its uid, with the viewer's token when signed in. */
export function useEventCalendar(uid: string | null) {
  const viewerUid = useViewerUid();
  return useQuery({
    queryKey: [EventsQueryKeys.EVENT_CALENDAR, uid, viewerUid],
    queryFn: () => getEventCalendar(uid as string, { signedIn: !!viewerUid }),
    enabled: !!uid,
    retry: false,
  });
}

/**
 * Every known city and host, for the calendar modal's search (LAB-3713). Only the open modal asks; off signed out, so
 * the token fetch never runs.
 */
export function useEventFacets() {
  const viewerUid = useViewerUid();
  return useQuery({
    queryKey: [EventsQueryKeys.EVENT_FACETS],
    queryFn: getEventFacets,
    enabled: !!viewerUid,
    staleTime: 5 * 60_000,
    retry: retryCalendarsOnce,
  });
}

/** Replaces one calendar wherever "mine" holds it. */
const putCalendar = (mine: MyEventCalendars, calendar: EventCalendar): MyEventCalendars => {
  const swap = (list: EventCalendar[]) => list.map((c) => (c.uid === calendar.uid ? calendar : c));
  return {
    ...mine,
    created: swap(mine.created),
    followed: { ...mine.followed, calendars: swap(mine.followed.calendars) },
  };
};

export function useCreateEventCalendar() {
  const queryClient = useQueryClient();
  const viewerUid = useViewerUid();
  return useMutation({
    mutationKey: WRITE_KEY,
    mutationFn: (body: CreateEventCalendarBody) => createEventCalendar(body),
    onSuccess: (calendar) => {
      queryClient.setQueryData<MyEventCalendars>(myCalendarsKey(viewerUid), (mine) =>
        mine ? { ...mine, created: [calendar, ...mine.created.filter((c) => c.uid !== calendar.uid)] } : mine,
      );
      void queryClient.invalidateQueries({ queryKey: myCalendarsKey(viewerUid) });
    },
  });
}

export function useUpdateEventCalendar() {
  const queryClient = useQueryClient();
  const viewerUid = useViewerUid();
  return useMutation({
    mutationKey: WRITE_KEY,
    mutationFn: ({ uid, body }: { uid: string; body: UpdateEventCalendarBody }) => updateEventCalendar(uid, body),
    onSuccess: (calendar) => {
      queryClient.setQueryData<MyEventCalendars>(myCalendarsKey(viewerUid), (mine) =>
        mine ? putCalendar(mine, calendar) : mine,
      );
      queryClient.setQueryData([EventsQueryKeys.EVENT_CALENDAR, calendar.uid, viewerUid], calendar);
      void queryClient.invalidateQueries({ queryKey: myCalendarsKey(viewerUid) });
    },
  });
}

export function useDeleteEventCalendar() {
  const queryClient = useQueryClient();
  const viewerUid = useViewerUid();
  return useMutation({
    mutationKey: WRITE_KEY,
    mutationFn: (uid: string) => deleteEventCalendar(uid),
    onSuccess: (_result, uid) => {
      queryClient.setQueryData<MyEventCalendars>(myCalendarsKey(viewerUid), (mine) =>
        mine ? { ...mine, created: mine.created.filter((c) => c.uid !== uid) } : mine,
      );
      queryClient.removeQueries({ queryKey: [EventsQueryKeys.EVENT_CALENDAR, uid] });
      void queryClient.invalidateQueries({ queryKey: myCalendarsKey(viewerUid) });
    },
  });
}

const sameText = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/**
 * "Mine" with the target followed (`on`) or not. A followed calendar joins only when its object is known. The member's own
 * is among the created ones and changes there: `followed` never lists it, or it would show twice (LAB-3751).
 */
export function withFollow(
  mine: MyEventCalendars,
  target: CalendarFollowTarget,
  on: boolean,
  calendar?: EventCalendar,
): MyEventCalendars {
  const { followed } = mine;
  switch (target.type) {
    case 'FOCUS_AREA': {
      const code = target.value.toUpperCase();
      const rest = followed.focusAreas.filter((c) => c !== code);
      // In FA order, as the API lists them.
      return { ...mine, followed: { ...followed, focusAreas: on ? [...rest, code].sort() : rest } };
    }
    case 'CITY': {
      const rest = followed.cities.filter((c) => !sameText(c, target.value));
      const kept = followed.cities.find((c) => sameText(c, target.value)) ?? target.value;
      return { ...mine, followed: { ...followed, cities: on ? [...rest, kept] : rest } };
    }
    case 'EVENT_CALENDAR': {
      if (calendar?.isOwner || mine.created.some((c) => c.uid === target.value)) {
        return { ...mine, created: mine.created.map((c) => (c.uid === target.value ? { ...c, isFollowed: on } : c)) };
      }
      const rest = followed.calendars.filter((c) => c.uid !== target.value);
      const added = on && calendar ? [...rest, { ...calendar, isFollowed: true }] : rest;
      return { ...mine, followed: { ...followed, calendars: on ? added : rest } };
    }
  }
}

/** Follow (`on`) or unfollow a focus area, a city or a shared calendar: at once in "mine", back if the call fails. */
function useCalendarFollowMutation(on: boolean) {
  const queryClient = useQueryClient();
  const viewerUid = useViewerUid();
  const key = myCalendarsKey(viewerUid);
  return useMutation({
    mutationKey: WRITE_KEY,
    mutationFn: ({ target }: { target: CalendarFollowTarget; calendar?: EventCalendar }) =>
      on ? followCalendarTarget(target) : unfollowCalendarTarget(target),
    onMutate: async ({ target, calendar }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<MyEventCalendars>(key);
      if (before) queryClient.setQueryData<MyEventCalendars>(key, withFollow(before, target, on, calendar));
      if (target.type === 'EVENT_CALENDAR') {
        queryClient.setQueriesData<EventCalendar>({ queryKey: [EventsQueryKeys.EVENT_CALENDAR, target.value] }, (c) =>
          c ? { ...c, isFollowed: on } : c,
        );
      }
      return { before };
    },
    onError: (_error, { target }, context) => {
      if (context?.before) queryClient.setQueryData(key, context.before);
      if (target.type === 'EVENT_CALENDAR') {
        queryClient.setQueriesData<EventCalendar>({ queryKey: [EventsQueryKeys.EVENT_CALENDAR, target.value] }, (c) =>
          c ? { ...c, isFollowed: !on } : c,
        );
      }
    },
    onSuccess: (result, { target }) => {
      // A city keeps its first spelling: show the one the API stored.
      if (on && result.type === 'CITY' && result.value !== target.value) {
        queryClient.setQueryData<MyEventCalendars>(key, (mine) =>
          mine
            ? {
                ...mine,
                followed: {
                  ...mine.followed,
                  cities: mine.followed.cities.map((c) => (sameText(c, result.value) ? result.value : c)),
                },
              }
            : mine,
        );
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

export const useFollowCalendarTarget = () => useCalendarFollowMutation(true);
export const useUnfollowCalendarTarget = () => useCalendarFollowMutation(false);
