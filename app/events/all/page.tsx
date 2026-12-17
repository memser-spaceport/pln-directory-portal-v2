import React from 'react';
import { getCookiesFromHeaders } from '@/utils/next-helpers';
import ScheduleSection from '@/components/page/events/schedule-section';
import { AllEventsPage } from '@/components/page/events/all-events/AllEventsPage';
import { getAllEventsPageEvents, getMemberProfileCity } from '@/services/events/all-events.service';
import { toContributorCounts } from '@/services/events/contributors';
import { getEventContributors } from '@/services/events/contributors.service';
import { localIso, pastLandingQuery } from '@/services/events/all-events.filters';
import { EVENTS_LIST_PATH } from '@/utils/constants';
import { SHOW_EVENT_DRAWER } from '@/utils/event-drawer';
import { SHOW_EVENTS_PAGE_V2 } from '@/utils/events-page';
import { EVENTS_LOCAL_SUBMIT, EVENTS_SUBMIT_PATH } from '@/utils/events-submit';
import { getSubmitEventUrl } from '@/utils/irl-submit-url';
import { listingPageMetadata } from '@/utils/seo';

import s from './page.module.css';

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
  const [query, result, memberCity, contributors] = await Promise.all([
    searchParams,
    getAllEventsPageEvents(),
    signedIn ? getMemberProfileCity(viewerUid as string, authToken) : Promise.resolve(undefined),
    // The lede's "run by N teams and N people" (LAB-3654): the tiles' cached copy, public, so the same for everyone.
    // A failure only drops the counts from the sentence, never the page.
    getEventContributors()
      .then(toContributorCounts)
      .catch((error) => {
        console.error('[events] contributors failed to load for the lede', error);
        return null;
      }),
  ]);

  const now = new Date();
  return (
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
  );
}

export const metadata = listingPageMetadata({
  title: 'Events | Protocol Labs Directory',
  description:
    'Upcoming Protocol Labs network events: join IRL gatherings, conferences and meetups, and connect with teams across the ecosystem.',
  // Its own address: `/events` only redirects here, so naming it as canonical pointed Google at a redirect (LAB-2924).
  path: EVENTS_LIST_PATH,
});
