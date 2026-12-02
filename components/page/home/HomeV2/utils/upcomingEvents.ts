import type { IHomeEvent } from '@/types/home.types';
import { EVENTS_HREF } from '../constants';

/** The rail lists events that start in the next 30 days, at most three, soonest first. */
export const HOME_EVENTS_DAYS = 30;
export const HOME_EVENTS_LIMIT = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The rail's events, trimmed on our side as well: until the backend's `days` / `limit` / `sort=soonest` params are
 * deployed (LAB-3071), the endpoint returns every upcoming event, newest first.
 */
export function selectUpcomingEvents(
  events: IHomeEvent[],
  now: number,
  days: number = HOME_EVENTS_DAYS,
  limit: number = HOME_EVENTS_LIMIT,
): IHomeEvent[] {
  const until = now + days * DAY_MS;
  return events
    .filter((event) => {
      const start = Date.parse(event.startDate);
      return Number.isFinite(start) && start <= until;
    })
    .sort((a, b) => Date.parse(a.startDate) - Date.parse(b.startDate))
    .slice(0, limit);
}

/**
 * The calendar's anchor for an event: pln-events opens an event's details from `/embed/calendar#<slug>`, where the slug
 * is `stringToSlug(event_name)` (pln-events `utils/helper.ts`, used by `service/events.service.ts`), computed on every
 * page and never stored. The Directory has only the pln-events id (`slugURL`), which the calendar can't open by, so
 * this is that function, ported as is.
 *
 * Not a guarantee: the slug isn't unique (four dev events are `test-event`, and recurring events repeat theirs), and
 * the calendar opens the first match. A miss shows the calendar with no event open.
 */
export function eventCalendarSlug(name: string): string {
  let str = name.replace(/^\s+|\s+$/g, '').toLowerCase();
  const from = 'àáäâèéëêìíïîòóöôùúüûñç·/_,:;';
  const to = 'aaaaeeeeiiiioooouuuunc------';
  for (let i = 0; i < from.length; i++) {
    str = str.replace(new RegExp(from.charAt(i), 'g'), to.charAt(i));
  }
  return str
    .replace(/[^a-z0-9 -]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

/**
 * The All Events calendar with this event's details open. All Events reads `?embedPath=` into its iframe, and writes it
 * there itself when someone opens an event, so this is the same link a member would share. Without a slug (a name of
 * only emoji, say) it is the plain calendar. A leading or trailing `-` stays: pln-events keeps them too.
 */
export function eventCalendarHref(name: string): string {
  const slug = eventCalendarSlug(name);
  if (!/[a-z0-9]/.test(slug)) return EVENTS_HREF;
  return `${EVENTS_HREF}?embedPath=${encodeURIComponent(`/embed/calendar#${slug}`)}`;
}
