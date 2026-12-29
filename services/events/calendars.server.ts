import { cache } from 'react';

import type { EventCalendar } from './calendars.types';

/*
 * One calendar for its page and the page's metadata (LAB-3667), read on the server with the viewer's own token: a
 * Private or Members calendar depends on who asks, so the read is never cached across viewers (`no-store`). React's
 * `cache` only shares it between the page and `generateMetadata` of the same request.
 */

/** What the calendars API answered: the calendar, "no such calendar for you" (404), or "sign in first" (401). */
export type CalendarRead =
  | { kind: 'ok'; calendar: EventCalendar }
  | { kind: 'not-found' }
  | { kind: 'sign-in' }
  | { kind: 'error'; status: number };

/**
 * A calendar uid as the calendars API makes them: 16 random bytes in base64url, 22 characters. Anything else is not a
 * calendar and never reaches the API, so `mine` (the API's own list of the member's calendars) cannot be read as one.
 */
const CALENDAR_UID = /^[A-Za-z0-9_-]{22}$/;

async function read(uid: string, authToken: string | null): Promise<CalendarRead> {
  if (!CALENDAR_UID.test(uid)) return { kind: 'not-found' };
  let response: Response;
  try {
    response = await fetch(`${process.env.DIRECTORY_API_URL}/v1/irl/calendars/${encodeURIComponent(uid)}`, {
      cache: 'no-store',
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
    });
  } catch {
    return { kind: 'error', status: 0 };
  }
  // 404: unknown, or Private and not the viewer's. 401: Members, signed out. Neither carries the name.
  if (response.status === 404) return { kind: 'not-found' };
  if (response.status === 401) return { kind: 'sign-in' };
  if (!response.ok) return { kind: 'error', status: response.status };
  return { kind: 'ok', calendar: (await response.json()) as EventCalendar };
}

/** The calendar as this viewer may see it; `authToken` null signed out. */
export const readEventCalendar = cache(read);
