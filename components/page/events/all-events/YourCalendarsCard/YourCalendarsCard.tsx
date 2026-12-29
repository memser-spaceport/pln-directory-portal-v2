'use client';

import clsx from 'clsx';
import Link from 'next/link';
import { useId, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';

import { useEventCalendarsAnalytics } from '@/analytics/event-calendars.analytics';
import { buttonClassName } from '@/components/common/Button';
import { useLoginRedirect } from '@/components/core/login/utils/loginRedirect';
import { LockIcon } from '@/components/icons';
import { useCalendarNotifications } from '@/components/page/events/calendars/CalendarNotificationsContext';
import { FollowButton } from '@/components/page/events/calendars/FollowButton/FollowButton';
import { ignoreSecondPress } from '@/components/page/events/calendars/ignoreSecondPress';
import { findRow } from '@/components/page/events/calendars/subscribeMotion/flyToYourCalendars';
import { followKey, useYourCalendarsMotion } from '@/components/page/events/calendars/subscribeMotion/subscribeMotion';
import { useSubscribeToCalendar } from '@/components/page/events/calendars/useCalendarFollow';
import type { AllEventsItem } from '@/services/events/all-events.types';
import { useCalendarModalStore } from '@/services/events/calendar-modal.store';
import { customCalendarHref, EVENT_CALENDARS_PATH, focusAreaCalendarHref } from '@/services/events/calendar-routes';
import { calendarsNotify, calendarTexts, calendarUpcoming, NO_FILTERS } from '@/services/events/calendars';
import type { CalendarFilters, CalendarFollowTarget, EventCalendar } from '@/services/events/calendars.types';
import { FOCUS_AREA_CODES, FOCUS_AREA_COLORS, focusAreaName } from '@/services/events/focus-areas';
import { useMyEventCalendars } from '@/services/events/hooks/useEventCalendars';

import card from '../NearYouCard/NearYouCard.module.scss';
import side from '../SideCards/SideCards.module.scss';
import { PinGlyph } from '../SideCards/SideCards';
import s from './YourCalendarsCard.module.scss';

interface Row {
  key: string;
  kind: 'calendar' | 'focus-area' | 'city';
  label: string;
  count: number;
  marks: ReactNode;
  /** A calendar or a focus area opens its own page; a city filters the list in place. */
  href?: string;
  city?: string;
  locked?: boolean;
}

/** A calendar's marks: each area's dot, then the pin when it has cities; a neutral dot with neither. */
function calendarMarks(f: CalendarFilters) {
  return (
    <>
      {f.focus.map((code) => (
        <span key={code} className={s.dot} style={{ background: FOCUS_AREA_COLORS[code] }} />
      ))}
      {f.city.length > 0 && <PinGlyph />}
      {!f.focus.length && !f.city.length && <span className={s.dot} />}
    </>
  );
}

/** Following's bell, drawn to the side cards' pair rules (14px box, 1.5 stroke, heading ink). It rings on a new one. */
function BellGlyph({ className }: { className?: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden
      className={clsx(side.titleGlyph, className)}
    >
      <path d="M4 11.5V7.5a4 4 0 1 1 8 0v4l1 1H3l1-1Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M6.5 14h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/**
 * "Your calendars" (LAB-3666), the prototype's SidePlaces card (events-page-redesign, 2026-12-14): the calendars the
 * member made (a lock on a Private one), then the focus areas, cities and shared calendars they follow, each with how many
 * live and upcoming events it has, counted by All Events' own filter. A calendar or a focus area opens its page; a city
 * filters this page to it. A new subscription flies in and lights the card up (LAB-3705). "Browse calendars" opens the
 * Calendars page; "Create" is always there (signed out, it asks to sign in).
 *
 * With no calendars, and signed out, it lists the four focus areas, each with Subscribe: on All Events this is the only
 * place to subscribe (LAB-3808, the prototype of 2026-12-29). They go with the first calendar.
 */
export function YourCalendarsCard({
  signedIn,
  liveItems,
  todayIso,
  cities,
  onPickCity,
}: {
  signedIn: boolean;
  /** Every live and upcoming event the page has: the counts are over these. */
  liveItems: AllEventsItem[];
  todayIso: string;
  /** The City filter now, for the row the page is filtered to. */
  cities: string[];
  onPickCity: (city: string) => void;
}) {
  // The card renders twice (side column, and above the list below 1200px): ids must differ.
  const id = useId();
  const goToLogin = useLoginRedirect();
  const analytics = useEventCalendarsAnalytics();
  const openCreate = useCalendarModalStore((state) => state.openCreate);
  const motion = useYourCalendarsMotion();
  // The card's, not a row's: the pressed row goes at the press.
  const subscribe = useSubscribeToCalendar('card');
  const { data: mine, isError } = useMyEventCalendars(signedIn);
  const notifications = useCalendarNotifications();

  const count = (f: CalendarFilters) => calendarUpcoming(liveItems, f, todayIso).count;
  const calendarRow = (c: EventCalendar, locked: boolean): Row => ({
    key: `cal:${c.uid}`,
    kind: 'calendar',
    label: c.name,
    count: count(c.filters),
    marks: calendarMarks(c.filters),
    href: customCalendarHref(c.uid),
    locked,
  });
  const rows: Row[] = mine
    ? [
        ...mine.created.map((c) => calendarRow(c, c.visibility === 'PRIVATE')),
        ...mine.followed.focusAreas.map((code) => ({
          key: `focus:${code}`,
          kind: 'focus-area' as const,
          label: focusAreaName(code),
          count: count({ ...NO_FILTERS, focus: [code] }),
          marks: <span className={s.dot} style={{ background: FOCUS_AREA_COLORS[code] }} />,
          href: focusAreaCalendarHref(code),
        })),
        ...mine.followed.cities.map((city) => ({
          key: `city:${city.toLowerCase()}`,
          kind: 'city' as const,
          label: city,
          count: count({ ...NO_FILTERS, city: [city] }),
          marks: <PinGlyph />,
          city,
        })),
        ...mine.followed.calendars.map((c) => calendarRow(c, false)),
      ]
    : [];
  // A list that loaded once stays, though a later read failed (a refused Subscribe reads it again).
  const failed = isError && !mine;
  const none = !signedIn || (!!mine && rows.length === 0);
  // "No calendars yet" would be a guess when the list failed to load, so that takes the line that doesn't say it.
  const emptyLine = calendarTexts(failed ? 'unknown' : notifications).card;
  const activeCity = cities.length === 1 ? cities[0].toLowerCase() : null;

  const create = () => {
    analytics.onCalendarsCardClicked({ action: 'create' });
    if (!signedIn) {
      goToLogin();
      return;
    }
    openCreate(NO_FILTERS, 'card');
  };

  // The pressed Subscribe goes, so the focus goes to the new row, and back to Subscribe when the API refuses it.
  const cardRef = useRef<HTMLElement>(null);
  const [handoff, setHandoff] = useState<{ target: CalendarFollowTarget; to: 'row' | 'subscribe' } | null>(null);
  const handedOff = useRef<typeof handoff>(null);
  // After every render: the row comes later than the press, and can take the focus only once its chip has landed.
  useLayoutEffect(() => {
    if (!handoff || handedOff.current === handoff || !cardRef.current) return;
    const next =
      handoff.to === 'row'
        ? findRow(cardRef.current, followKey(handoff.target))?.querySelector<HTMLElement>('a')
        : cardRef.current.querySelector<HTMLElement>(`[data-subscribe="${handoff.target.value}"] button`);
    if (!next) return;
    const nowhere = !document.activeElement || document.activeElement === document.body;
    if (nowhere) next.focus({ preventScroll: true });
    if (!nowhere || document.activeElement === next) handedOff.current = handoff;
  });

  const subscribeToArea = (event: MouseEvent<HTMLElement>, code: string) => {
    if (!signedIn) {
      goToLogin();
      return;
    }
    const target = { type: 'FOCUS_AREA', value: code } as const;
    // The list gets shorter under the pointer, and the focus moves to a link: a second press would open that.
    ignoreSecondPress(event);
    setHandoff({ target, to: 'row' });
    subscribe(event, {
      target,
      name: focusAreaName(code),
      onRefused: () => setHandoff({ target, to: 'subscribe' }),
    });
  };

  return (
    <section
      ref={cardRef}
      {...motion.cardProps}
      className={clsx(card.card, motion.cardClassName)}
      aria-labelledby={id}
      data-side-card
    >
      <div className={card.head}>
        <h2 id={id} className={clsx(card.title, side.titleIcon)}>
          <BellGlyph className={motion.bellClassName} />
          Your calendars
        </h2>
        <button type="button" className={s.create} onClick={create} aria-label="Create a calendar">
          <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden>
            <path d="M9 3.75V14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M3.75 9H14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          Create
        </button>
      </div>
      {(none || failed) && <p className={card.empty}>{emptyLine}</p>}
      {rows.length > 0 && (
        <ul className={card.rows}>
          {rows.map((row) => {
            const events = `${row.count} ${row.count === 1 ? 'event' : 'events'}`;
            const body = (
              <>
                <span className={s.marks} aria-hidden>
                  {row.marks}
                </span>
                <span className={clsx(card.name, s.name)}>{row.label}</span>
                {row.locked && <LockIcon width={12} height={12} aria-label="Private" className={s.lock} />}
                <span className={side.count}>{events}</span>
              </>
            );
            const label = `${row.label}${row.locked ? ', private' : ''}, ${events}`;
            const active = row.kind === 'city' && row.label.toLowerCase() === activeCity;
            return (
              <li key={row.key} {...motion.rowProps(row.key)}>
                {row.href ? (
                  <Link
                    href={row.href}
                    className={clsx(card.row, s.row)}
                    title={row.label}
                    aria-label={label}
                    onClick={() => analytics.onCalendarsCardClicked({ action: row.kind })}
                  >
                    {body}
                  </Link>
                ) : (
                  <button
                    type="button"
                    className={clsx(card.row, s.row, active && s.rowActive)}
                    aria-current={active || undefined}
                    title={row.label}
                    aria-label={label}
                    onClick={() => {
                      analytics.onCalendarsCardClicked({ action: 'city' });
                      onPickCity(row.city as string);
                    }}
                  >
                    {body}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {none && (
        <ul className={card.rows}>
          {FOCUS_AREA_CODES.map((code) => {
            const events = count({ ...NO_FILTERS, focus: [code] });
            return (
              <li key={code} className={s.suggested} data-subscribe={code}>
                <Link
                  href={focusAreaCalendarHref(code)}
                  // On screen at every visit without calendars: four page loads that few of them need.
                  prefetch={false}
                  className={clsx(card.row, s.row)}
                  onClick={() => analytics.onCalendarsCardClicked({ action: 'suggested-focus-area' })}
                >
                  <span className={s.marks} aria-hidden>
                    <span className={s.dot} style={{ background: FOCUS_AREA_COLORS[code] }} />
                  </span>
                  <span className={card.text}>
                    <span className={clsx(card.name, s.name)}>{focusAreaName(code)}</span>{' '}
                    <span className={card.meta}>
                      {events} {events === 1 ? 'event' : 'events'}
                    </span>
                  </span>
                </Link>
                <FollowButton
                  following={false}
                  onClick={(event) => subscribeToArea(event, code)}
                  name={focusAreaName(code)}
                  size="xs"
                  icon={calendarsNotify(notifications) ? 'bell' : 'plus'}
                  secondary
                  className={s.subscribe}
                />
              </li>
            );
          })}
        </ul>
      )}
      <Link
        href={EVENT_CALENDARS_PATH}
        className={clsx(buttonClassName({ size: 's' }), s.browse)}
        onClick={() => analytics.onCalendarsCardClicked({ action: 'browse' })}
      >
        Browse calendars
      </Link>
    </section>
  );
}
