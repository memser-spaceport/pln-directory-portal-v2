import { usePostHog } from 'posthog-js/react';

import { useCurrentUserStore } from '@/services/auth/store';
import type { CalendarFollowType, CalendarVisibility } from '@/services/events/calendars.types';
import { ALL_EVENTS_ANALYTICS } from '@/utils/constants';

/** Where a calendar was created from, or its modal opened. */
export type CalendarSource = 'card' | 'header' | 'chips' | 'calendars-page';

/** How many values each list of a calendar holds: counts only, never the names. */
export type CalendarFilterCounts = { focus_count: number; city_count: number; host_count: number; topic_count: number };

/** A row or link of the "Your calendars" card. */
export type CalendarsCardAction = 'browse' | 'create' | 'calendar' | 'focus-area' | 'city';

/**
 * Calendars on the events pages (LAB-3663). These events carry the viewer's uid, counts and enums: never a calendar's
 * name, description or uid, nor a city.
 */
export const useEventCalendarsAnalytics = () => {
  const postHog = usePostHog();

  const capture = (eventName: string, params: Record<string, string | number | boolean | null>) => {
    try {
      if (!postHog?.capture) return;
      const loggedInUserUid = useCurrentUserStore.getState().currentUser?.uid ?? null;
      postHog.capture(eventName, { ...params, loggedInUserUid });
    } catch (e) {
      console.error(e);
    }
  };

  return {
    onCalendarCreated: (params: { source: CalendarSource; visibility: CalendarVisibility } & CalendarFilterCounts) =>
      capture(ALL_EVENTS_ANALYTICS.ON_EVENTS_CALENDAR_CREATED, params),
    onCalendarEdited: (params: { visibility: CalendarVisibility } & CalendarFilterCounts) =>
      capture(ALL_EVENTS_ANALYTICS.ON_EVENTS_CALENDAR_EDITED, params),
    onCalendarDeleted: () => capture(ALL_EVENTS_ANALYTICS.ON_EVENTS_CALENDAR_DELETED, {}),
    onCalendarFollowed: (params: { type: CalendarFollowType }) =>
      capture(ALL_EVENTS_ANALYTICS.ON_EVENTS_CALENDAR_FOLLOWED, params),
    onCalendarUnfollowed: (params: { type: CalendarFollowType }) =>
      capture(ALL_EVENTS_ANALYTICS.ON_EVENTS_CALENDAR_UNFOLLOWED, params),
    /** "Save as calendar" opened the modal, from the view header or beside "Clear all". */
    onCalendarSaveOpened: (params: { from: 'header' | 'chips' }) =>
      capture(ALL_EVENTS_ANALYTICS.ON_EVENTS_CALENDAR_SAVE_OPENED, params),
    /** The side column's "Your calendars" card: `events-side-card-clicked` with `card: 'calendars'`. */
    onCalendarsCardClicked: (params: { action: CalendarsCardAction }) =>
      capture(ALL_EVENTS_ANALYTICS.ON_EVENTS_SIDE_CARD_CLICKED, { card: 'calendars', ...params }),
  };
};

export const filterCounts = (f: { focus: string[]; city: string[]; host: string[]; topic: string[] }) => ({
  focus_count: f.focus.length,
  city_count: f.city.length,
  host_count: f.host.length,
  topic_count: f.topic.length,
});
