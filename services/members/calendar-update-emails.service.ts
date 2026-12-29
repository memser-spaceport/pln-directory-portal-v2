import type { CalendarEmailFrequency } from '@/services/members/hooks/useGetCalendarUpdateEmailsSetting';

/**
 * The links in a calendar update email (LAB-3751): "Unsubscribe from <calendar>" (one calendar) and the footer's
 * Unsubscribe (all event emails). The token is the credential, so the calls are PUBLIC and skip `customFetch`, which
 * reloads the page without a session. `read` changes nothing, so a mail scanner opening the link is safe; only a press
 * calls `stop` or `resume`.
 */
export type CalendarEmailsLinkAction = 'read' | 'stop' | 'resume';

export interface CalendarEmailsLink {
  /** For "… to <email>"; '' when the API has none. */
  email: string;
  scope: 'calendar' | 'all';
  /** Null when the member may no longer see the calendar: the page says "this calendar". */
  calendarName: string | null;
  calendarUpdateEmailsEnabled: boolean;
  /** The calendar's own frequency (scope `calendar`); null for `all`, and for a calendar the member no longer follows. */
  frequency: CalendarEmailFrequency | null;
}

export type CalendarEmailsLinkResult =
  | { ok: true; link: CalendarEmailsLink }
  /** `invalid`: refused token or gone member (400, 401, 404); trying again can't help. */
  | { ok: false; reason: 'invalid' | 'failed' };

const INVALID_STATUSES = [400, 401, 404];

export async function calendarEmailsLink(
  action: CalendarEmailsLinkAction,
  token: string,
): Promise<CalendarEmailsLinkResult> {
  try {
    const response = await fetch(`${process.env.DIRECTORY_API_URL}/v1/calendar-update-emails/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
      cache: 'no-store',
    });

    if (!response.ok) {
      return { ok: false, reason: INVALID_STATUSES.includes(response.status) ? 'invalid' : 'failed' };
    }

    const body = await response.json().catch(() => null);
    if (body?.scope !== 'calendar' && body?.scope !== 'all') return { ok: false, reason: 'failed' };

    return {
      ok: true,
      link: {
        email: typeof body.email === 'string' ? body.email : '',
        scope: body.scope,
        calendarName: typeof body.calendarName === 'string' && body.calendarName ? body.calendarName : null,
        calendarUpdateEmailsEnabled: body.calendarUpdateEmailsEnabled !== false,
        frequency: body.scope === 'calendar' ? (body.frequency ?? null) : null,
      },
    };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}
