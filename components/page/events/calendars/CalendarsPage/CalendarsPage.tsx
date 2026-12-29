'use client';

import clsx from 'clsx';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';

import { useEventCalendarsAnalytics } from '@/analytics/event-calendars.analytics';
import { Button } from '@/components/common/Button';
import { useLoginRedirect } from '@/components/core/login/utils/loginRedirect';
import { LockIcon } from '@/components/icons';
import { CalendarModalHost } from '@/components/page/events/calendars/CalendarModal/CalendarModal';
import page from '@/components/page/events/my-submissions/MySubmissionsPage.module.scss';
import { BackButton } from '@/components/ui/BackButton';
import { cityKeyOf, localIso } from '@/services/events/all-events.filters';
import type { AllEventsItem, AllEventsResult } from '@/services/events/all-events.types';
import { customCalendarHref, focusAreaCalendarHref } from '@/services/events/calendar-routes';
import { useCalendarModalStore } from '@/services/events/calendar-modal.store';
import {
  FOCUS_DESCRIPTIONS,
  NO_FILTERS,
  calendarsEmail,
  calendarsNotify,
  calendarTexts,
  calendarUpcoming,
  visibilityLabel,
} from '@/services/events/calendars';
import { isCalendarsIntroClosed, rememberCalendarsIntroClosed } from '@/services/events/calendars-intro';
import type { CalendarFilters, EventCalendar } from '@/services/events/calendars.types';
import { FOCUS_AREA_CODES, focusAreaName } from '@/services/events/focus-areas';
import { useMyEventCalendars } from '@/services/events/hooks/useEventCalendars';
import { encodeFilterValues } from '@/services/filters';
import { EVENTS_LIST_PATH } from '@/utils/constants';

import { CalendarMark, FocusArt, formatNextDay } from '../calendarArt';
import { useCalendarNotifications } from '../CalendarNotificationsContext';
import { CalendarsIntro } from '../CalendarsIntro/CalendarsIntro';
import { CityTile } from '../CityTile/CityTile';
import { CalendarFollowButton } from '../FollowButton/CalendarFollowButton';
import s from './CalendarsPage.module.scss';

const noopSubscribe = () => () => {};

/** All Events filtered to one city, under its city header: a city has no page of its own. */
export const cityEventsHref = (city: string) => `${EVENTS_LIST_PATH}?city=${encodeFilterValues([city])}`;

const countText = (n: number) => (n ? `${n} upcoming` : 'Nothing upcoming yet');

/**
 * Every city with live or upcoming events (online ones have none), busiest first, then soonest, then by name; the
 * member's profile city leads. Counts are All Events' own filter over the same events.
 */
export function calendarCities(
  items: AllEventsItem[],
  todayIso: string,
  memberCity: string | null | undefined,
): { city: string; count: number; nextDay: string | null; nearYou: boolean }[] {
  const names = new Map<string, string>();
  items.forEach((item) => {
    if (item.city && item.mode !== 'Virtual' && !names.has(item.city.toLowerCase()))
      names.set(item.city.toLowerCase(), item.city);
  });
  const near = cityKeyOf(memberCity);
  return Array.from(names.values())
    .map((city) => ({
      city,
      ...calendarUpcoming(items, { ...NO_FILTERS, city: [city] }, todayIso),
      nearYou: !!near && cityKeyOf(city) === near,
    }))
    .sort(
      (a, b) =>
        Number(b.nearYou) - Number(a.nearYou) ||
        b.count - a.count ||
        (a.nextDay ?? '').localeCompare(b.nextDay ?? '') ||
        a.city.localeCompare(b.city),
    );
}

/**
 * The Calendars page (LAB-3667), `/events/calendars`: the prototype's BrowseFollows (events-page-redesign,
 * 2026-12-14) without Curated. Your calendars (always shown, so Create a calendar is one press away), the four focus
 * areas as cover cards, then every city with upcoming events. Signed out it shows the same; Follow and Create ask to
 * sign in. Counts and next dates are All Events' own, over the same live and upcoming events.
 */
export function CalendarsPage({
  result,
  signedIn,
  memberCity,
  serverTodayIso,
}: {
  result: AllEventsResult;
  signedIn: boolean;
  /** The member's profile city, first among the cities as Near you; null or undefined for none. */
  memberCity: string | null | undefined;
  /** The server's day, so the first render matches the HTML. */
  serverTodayIso: string;
}) {
  const analytics = useEventCalendarsAnalytics();
  const goToLogin = useLoginRedirect();
  const openCreate = useCalendarModalStore((state) => state.openCreate);
  const { data: mine } = useMyEventCalendars(signedIn);
  const todayIso = useSyncExternalStore(
    noopSubscribe,
    () => localIso(new Date()),
    () => serverTodayIso,
  );
  const items = useMemo(() => (result.ok ? result.items : []), [result]);
  const upcoming = (f: CalendarFilters) => calendarUpcoming(items, f, todayIso);

  const notifications = useCalendarNotifications();
  const texts = calendarTexts(notifications);
  // The server can't know, so its HTML has the line and not the intro: a member who closed it never sees it flash.
  const closedBefore = useSyncExternalStore(noopSubscribe, isCalendarsIntroClosed, () => true);
  const [closedNow, setClosedNow] = useState(false);
  const introOpen = calendarsNotify(notifications) && !closedBefore && !closedNow;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const closeIntro = () => {
    rememberCalendarsIntroClosed();
    setClosedNow(true);
    // The pressed button goes with the card, so the focus goes to the page's title.
    titleRef.current?.focus({ preventScroll: true });
  };

  const viewed = useRef(false);
  useEffect(() => {
    if (viewed.current) return;
    viewed.current = true;
    analytics.onCalendarsPageViewed({ signed_in: signedIn });
    // Once per visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const create = () => {
    if (!signedIn) {
      goToLogin();
      return;
    }
    openCreate(NO_FILTERS, 'calendars-page');
  };

  const created = mine?.created ?? [];
  const followedCalendars = mine?.followed.calendars ?? [];
  const followedAreas = mine?.followed.focusAreas ?? [];
  const followedCities = mine?.followed.cities ?? [];
  const yoursCount = created.length + followedCalendars.length + followedAreas.length + followedCities.length;
  const cities = useMemo(() => calendarCities(items, todayIso, memberCity), [items, todayIso, memberCity]);

  /** "12 upcoming · next Jan 14", or "Nothing upcoming yet". */
  const metaOf = ({ count, nextDay }: { count: number; nextDay: string | null }) =>
    count ? `${count} upcoming${nextDay ? ` · next ${formatNextDay(nextDay)}` : ''}` : 'Nothing upcoming yet';

  /** A compact cell (Luma's city grid): mark, name over meta, an action. */
  const cell = (key: string, href: string, name: string, mark: ReactNode, meta: ReactNode, action: ReactNode) => (
    <li key={key} className={s.cell}>
      <Link href={href} className={s.cellLink} title={name}>
        <span className={s.mark} aria-hidden>
          {mark}
        </span>
        <span className={s.text}>
          <span className={s.name}>{name}</span>
          <span className={s.meta}>{meta}</span>
        </span>
      </Link>
      {action}
    </li>
  );

  const following = (calendar: EventCalendar) => (
    <CalendarFollowButton
      target={{ type: 'EVENT_CALENDAR', value: calendar.uid }}
      calendar={calendar}
      name={calendar.name}
      signedIn={signedIn}
      size="xs"
      secondary
      source="calendars-page"
    />
  );

  return (
    <div className={clsx(page.page, s.pageGlow)}>
      <div className={page.container}>
        <BackButton to={EVENTS_LIST_PATH} forceTo className={page.back} />
        <header className={s.header}>
          <h1 ref={titleRef} tabIndex={-1} className={clsx(page.title, s.title)}>
            Calendars
          </h1>
          {/* The intro says this sentence, so the line shows only without it. */}
          {!introOpen && <p className={s.lede}>{texts.page}</p>}
        </header>
        {introOpen && <CalendarsIntro email={calendarsEmail(notifications)} onClose={closeIntro} />}

        {/* Always shown, so Create a calendar is always one press away. */}
        <section className={s.section} aria-labelledby="cal-yours">
          <div className={s.headingRow}>
            <h2 id="cal-yours" className={s.heading}>
              Your calendars {yoursCount > 0 && <span className={s.headingCount}>{yoursCount}</span>}
            </h2>
            <Button style="border" variant="primary" size="s" onClick={create}>
              <PlusGlyph />
              Create a calendar
            </Button>
          </div>
          {yoursCount === 0 ? (
            // No button of its own: Create a calendar is in the heading row, every Subscribe in the sections below.
            <div className={s.empty} data-testid="your-calendars-empty">
              <span className={s.emptyIcon} aria-hidden>
                <CalendarGlyph />
              </span>
              <p className={s.emptyTitle}>{texts.empty.title}</p>
              <p className={s.emptyText}>{texts.empty.text}</p>
            </div>
          ) : (
            <ul className={s.grid} data-testid="your-calendars">
              {created.map((c) =>
                cell(
                  `m-${c.uid}`,
                  customCalendarHref(c.uid),
                  c.name,
                  <CalendarMark seed={c.uid} filters={c.filters} className={s.art} />,
                  <>
                    <span className={s.visibility}>
                      {c.visibility === 'PRIVATE' && <LockIcon width={12} height={12} aria-hidden />}
                      {visibilityLabel(c.visibility)}
                    </span>{' '}
                    · {countText(upcoming(c.filters).count)}
                  </>,
                  // Its owner is told about its events, so not when there is nothing to turn off (LAB-3751).
                  notifications === 'unknown' || notifications.inApp ? following(c) : null,
                ),
              )}
              {followedCalendars.map((c) =>
                cell(
                  `c-${c.uid}`,
                  customCalendarHref(c.uid),
                  c.name,
                  <CalendarMark seed={c.uid} filters={c.filters} className={s.art} />,
                  countText(upcoming(c.filters).count),
                  following(c),
                ),
              )}
              {followedAreas.map((code) =>
                cell(
                  `f-${code}`,
                  focusAreaCalendarHref(code),
                  focusAreaName(code),
                  <FocusArt code={code} className={s.art} />,
                  countText(upcoming({ ...NO_FILTERS, focus: [code] }).count),
                  <CalendarFollowButton
                    target={{ type: 'FOCUS_AREA', value: code }}
                    name={focusAreaName(code)}
                    signedIn={signedIn}
                    size="xs"
                    secondary
                    source="calendars-page"
                  />,
                ),
              )}
              {followedCities.map((city) =>
                cell(
                  `f-${city}`,
                  cityEventsHref(city),
                  city,
                  <CityTile city={city} size={40} className={s.art} />,
                  countText(upcoming({ ...NO_FILTERS, city: [city] }).count),
                  <CalendarFollowButton
                    target={{ type: 'CITY', value: city }}
                    name={city}
                    signedIn={signedIn}
                    size="xs"
                    secondary
                    source="calendars-page"
                  />,
                ),
              )}
            </ul>
          )}
        </section>

        {/* Focus areas as cover cards (Behance's topic picker, Lukas's mock), each with its definition. */}
        <section className={s.section} aria-labelledby="cal-focus">
          <h2 id="cal-focus" className={s.heading}>
            Focus areas
          </h2>
          <ul className={s.cards}>
            {FOCUS_AREA_CODES.map((code) => (
              <li key={code} className={s.card} data-testid="focus-area-card">
                <Link href={focusAreaCalendarHref(code)} className={s.cardLink}>
                  <span className={s.cover} aria-hidden>
                    <FocusArt code={code} className={s.art} />
                  </span>
                  <span className={s.cardBody}>
                    <span className={s.cardName}>{focusAreaName(code)}</span>
                    <span className={s.description}>{FOCUS_DESCRIPTIONS[code]}</span>
                    <span className={s.meta}>{metaOf(upcoming({ ...NO_FILTERS, focus: [code] }))}</span>
                  </span>
                </Link>
                <div className={s.cardFoot}>
                  <CalendarFollowButton
                    target={{ type: 'FOCUS_AREA', value: code }}
                    name={focusAreaName(code)}
                    signedIn={signedIn}
                    size="s"
                    secondary
                    source="calendars-page"
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className={s.section} aria-labelledby="cal-cities">
          <h2 id="cal-cities" className={s.heading}>
            Cities
          </h2>
          <ul className={s.grid} data-testid="calendar-cities">
            {cities.map((c) =>
              cell(
                c.city,
                cityEventsHref(c.city),
                c.city,
                <CityTile city={c.city} size={40} className={s.art} />,
                <>
                  {c.nearYou && <span className={s.note}>Near you · </span>}
                  {countText(c.count)}
                </>,
                <CalendarFollowButton
                  target={{ type: 'CITY', value: c.city }}
                  name={c.city}
                  signedIn={signedIn}
                  size="xs"
                  secondary
                  source="calendars-page"
                />,
              ),
            )}
          </ul>
        </section>
      </div>
      {/* "Create a calendar" opens LAB-3666's calendar modal; its count is over the same events as the page's. */}
      <CalendarModalHost items={items} todayIso={todayIso} />
    </div>
  );
}

/** The empty state's 32px line icon (the prototype's). */
const CalendarGlyph = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden>
    <rect x="5" y="7" width="22" height="20" rx="2" stroke="currentColor" strokeWidth="1.5" />
    <path d="M5 13h22" stroke="currentColor" strokeWidth="1.5" />
    <path d="M11 4.5v5M21 4.5v5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M11 18.5h4M11 22.5h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Submit a Deal's bare plus (no circle), as on Submit an event. */
const PlusGlyph = () => (
  <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden className={s.plus}>
    <path d="M9 3.75V14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M3.75 9H14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);
