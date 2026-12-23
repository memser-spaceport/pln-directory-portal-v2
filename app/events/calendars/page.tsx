import { notFound } from 'next/navigation';

import { CalendarNotificationsProvider } from '@/components/page/events/calendars/CalendarNotificationsContext';
import { CalendarsPage } from '@/components/page/events/calendars/CalendarsPage/CalendarsPage';
import { localIso } from '@/services/events/all-events.filters';
import { getAllEventsPageEvents, getMemberProfileCity } from '@/services/events/all-events.service';
import { readCalendarNotifications } from '@/services/events/calendar-notifications.server';
import { calendarsPageMetadata } from '@/services/events/calendar-metadata';
import { SHOW_EVENT_CALENDARS } from '@/utils/events-page';
import { getCookiesFromHeaders } from '@/utils/next-helpers';

/** `/events/calendars` (LAB-3667): your calendars, the focus areas and the cities. Calendars off: not found. */
export default async function Page() {
  if (!SHOW_EVENT_CALENDARS) notFound();

  const { userInfo, authToken } = await getCookiesFromHeaders();
  const viewerUid: string | null = userInfo?.uid ?? null;
  const signedIn = !!viewerUid && !!authToken;
  const [result, memberCity, notifications] = await Promise.all([
    getAllEventsPageEvents(),
    signedIn ? getMemberProfileCity(viewerUid as string, authToken) : Promise.resolve(undefined),
    readCalendarNotifications(),
  ]);

  return (
    <CalendarNotificationsProvider value={notifications}>
      <CalendarsPage
        result={result}
        signedIn={signedIn}
        memberCity={memberCity}
        serverTodayIso={localIso(new Date())}
      />
    </CalendarNotificationsProvider>
  );
}

export function generateMetadata() {
  return SHOW_EVENT_CALENDARS ? calendarsPageMetadata() : {};
}
