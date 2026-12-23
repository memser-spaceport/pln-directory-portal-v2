import React from 'react';
import { getCookiesFromHeaders } from '@/utils/next-helpers';
import ScheduleSection from '@/components/page/events/schedule-section';
import { AllEventsPage } from '@/components/page/events/all-events/AllEventsPage';
import { CalendarNotificationsProvider } from '@/components/page/events/calendars/CalendarNotificationsContext';
import { getAllEventsPageEvents, getMemberProfileCity } from '@/services/events/all-events.service';
import { readCalendarNotifications } from '@/services/events/calendar-notifications.server';
import { toContributorCounts } from '@/services/events/contributors';
import { getEventContributors } from '@/services/events/contributors.service';
import type { ContributorCounts } from '@/services/events/contributors.types';
import { localIso, pastLandingQuery } from '@/services/events/all-events.filters';
import { EVENTS_LIST_PATH } from '@/utils/constants';
import { SHOW_EVENT_DRAWER } from '@/utils/event-drawer';
import { SHOW_EVENT_CALENDARS, SHOW_EVENTS_PAGE_V2 } from '@/utils/events-page';
import { EVENTS_LOCAL_SUBMIT, EVENTS_SUBMIT_PATH } from '@/utils/events-submit';
import { getSubmitEventUrl } from '@/utils/irl-submit-url';
import { listingPageMetadata } from '@/utils/seo';

import s from './page.module.css';

/** How long the page waits for the lede's counts before it renders the sentence without them (LAB-3654). */
const LEDE_COUNTS_WAIT_MS = 1000;

/**
 * The lede's "run by N teams and N people" (LAB-3654): the tiles' cached copy, public, so the same for everyone. It only
 * decorates the header, so a slow, hung or failing read never holds the page: after LEDE_COUNTS_WAIT_MS, or on any
 * error, the page gets null and the sentence ends after "workshops". The cached read is not cancelled: it keeps
 * running and still fills the `unstable_cache` entry, so the next request has the counts at once.
 */
function readLedeCounts(): Promise<ContributorCounts | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), LEDE_COUNTS_WAIT_MS);
  });
  return Promise.race([getEventContributors().then(toContributorCounts), timeout])
    .catch((error) => {
      console.error('[events] contributors failed to load for the lede', error);
      return null;
    })
    .finally(() => clearTimeout(timer));
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { userInfo, authToken } = await getCookiesFromHeaders();

  // The native page (LAB-3247) needs the event drawer: every event opens it. Either flag off keeps the iframe.
  if (!SHOW_EVENTS_PAGE_V2 || !SHOW_EVENT_DRAWER) {
    return (
      <div id="schedule" className={s.scheduler}>
        <ScheduleSection userInfo={userInfo} />
      </div>
    );
  }

  const viewerUid: string | null = userInfo?.uid ?? null;
  const signedIn = !!viewerUid && !!authToken;
  const [query, result, memberCity, contributors, notifications] = await Promise.all([
    searchParams,
    getAllEventsPageEvents(),
    signedIn ? getMemberProfileCity(viewerUid as string, authToken) : Promise.resolve(undefined),
    readLedeCounts(),
    // Only for the calendars' Subscribe, toast and modal.
    SHOW_EVENT_CALENDARS ? readCalendarNotifications() : Promise.resolve({ inApp: false, email: false }),
  ]);

  const now = new Date();
  return (
    <CalendarNotificationsProvider value={notifications}>
      <AllEventsPage
        result={result}
        signedIn={signedIn}
        viewerUid={viewerUid}
        memberCity={memberCity}
        contributors={contributors}
        serverNow={now.getTime()}
        serverTodayIso={localIso(now)}
        submitHref={EVENTS_LOCAL_SUBMIT ? EVENTS_SUBMIT_PATH : getSubmitEventUrl()}
        submitInApp={EVENTS_LOCAL_SUBMIT}
        initialQuery={pastLandingQuery(query)}
      />
    </CalendarNotificationsProvider>
  );
}

export const metadata = listingPageMetadata({
  title: 'Events | Protocol Labs Directory',
  description:
    'Upcoming Protocol Labs network events: join IRL gatherings, conferences and meetups, and connect with teams across the ecosystem.',
  // Its own address: `/events` only redirects here, so naming it as canonical pointed Google at a redirect (LAB-2924).
  path: EVENTS_LIST_PATH,
});
