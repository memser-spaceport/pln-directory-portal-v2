import { useQuery } from '@tanstack/react-query';
import { customFetch } from '@/utils/fetch-wrapper';
import { MembersQueryKeys } from '@/services/members/constants';

/** How often one calendar emails a member (LAB-3751): Monday's weekly email (the default), each change, or never. */
export type CalendarEmailFrequency = 'WEEKLY' | 'INSTANT' | 'OFF';

/** One calendar the member gets notices from, with its email frequency. Only calendars they can open. */
export interface CalendarEmailRow {
  kind: 'FOCUS_AREA' | 'CITY' | 'EVENT_CALENDAR';
  /** The focus area code, the city or the calendar uid. */
  value: string;
  /** The calendar's name; null when the member may not see it (such a row is not shown). */
  name: string | null;
  /** The member's own calendar. */
  own: boolean;
  frequency: CalendarEmailFrequency;
}

/**
 * A member's calendar update emails (LAB-3751): the member-wide switch (`calendarUpdateEmailsEnabled`, which the
 * email footer's Unsubscribe turns off and which keeps the per-calendar choices) and each calendar's frequency.
 */
export interface CalendarUpdateEmailsSetting {
  memberUid?: string;
  calendarUpdateEmailsEnabled: boolean;
  calendars: CalendarEmailRow[];
}

/** A change to save: any of the member-wide switch, one frequency for every calendar, or some calendars'. */
export interface CalendarUpdateEmailsChange {
  calendarUpdateEmailsEnabled?: boolean;
  all?: CalendarEmailFrequency;
  calendars?: Pick<CalendarEmailRow, 'kind' | 'value' | 'frequency'>[];
}

export const calendarUpdateEmailsSettingUrl = (uid: string) =>
  `${process.env.DIRECTORY_API_URL}/v1/notification/settings/${uid}/calendar-update-emails`;

export const calendarUpdateEmailsKey = (uid: string | null | undefined) =>
  [MembersQueryKeys.GET_CALENDAR_UPDATE_EMAILS, uid] as const;

async function fetcher(uid: string | null | undefined): Promise<CalendarUpdateEmailsSetting | null> {
  if (!uid) {
    return null;
  }

  const response = await customFetch(calendarUpdateEmailsSettingUrl(uid), { method: 'GET' }, true);

  if (!response?.ok) {
    throw new Error('Failed to fetch calendar update emails setting');
  }

  return await response.json();
}

export function useGetCalendarUpdateEmailsSetting(uid: string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: calendarUpdateEmailsKey(uid),
    queryFn: () => fetcher(uid),
    enabled: enabled && !!uid,
  });
}

/** The setting after a change, as the API will answer it: the optimistic value while the save is out. */
export function applyCalendarEmailsChange(
  setting: CalendarUpdateEmailsSetting,
  change: CalendarUpdateEmailsChange,
): CalendarUpdateEmailsSetting {
  const one = (row: CalendarEmailRow) =>
    change.calendars?.find((c) => c.kind === row.kind && c.value === row.value)?.frequency;
  return {
    ...setting,
    // As the API does: `all` Weekly or As it happens turns event emails back on.
    calendarUpdateEmailsEnabled:
      change.calendarUpdateEmailsEnabled ??
      (change.all === 'WEEKLY' || change.all === 'INSTANT' ? true : setting.calendarUpdateEmailsEnabled),
    calendars: setting.calendars.map((row) => ({ ...row, frequency: one(row) ?? change.all ?? row.frequency })),
  };
}
