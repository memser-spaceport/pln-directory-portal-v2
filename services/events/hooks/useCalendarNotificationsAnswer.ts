import { useQuery } from '@tanstack/react-query';

import { fetchCalendarNotifications } from '@/services/events/calendar-notifications.service';
import type { CalendarNotificationsAnswer } from '@/services/events/calendars.types';
import { EventsQueryKeys } from '@/services/events/constants';

/**
 * The calendar notifications switch for this page (LAB-3751): what the server read, or, only when that is unknown, one
 * read from the browser. It stays unknown when that fails too: no retry, no refetch, and nothing kept for the next page.
 */
export function useCalendarNotificationsAnswer(fromServer: CalendarNotificationsAnswer): CalendarNotificationsAnswer {
  const { data } = useQuery({
    queryKey: [EventsQueryKeys.CALENDAR_NOTIFICATIONS],
    queryFn: ({ signal }) => fetchCalendarNotifications(signal),
    enabled: fromServer === 'unknown',
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  return fromServer === 'unknown' ? (data ?? 'unknown') : fromServer;
}
