import type { CalendarNotifications } from './calendars.types';

/*
 * The backend's switch for calendar notifications (LAB-3751), read on the server where the calendars show: the same for
 * everyone, so no token. The pages promise notices by it (LAB-3705), so anything but a proper answer is off.
 */

const OFF: CalendarNotifications = { inApp: false, email: false };

/** How long a page waits for the switch before it renders with it off. */
const TIMEOUT_MS = 1000;

export async function readCalendarNotifications(): Promise<CalendarNotifications> {
  try {
    const response = await fetch(`${process.env.DIRECTORY_API_URL}/v1/irl/calendar-notifications`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // A backend without the route: off, and nothing to log.
    if (response.status === 404) return OFF;
    if (!response.ok) throw new Error(`Calendar notifications API responded with ${response.status}`);
    const body: Partial<CalendarNotifications> | null = await response.json();
    if (typeof body?.inApp !== 'boolean' || typeof body.email !== 'boolean') {
      throw new Error('Calendar notifications API sent an unexpected body');
    }
    return { inApp: body.inApp, email: body.email };
  } catch (error) {
    console.error('[events] calendar notifications switch failed to load; it counts as off', error);
    return OFF;
  }
}
