export enum EventsQueryKeys {
  GET_UPCOMING_EVENTS = 'GET_UPCOMING_EVENTS',
  /** One event for the event drawer: `[EVENT_DETAIL, eventUid, viewerUid]`. */
  EVENT_DETAIL = 'EVENT_DETAIL',
  /** The strict attendee list of one event: `[EVENT_ATTENDEES, eventUid, search]`. */
  EVENT_ATTENDEES = 'EVENT_ATTENDEES',
  /** The viewer's own guest rows at one gathering: `[MY_GATHERING_PLANS, locationUid, viewerUid]`. */
  MY_GATHERING_PLANS = 'MY_GATHERING_PLANS',
  /** A member profile's events (LAB-3215 endpoint; hook lands with LAB-3217): `[MEMBER_EVENTS, memberUid, viewerUid]`. */
  MEMBER_EVENTS = 'MEMBER_EVENTS',
  /** A team profile's events (LAB-3215 endpoint; hook lands with LAB-3219): `[TEAM_EVENTS, teamUid, viewerUid]`. */
  TEAM_EVENTS = 'TEAM_EVENTS',
  /** The team's members going to one event, for "Who from <team> is going?" (LAB-3488): `[TEAM_EVENT_ATTENDANCE, teamUid, eventUid]`. */
  TEAM_EVENT_ATTENDANCE = 'TEAM_EVENT_ATTENDANCE',
  /** The save of "Who from <team> is going?" (LAB-3488), a mutation key: the dialog stays open while it runs. */
  SAVE_TEAM_EVENT_ATTENDANCE = 'SAVE_TEAM_EVENT_ATTENDANCE',
  /** The viewer's own upcoming event uids, for Home's "Going" marks (LAB-3220): `[MY_UPCOMING_EVENT_UIDS, viewerUid]`. */
  MY_UPCOMING_EVENT_UIDS = 'MY_UPCOMING_EVENT_UIDS',
  /** City positions for the All Events Map (LAB-3321): `[CITY_COORDS]`, the same for everyone. */
  CITY_COORDS = 'CITY_COORDS',
  /** Every ended event, for All Events' Past and Calendar (LAB-3418): `[PAST_EVENTS]`, the same for everyone. */
  PAST_EVENTS = 'PAST_EVENTS',
  /** The ended events the viewer went to, for the "Went" pills (LAB-3418): `[MY_PAST_EVENT_UIDS, viewerUid]`. */
  MY_PAST_EVENT_UIDS = 'MY_PAST_EVENT_UIDS',
  /** The signed-in member's own submissions (My Submissions, the drawer's "Edit"): `[MY_EVENTS, viewerUid]`. */
  MY_EVENTS = 'MY_EVENTS',
  /** One event for the edit page, read with the member's token: `[EVENT_FOR_EDIT, eventUid, viewerUid]`. */
  EVENT_FOR_EDIT = 'EVENT_FOR_EDIT',
  /** Venue suggestions for the submit form: `[EVENT_PLACES, query]`. */
  EVENT_PLACES = 'EVENT_PLACES',
  /** Host and co-host name suggestions for the submit form (LAB-3655): `[EVENT_HOSTS, query]`. */
  EVENT_HOSTS = 'EVENT_HOSTS',
  /** The All Events "Event contributors" tiles (LAB-3646): `[CONTRIBUTORS_SUMMARY]`, the same for everyone. */
  CONTRIBUTORS_SUMMARY = 'CONTRIBUTORS_SUMMARY',
  /** The signed-in member's calendars and follows (LAB-3663): `[MY_EVENT_CALENDARS, viewerUid]`. */
  MY_EVENT_CALENDARS = 'MY_EVENT_CALENDARS',
  /** One calendar, as the viewer may see it (LAB-3663): `[EVENT_CALENDAR, calendarUid, viewerUid]`. */
  EVENT_CALENDAR = 'EVENT_CALENDAR',
  /** Every city and host of a visible event, for the calendar modal's search (LAB-3713): `[EVENT_FACETS]`, the same for everyone. */
  EVENT_FACETS = 'EVENT_FACETS',
  /** The calendar notifications switch, read by the browser only when the server could not (LAB-3751). */
  CALENDAR_NOTIFICATIONS = 'CALENDAR_NOTIFICATIONS',
  /** The mutation key of every calendar write (create, edit, delete, follow, unfollow): "mine" holds while one runs. */
  EVENT_CALENDAR_WRITE = 'EVENT_CALENDAR_WRITE',
}
