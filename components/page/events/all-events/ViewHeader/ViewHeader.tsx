'use client';

import clsx from 'clsx';
import Link from 'next/link';

import { Button } from '@/components/common/Button';
import { Tooltip } from '@/components/core/tooltip/tooltip';
import { ArrowBackIcon, CheckIcon } from '@/components/icons';
import { EventCover } from '@/components/page/events/EventCover/EventCover';
import { CalendarFollowButton } from '@/components/page/events/calendars/FollowButton/CalendarFollowButton';
import { useSaveAsCalendar } from '@/components/page/events/calendars/useSaveAsCalendar';
import { pastSpanLabel, spanLabel } from '@/services/events/all-events.filters';
import type { AllEventsItem } from '@/services/events/all-events.types';
import { customCalendarHref, focusAreaCalendarHref } from '@/services/events/calendar-routes';
import { FOCUS_DESCRIPTIONS, savedViewCalendar } from '@/services/events/calendars';
import type { CalendarFilters } from '@/services/events/calendars.types';
import { FOCUS_AREA_COVERS, focusAreaName } from '@/services/events/focus-areas';
import { useMyEventCalendars } from '@/services/events/hooks/useEventCalendars';

import page from '../AllEventsPage.module.scss';
import s from './ViewHeader.module.scss';

/** The focus areas and cities picked together: one area or one city is the smallest view. */
export type CalendarView = { focus: string[]; city: string[] };

/** Where a view's cities read after its areas: "in Berlin", but "online". */
const cityPhrase = (city: string) => (city === 'Online' ? 'online' : `in ${city}`);

/** The full name: "Digital Human Rights + Economies & Governance in Berlin, Paris". */
export function viewLabel(view: CalendarView): string {
  const focus = view.focus.map(focusAreaName).join(' + ');
  const city = view.city.join(', ');
  if (focus && city) return view.city.length === 1 ? `${focus} ${cityPhrase(city)}` : `${focus} in ${city}`;
  return focus || city;
}

/** "+N" in a view's title; hover or focus lists the rest. Below the title: above it, the sticky bar would cover it. */
function MoreNames({ names }: { names: string[] }) {
  return (
    <Tooltip
      asChild
      side="bottom"
      align="center"
      trigger={
        <span className={s.moreNames} tabIndex={0} aria-label={`and ${names.join(', ')}`}>
          +{names.length}
        </span>
      }
      content={
        <div className={s.moreNamesTip}>
          {names.map((n) => (
            <div key={n}>{n}</div>
          ))}
        </div>
      }
    />
  );
}

/**
 * The picked view on All Events (LAB-3663), when it isn't one city alone (that keeps its city header): the prototype's
 * ViewHeader (events-page-redesign, 2026-12-14). One focus area is already a calendar, so it is followed, with its cover,
 * what it covers and a link to its page; a combination gets a name first: "Save as calendar", or "Saved as <name>" when
 * one of the member's calendars is exactly it.
 */
export function ViewHeader({
  view,
  events,
  pastAsOf,
  prefill,
  signedIn,
  onBack,
}: {
  view: CalendarView;
  /** The events the list shows under the current filters. */
  events: AllEventsItem[];
  /** On Past: today, so a date outside this year carries its year. */
  pastAsOf?: string;
  /** What "Save as calendar" starts from: the page's focus areas, cities, hosts and topics. */
  prefill: CalendarFilters;
  signedIn: boolean;
  onBack: () => void;
}) {
  const { data: mine } = useMyEventCalendars(signedIn);

  const single = view.focus.length + view.city.length === 1;
  const area = view.focus.length === 1 ? view.focus[0] : null;
  const label = viewLabel(view);
  const back = !view.city.length ? 'All focus areas' : !view.focus.length ? 'All cities' : 'All events';
  const names = view.focus.map(focusAreaName);
  const saved = single ? undefined : savedViewCalendar(mine?.created ?? [], view);
  const pageHref = area && !view.city.length ? focusAreaCalendarHref(area) : undefined;

  const first = events.reduce((m, e) => (e.startDay < m ? e.startDay : m), events[0]?.startDay ?? '');
  const last = events.reduce((m, e) => (e.endDay > m ? e.endDay : m), first);

  const save = useSaveAsCalendar(prefill, signedIn, 'header');

  return (
    <section className={page.cityHeader} aria-labelledby="view-title">
      <button type="button" className={page.back} onClick={onBack}>
        <ArrowBackIcon width={16} height={16} />
        {back}
      </button>
      <div className={page.cityHeaderRow}>
        {area && <EventCover seed={area} colors={FOCUS_AREA_COVERS[area]} className={page.cityArt} />}
        <div>
          <div className={s.name}>
            {/* The first area and city, "+N" for the rest; the full name is the heading's label. */}
            <h2 id="view-title" className={clsx(page.cityHeaderTitle, s.title)} aria-label={label}>
              {names.length > 0 && <span>{names[0]}</span>}
              {names.length > 1 && <MoreNames names={names.slice(1)} />}
              {view.city.length > 0 && <span>{view.focus.length ? cityPhrase(view.city[0]) : view.city[0]}</span>}
              {view.city.length > 1 && <MoreNames names={view.city.slice(1)} />}
            </h2>
            {single ? (
              <CalendarFollowButton
                target={area ? { type: 'FOCUS_AREA', value: area } : { type: 'CITY', value: view.city[0] }}
                name={label}
                signedIn={signedIn}
              />
            ) : saved ? (
              <Link href={customCalendarHref(saved.uid)} className={s.savedAs}>
                <CheckIcon width={14} height={14} aria-hidden />
                Saved as {saved.name}
              </Link>
            ) : (
              <Button style="fill" variant="primary" size="s" onClick={save} className={s.save}>
                <svg width="14" height="14" viewBox="0 0 18 18" fill="none" aria-hidden>
                  <path d="M9 3.75V14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  <path d="M3.75 9H14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                Save as calendar
              </Button>
            )}
          </div>
          {area && single && <p className={s.description}>{FOCUS_DESCRIPTIONS[area]}</p>}
          <p className={page.cityHeaderMeta}>
            {events.length} {pastAsOf ? 'past' : 'live & upcoming'} {events.length === 1 ? 'event' : 'events'}
            {first && ` · ${pastAsOf ? pastSpanLabel(first, last, pastAsOf) : spanLabel(first, last)}`}
            {pageHref && (
              <>
                {' · '}
                <Link href={pageHref} className={s.pageLink}>
                  Open {focusAreaName(area as string)}’s page
                </Link>
              </>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}

/** "Save as calendar" beside the chips' "Clear all" (LAB-3666), for filters a calendar can keep. */
export function ChipsSaveAsCalendar({ prefill, signedIn }: { prefill: CalendarFilters; signedIn: boolean }) {
  const save = useSaveAsCalendar(prefill, signedIn, 'chips');
  return (
    <button type="button" className={s.chipsSave} onClick={save}>
      Save as calendar
    </button>
  );
}
