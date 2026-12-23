import type { Metadata } from 'next';

import { listingPageMetadata } from '@/utils/seo';

import { EVENT_CALENDARS_PATH, customCalendarHref, focusAreaCalendarHref } from './calendar-routes';
import { FOCUS_DESCRIPTIONS, calendarNameIsPublic, filtersSummary } from './calendars';
import type { CalendarRead } from './calendars.server';
import { focusAreaName } from './focus-areas';

/*
 * The calendars pages' metadata (LAB-3667). A custom calendar names itself in the title, description and share cards
 * only when it is open to anyone with the link: a Private or Members calendar never does, for anyone, its owner
 * included (crawlers and link previews are signed out, and one rule is simpler to trust). Custom calendars are never
 * indexed; the Calendars page and the focus area pages follow All Events.
 */

const SITE = 'Protocol Labs Directory';

export const calendarsPageMetadata = (): Metadata =>
  listingPageMetadata({
    title: `Calendars | Events | ${SITE}`,
    description: 'Subscribe to Protocol Labs network events by focus area or city, or make your own calendar.',
    path: EVENT_CALENDARS_PATH,
  });

export const focusAreaCalendarMetadata = (code: string): Metadata =>
  listingPageMetadata({
    title: `${focusAreaName(code)} | Events | ${SITE}`,
    description: FOCUS_DESCRIPTIONS[code],
    path: focusAreaCalendarHref(code),
  });

/** What a calendar that keeps its name to itself shows. */
const UNNAMED = {
  title: `Calendar | Events | ${SITE}`,
  description: 'Protocol Labs network events, in a calendar on the Protocol Labs Directory.',
};

export function customCalendarMetadata(uid: string, read: CalendarRead): Metadata {
  const named = read.kind === 'ok' && calendarNameIsPublic(read.calendar) ? read.calendar : null;
  const title = named ? `${named.name} | Events | ${SITE}` : UNNAMED.title;
  const description = named
    ? named.description?.trim() || filtersSummary(named.filters) || UNNAMED.description
    : UNNAMED.description;
  // A full set of share cards (Next merges `openGraph` shallowly), never indexed.
  return {
    ...listingPageMetadata({ title, description, path: customCalendarHref(uid) }),
    robots: { index: false, follow: false },
  };
}
