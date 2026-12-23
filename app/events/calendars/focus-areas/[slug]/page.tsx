import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { CalendarNotificationsProvider } from '@/components/page/events/calendars/CalendarNotificationsContext';
import { CalendarPage } from '@/components/page/events/calendars/CalendarPage/CalendarPage';
import { WHEN_PARAM, WHEN_PAST, localIso } from '@/services/events/all-events.filters';
import { getAllEventsPageEvents } from '@/services/events/all-events.service';
import { readCalendarNotifications } from '@/services/events/calendar-notifications.server';
import { focusAreaCalendarMetadata } from '@/services/events/calendar-metadata';
import { focusAreaCodeFromSlug } from '@/services/events/calendar-routes';
import { SHOW_EVENT_CALENDARS } from '@/utils/events-page';
import { getCookiesFromHeaders } from '@/utils/next-helpers';

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** `/events/calendars/focus-areas/<slug>` (LAB-3667): one focus area's calendar, open to everyone. */
export default async function Page({ params, searchParams }: Props) {
  if (!SHOW_EVENT_CALENDARS) notFound();
  const code = focusAreaCodeFromSlug((await params).slug);
  if (!code) notFound();

  const { userInfo, authToken } = await getCookiesFromHeaders();
  const viewerUid: string | null = userInfo?.uid ?? null;
  const [query, result, notifications] = await Promise.all([
    searchParams,
    getAllEventsPageEvents(),
    readCalendarNotifications(),
  ]);
  const now = new Date();

  return (
    <CalendarNotificationsProvider value={notifications}>
      <CalendarPage
        subject={{ type: 'focus', code }}
        result={result}
        signedIn={!!viewerUid && !!authToken}
        viewerUid={viewerUid}
        serverNow={now.getTime()}
        serverTodayIso={localIso(now)}
        initialPast={query[WHEN_PARAM] === WHEN_PAST}
      />
    </CalendarNotificationsProvider>
  );
}

/** Named and described as All Events' pages are, and indexed like them. */
export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  if (!SHOW_EVENT_CALENDARS) return {};
  const code = focusAreaCodeFromSlug((await params).slug);
  return code ? focusAreaCalendarMetadata(code) : {};
}
