import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { CalendarNotificationsProvider } from '@/components/page/events/calendars/CalendarNotificationsContext';
import { CalendarPage } from '@/components/page/events/calendars/CalendarPage/CalendarPage';
import { CalendarSignIn } from '@/components/page/events/calendars/CalendarPage/CalendarSignIn';
import { WHEN_PARAM, WHEN_PAST, localIso } from '@/services/events/all-events.filters';
import { getAllEventsPageEvents } from '@/services/events/all-events.service';
import { readCalendarNotifications } from '@/services/events/calendar-notifications.server';
import { customCalendarMetadata } from '@/services/events/calendar-metadata';
import { readEventCalendar } from '@/services/events/calendars.server';
import { SHOW_EVENT_CALENDARS } from '@/utils/events-page';
import { getCookiesFromHeaders } from '@/utils/next-helpers';

type Props = {
  params: Promise<{ uid: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** The viewer's token, or null signed out: a Private or Members calendar depends on who asks. */
async function viewer() {
  const { userInfo, authToken } = await getCookiesFromHeaders();
  const viewerUid: string | null = userInfo?.uid ?? null;
  const token: string | null = viewerUid && authToken ? authToken : null;
  return { viewerUid, token };
}

/**
 * `/events/calendars/<uid>` (LAB-3667): a member's custom calendar, as the calendars API lets this viewer see it.
 * Private and not theirs, or unknown: not found. Members-only and signed out: the sign-in state, with nothing of the
 * calendar on it.
 */
export default async function Page({ params, searchParams }: Props) {
  if (!SHOW_EVENT_CALENDARS) notFound();
  const { uid } = await params;
  const { viewerUid, token } = await viewer();
  const read = await readEventCalendar(uid, token);
  if (read.kind === 'not-found') notFound();
  if (read.kind === 'sign-in') return <CalendarSignIn />;
  if (read.kind === 'error') throw new Error(`Calendars API responded with ${read.status}`);

  const [query, result, notifications] = await Promise.all([
    searchParams,
    getAllEventsPageEvents(),
    readCalendarNotifications(),
  ]);
  const now = new Date();
  return (
    <CalendarNotificationsProvider value={notifications}>
      <CalendarPage
        subject={{ type: 'custom', calendar: read.calendar }}
        result={result}
        signedIn={!!token}
        viewerUid={viewerUid}
        serverNow={now.getTime()}
        serverTodayIso={localIso(now)}
        initialPast={query[WHEN_PARAM] === WHEN_PAST}
      />
    </CalendarNotificationsProvider>
  );
}

/** Never indexed; named only when the calendar is open to anyone with the link (`customCalendarMetadata`). */
export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  if (!SHOW_EVENT_CALENDARS) return {};
  const { uid } = await params;
  const { token } = await viewer();
  return customCalendarMetadata(uid, await readEventCalendar(uid, token));
}
