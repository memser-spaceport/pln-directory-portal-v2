import { useQuery } from '@tanstack/react-query';
import { customFetch } from '@/utils/fetch-wrapper';
import { MembersQueryKeys } from '@/services/members/constants';

/**
 * A member's daily calendar update email setting (LAB-3751): one email a day about events added, moved or removed in
 * the calendars they subscribe to. `true` (the default) means "send it".
 */
export interface CalendarUpdateEmailsSetting {
  memberUid?: string;
  calendarUpdateEmailsEnabled: boolean;
}

export const calendarUpdateEmailsSettingUrl = (uid: string) =>
  `${process.env.DIRECTORY_API_URL}/v1/notification/settings/${uid}/calendar-update-emails`;

async function fetcher(uid: string | undefined): Promise<CalendarUpdateEmailsSetting | null> {
  if (!uid) {
    return null;
  }

  const response = await customFetch(calendarUpdateEmailsSettingUrl(uid), { method: 'GET' }, true);

  if (!response?.ok) {
    throw new Error('Failed to fetch calendar update emails setting');
  }

  return await response.json();
}

export function useGetCalendarUpdateEmailsSetting(uid: string | undefined) {
  return useQuery({
    queryKey: [MembersQueryKeys.GET_CALENDAR_UPDATE_EMAILS, uid],
    queryFn: () => fetcher(uid),
    enabled: !!uid,
  });
}
