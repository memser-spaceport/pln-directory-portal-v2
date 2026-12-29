import { fetchCalendarNotifications } from './calendar-notifications.service';
import type { CalendarNotificationsAnswer } from './calendars.types';

/**
 * How long a page waits for the switch. A read on a new connection takes about four round trips: 0.6 s at the median
 * from Europe to the API in us-west-1, less from Vercel's iad1. The rest leaves room for one lost packet (sent again
 * after 1 s). It costs time only when the API hangs: a page never waits longer than the answer takes.
 */
const TIMEOUT_MS = 1500;

/** The switch as the server read it for this page: a failed, late or malformed answer is unknown, never off. */
export async function readCalendarNotifications(): Promise<CalendarNotificationsAnswer> {
  const controller = new AbortController();
  // `setImmediate` reads the sockets once more before giving up: after a long render the timer runs ahead of an answer
  // that arrived in the meantime (as in profile-suggestions.service.ts).
  const timer = setTimeout(() => setImmediate(() => controller.abort()), TIMEOUT_MS);
  try {
    return await fetchCalendarNotifications(controller.signal);
  } catch (error) {
    console.error('[events] calendar notifications switch failed to load; the page shows neutral texts', error);
    return 'unknown';
  } finally {
    clearTimeout(timer);
  }
}
