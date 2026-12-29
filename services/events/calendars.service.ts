import { customFetch } from '@/utils/fetch-wrapper';

import type {
  CalendarFollowResult,
  CalendarFollowTarget,
  CreateEventCalendarBody,
  EventCalendar,
  EventFacet,
  EventFacets,
  MyEventCalendars,
  UpdateEventCalendarBody,
} from './calendars.types';

/*
 * The calendars API (LAB-3664). Writes and "mine" need the member's token (`customFetch` renews it); one calendar is read
 * with the token when there is one, since a Private or Members calendar depends on who asks. POST and PATCH must send
 * `Content-Type: application/json` exactly (415 otherwise).
 */

const base = () => `${process.env.DIRECTORY_API_URL}/v1/irl`;
const JSON_HEADERS = { 'Content-Type': 'application/json' };

/** A failed call: the HTTP status, and the API's one-line message when it sent one (a 400 names every problem). */
export class CalendarApiError extends Error {
  readonly status: number;
  /** The API's own message, for the modal; null when the body had none. */
  readonly apiMessage: string | null;

  constructor(status: number, apiMessage: string | null) {
    super(apiMessage ?? `Calendars API responded with ${status}`);
    this.name = 'CalendarApiError';
    this.status = status;
    this.apiMessage = apiMessage;
  }
}

/** The body's `message` as one line: Nest sends a string, or a list of strings. */
async function readMessage(response: Response): Promise<string | null> {
  try {
    const body = await response.json();
    const message: unknown = body?.message;
    if (typeof message === 'string' && message.trim()) return message.trim();
    if (Array.isArray(message)) {
      const parts = message.filter((m): m is string => typeof m === 'string' && !!m.trim());
      return parts.length ? parts.join('; ') : null;
    }
  } catch {
    // Not JSON.
  }
  return null;
}

async function send<T>(url: string, init: RequestInit, withToken = true): Promise<T> {
  const response: Response | undefined = await customFetch(url, { cache: 'no-store', ...init }, withToken);
  if (!response) throw new CalendarApiError(0, null);
  if (!response.ok) throw new CalendarApiError(response.status, await readMessage(response));
  return (await response.json()) as T;
}

/** The signed-in member's calendars and follows. Callers gate on a signed-in member, so `customFetch` can't loop. */
export function getMyEventCalendars(): Promise<MyEventCalendars> {
  return send<MyEventCalendars>(`${base()}/calendars/mine`, { method: 'GET' });
}

/** One calendar. 404: unknown, or Private and not yours; 401: Members and signed out. */
export function getEventCalendar(uid: string, { signedIn }: { signedIn: boolean }): Promise<EventCalendar> {
  return send<EventCalendar>(`${base()}/calendars/${encodeURIComponent(uid)}`, { method: 'GET' }, signedIn);
}

/** One list of the facets answer: names with a count; anything else in it is dropped. Null when it is not a list. */
function toFacets(value: unknown): EventFacet[] | null {
  if (!Array.isArray(value)) return null;
  return value.flatMap((entry) => {
    const { name, count } = (entry ?? {}) as Record<string, unknown>;
    return typeof name === 'string' && name.trim() && typeof count === 'number' ? [{ name: name.trim(), count }] : [];
  });
}

/**
 * Every city and host of a visible event, past ones too (LAB-3712). Needs a signed-in member. A backend without the
 * endpoint reads "facets" as an event's uid and answers 404; an answer without both lists is a failure too.
 */
export async function getEventFacets(): Promise<EventFacets> {
  const body = await send<Partial<Record<keyof EventFacets, unknown>> | null>(`${base()}/events/facets`, {
    method: 'GET',
  });
  const cities = toFacets(body?.cities);
  const hosts = toFacets(body?.hosts);
  if (!cities || !hosts) throw new CalendarApiError(200, null);
  return { cities, hosts };
}

export function createEventCalendar(body: CreateEventCalendarBody): Promise<EventCalendar> {
  return send<EventCalendar>(`${base()}/calendars`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(body),
  });
}

/** The owner's edit; anyone else gets 404. */
export function updateEventCalendar(uid: string, body: UpdateEventCalendarBody): Promise<EventCalendar> {
  return send<EventCalendar>(`${base()}/calendars/${encodeURIComponent(uid)}`, {
    method: 'PATCH',
    headers: JSON_HEADERS,
    body: JSON.stringify(body),
  });
}

/** Deletes the owner's calendar and every follow of it; anyone else gets 404. */
export function deleteEventCalendar(uid: string): Promise<{ uid: string; deleted: true }> {
  return send(`${base()}/calendars/${encodeURIComponent(uid)}`, { method: 'DELETE' });
}

/** Following twice changes nothing. Your own calendar: turns its notices back on (LAB-3751). */
export function followCalendarTarget(target: CalendarFollowTarget): Promise<CalendarFollowResult> {
  return send<CalendarFollowResult>(`${base()}/calendar-follows`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({ type: target.type, value: target.value }),
  });
}

/** Unfollowing what you do not follow changes nothing (never a 404). Your own calendar: turns its notices off. */
export function unfollowCalendarTarget(target: CalendarFollowTarget): Promise<CalendarFollowResult> {
  const query = new URLSearchParams({ type: target.type, value: target.value });
  return send<CalendarFollowResult>(`${base()}/calendar-follows?${query.toString()}`, { method: 'DELETE' });
}
