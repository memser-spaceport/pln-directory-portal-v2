import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import { fetchCalendarNotifications } from '@/services/events/calendar-notifications.service';
import type { CalendarNotifications, CalendarNotificationsAnswer } from '@/services/events/calendars.types';
import { EventsQueryKeys } from '@/services/events/constants';

/**
 * The calendar notifications switch for this page (LAB-3751): what the server read, or, only when that is unknown, one
 * read from the browser. It stays unknown when that fails too: no retry, no refetch, and nothing kept for the next page.
 * A refresh whose server read fails keeps the last known answer, and the server's wins over what the browser read.
 */
export function useCalendarNotificationsAnswer(fromServer: CalendarNotificationsAnswer): CalendarNotificationsAnswer {
  const [known, setKnown] = useState<CalendarNotifications | null>(fromServer === 'unknown' ? null : fromServer);
  if (fromServer !== 'unknown' && fromServer !== known) setKnown(fromServer);

  const { data } = useQuery({
    queryKey: [EventsQueryKeys.CALENDAR_NOTIFICATIONS],
    queryFn: ({ signal }) => fetchCalendarNotifications(signal),
    enabled: fromServer === 'unknown' && !known,
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  if (fromServer !== 'unknown') return fromServer;
  return known ?? data ?? 'unknown';
}
