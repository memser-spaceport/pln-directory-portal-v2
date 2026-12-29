import type { CalendarNotifications } from './calendars.types';

/**
 * The backend's switch for calendar notifications (LAB-3751), the same for everyone, so no token. Throws on anything but
 * a proper answer: only the backend can say that calendars do not notify, and a failed read says nothing.
 */
export async function fetchCalendarNotifications(signal?: AbortSignal): Promise<CalendarNotifications> {
  const response = await fetch(`${process.env.DIRECTORY_API_URL}/v1/irl/calendar-notifications`, {
    cache: 'no-store',
    signal,
  });
  // A backend without the route sends no notices either: a known off.
  if (response.status === 404) return { inApp: false, email: false };
  if (!response.ok) throw new Error(`Calendar notifications API responded with ${response.status}`);
  const body: Partial<CalendarNotifications> | null = await response.json();
  if (typeof body?.inApp !== 'boolean' || typeof body.email !== 'boolean') {
    throw new Error('Calendar notifications API sent an unexpected body');
  }
  return { inApp: body.inApp, email: body.email };
}
