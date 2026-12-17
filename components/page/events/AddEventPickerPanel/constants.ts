import type { UpcomingEventsParams } from '@/services/events/hooks/useUpcomingEvents';

/** What the list asks for: the next year of events, soonest first, as many as the API gives at once. */
export const ADD_EVENT_PICKER_QUERY: UpcomingEventsParams = { days: 365, limit: 50, sort: 'soonest' };

export const DEFAULT_PICKER_TITLE = "Add an event you're going to";

export const DEFAULT_ALL_ADDED_TEXT = "You're already going to every upcoming event we know of.";

export const LOADING_TEXT = 'Loading…';

export const LOAD_ERROR_TEXT = "We couldn't load upcoming events.";

export const NO_MATCH_TEXT = 'No upcoming events match that search.';
