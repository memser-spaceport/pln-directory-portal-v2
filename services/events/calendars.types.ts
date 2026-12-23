/**
 * Event calendars (LAB-3663), as the calendars API of LAB-3664 sends and takes them
 * (`libs/contracts/src/schema/pl-event-calendar.ts` in the backend). A calendar is a named set of All Events filters;
 * a member also follows focus areas, cities and other members' shared calendars.
 */

/** The filters a calendar keeps: values in one list are OR, lists together AND, as on All Events. */
export interface CalendarFilters {
  /** Focus area codes (FA1..FA4), upper-case. */
  focus: string[];
  city: string[];
  host: string[];
  topic: string[];
}

/** Private: its owner only. Members: any signed-in member. Link: anyone with the link. */
export type CalendarVisibility = 'PRIVATE' | 'MEMBERS' | 'LINK';

export interface EventCalendar {
  /** The link id: random, never made from the name. */
  uid: string;
  name: string;
  description: string | null;
  filters: CalendarFilters;
  visibility: CalendarVisibility;
  /** Null when the directory does not show the owner (hidden or deleted). */
  owner: { uid: string; name: string; image: string | null } | null;
  isOwner: boolean;
  /** False signed out. For the owner: whether they get notices about it, true until they turn them off (LAB-3751). */
  isFollowed: boolean;
  createdAt: string;
  updatedAt: string;
}

/** `GET /v1/irl/calendars/mine`. */
export interface MyEventCalendars {
  /** Newest first. */
  created: EventCalendar[];
  followed: {
    /** Focus area codes, in FA order. */
    focusAreas: string[];
    /** As first followed, earliest follow first. */
    cities: string[];
    /** Other members' shared calendars, earliest follow first. */
    calendars: EventCalendar[];
  };
}

/** A city or host name and how many visible events have it, past and upcoming. */
export interface EventFacet {
  name: string;
  count: number;
}

/** `GET /v1/irl/events/facets` (LAB-3712): every city and host of a visible event, the most events first. */
export interface EventFacets {
  /** As stored ("new york"): `toDisplayCity` gives the name All Events shows. */
  cities: EventFacet[];
  hosts: EventFacet[];
}

/** `POST /v1/irl/calendars`. */
export interface CreateEventCalendarBody {
  name: string;
  description?: string | null;
  filters: CalendarFilters;
  visibility?: CalendarVisibility;
}

/** `PATCH /v1/irl/calendars/:uid`: any of the fields; `filters` replaces all four lists; `description: null` clears it. */
export type UpdateEventCalendarBody = Partial<{
  name: string;
  description: string | null;
  filters: CalendarFilters;
  visibility: CalendarVisibility;
}>;

/** What a member follows here. Focus area: its code; city: as All Events shows it; calendar: its uid. */
export type CalendarFollowType = 'FOCUS_AREA' | 'CITY' | 'EVENT_CALENDAR';

export interface CalendarFollowTarget {
  type: CalendarFollowType;
  value: string;
}

/** Follow and unfollow answer with the state after the call; `value` is the stored one (a city as first followed). */
export interface CalendarFollowResult extends CalendarFollowTarget {
  following: boolean;
}

/** What the backend sends about a member's calendars (LAB-3751): `GET /v1/irl/calendar-notifications`. */
export type CalendarNotifications = {
  /** A notice in the directory about a new, changed or cancelled event. */
  inApp: boolean;
  /** The daily email (LAB-3751): true only while real emails go out, and only with `inApp`. */
  email: boolean;
};

/** The switch as a page knows it: `unknown` when it could not be read, which is not off (LAB-3751). */
export type CalendarNotificationsAnswer = CalendarNotifications | 'unknown';
