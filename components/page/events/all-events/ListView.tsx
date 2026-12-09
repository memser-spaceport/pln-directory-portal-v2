'use client';

import clsx from 'clsx';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

import { dayHeading, groupByDay, groupPastByDay, pastDayHeading } from '@/services/events/all-events.filters';
import { recentPastLabel, todayRuleLabel } from '@/services/events/all-events.side';
import type { AllEventsItem } from '@/services/events/all-events.types';

import { EventCard } from './EventCard';
import { SideCalendar } from './SideCalendar/SideCalendar';
import { EventsEmpty } from './states';
import s from './AllEventsPage.module.scss';

interface Props {
  events: AllEventsItem[];
  /** Past (LAB-3418): newest first, each event under its first day. */
  past?: boolean;
  todayIso: string;
  /** The events the viewer is going to; on Past, those they went to. */
  goingUids: Set<string>;
  /** The events the viewer went to, for the unfolded past on Live & upcoming. */
  wentUids?: Set<string>;
  /** The events under way now (LAB-3425). */
  liveUids: Set<string>;
  highlightUid: string | null;
  onOpen: (uid: string) => void;
  onPrepare: (uid: string) => void;
  /** Past: a card's faces and "N went" open the drawer on who went (P1). Left out where the list can't be opened. */
  onOpenPeople?: (uid: string) => void;
  onClear: () => void;
  /** The side calendar (LAB-3540, desktop from 1200px); off in the embed. */
  calendar?: boolean;
  /** Under the side calendar: You're going, Near you, Who hosts (LAB-3576). */
  aside?: ReactNode;
  /** The same cards above the list below 1200px, where there is no side column (no Who hosts). */
  asideInline?: ReactNode;
  /** Under the list. */
  foot?: ReactNode;
  /**
   * Live & upcoming (LAB-3576): the most recent past events that match, newest first, which the bar above the list
   * unfolds above a Today rule. Left out (no bar) before they load, on failure, on Past and in the embed.
   */
  pastInline?: AllEventsItem[];
  /** Every past event that matches, so the bar says "most recent" only when there are more. */
  pastTotal?: number;
  /** The bar unfolded the past, with how many events it shows. */
  onPastUnfold?: (count: number) => void;
  /** Whether the unfolded past is what the top of the list shows: the tabs follow it. */
  onPastInView?: (inView: boolean) => void;
}

/** "Today · Dec 8" (the R&D mock): a brand rule across the list where the past ends; with the past open, its way back. */
export function TodayRule({ todayIso, onHidePast }: { todayIso: string; onHidePast?: () => void }) {
  const date = todayRuleLabel(todayIso);
  return (
    <div className={s.todayRule}>
      <span role="separator" aria-label={`Today, ${date}`}>
        Today · {date}
      </span>
      {onHidePast && (
        <button type="button" className={s.todayHide} onClick={onHidePast}>
          Hide past events
        </button>
      )}
    </div>
  );
}

/** Where the sticky head rests, as the page measures it (`--events-stuck`); the fallback is its usual height. */
function headBottom(el: HTMLElement): number {
  return parseFloat(getComputedStyle(el).getPropertyValue('--events-stuck')) || 224;
}

/** The day at the top of the list: the first whose bottom is still under the sticky bars. */
function topDay(): string | null {
  const days = Array.from(document.querySelectorAll<HTMLElement>('[data-list-day]'));
  if (!days.length) return null;
  const line = (el: HTMLElement) => parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  return (
    (days.find((el) => el.getBoundingClientRect().bottom > line(el)) ?? days[days.length - 1]).dataset.listDay ?? null
  );
}

/**
 * The List (default view, LAB-3247): Luma's events list. A date column (day over weekday, held in view while its
 * events scroll), a dotted timeline with a dot per day, and the day's cards beside it. Phones drop the timeline and put
 * the date above its cards. From 1200px the side calendar (LAB-3540) takes the side column, sticky, with the side cards
 * under it: a day with events scrolls the list there, and the calendar marks the day at the top of the list.
 *
 * Live & upcoming (LAB-3576, the R&D mock): a dashed bar above the list unfolds the most recent past events, oldest
 * first, above a "Today · <date>" rule, and scrolls the rule to mid-screen so the live list stays in view below it.
 * The rule then carries "Hide past events", which folds the past away and keeps the live list where it is on screen.
 * Past draws every card as past and starts with the same rule.
 */
export function ListView({
  events,
  past = false,
  todayIso,
  goingUids,
  wentUids = goingUids,
  liveUids,
  highlightUid,
  onOpen,
  onPrepare,
  onOpenPeople,
  onClear,
  calendar = false,
  aside,
  asideInline,
  foot,
  pastInline,
  pastTotal = 0,
  onPastUnfold,
  onPastInView,
}: Props) {
  const days = past ? groupPastByDay(events) : groupByDay(events, todayIso);
  const dayKeys = days.map((d) => d.day).join(',');

  // The body scrolls in this app, not the window, so the listener takes every scroll.
  const [activeDay, setActiveDay] = useState<string | null>(null);
  useEffect(() => {
    if (!calendar || !dayKeys) return;
    const onScroll = () => setActiveDay(topDay());
    onScroll();
    document.addEventListener('scroll', onScroll, true);
    return () => document.removeEventListener('scroll', onScroll, true);
  }, [calendar, dayKeys]);

  // The recent past above Today (LAB-3576). It folds away by itself when it goes (Past, or filters that leave none),
  // and stays folded when it comes back: only the bar unfolds it, with its scroll and its event.
  const [pastOpen, setPastOpen] = useState(false);
  const pastAvailable = !!pastInline?.length;
  const [pastWasAvailable, setPastWasAvailable] = useState(pastAvailable);
  if (pastAvailable !== pastWasAvailable) {
    setPastWasAvailable(pastAvailable);
    if (!pastAvailable) setPastOpen(false);
  }
  const pastShown = pastOpen && pastAvailable;
  const todayRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLDivElement>(null);
  // Folding from the rule: the live list's top on screen before the fold, put back after it.
  const liveAnchor = useRef<number | null>(null);
  const unfold = () => {
    if (pastOpen) return setPastOpen(false);
    setPastOpen(true);
    onPastUnfold?.(pastInline?.length ?? 0);
  };
  const hidePastInPlace = () => {
    liveAnchor.current = liveRef.current?.getBoundingClientRect().top ?? null;
    setPastOpen(false);
  };
  // Opening lands the rule mid-screen: the newest past just above, what's coming just below.
  useEffect(() => {
    if (pastShown) todayRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [pastShown]);
  useLayoutEffect(() => {
    if (pastShown || liveAnchor.current === null || !liveRef.current) return;
    const drift = liveRef.current.getBoundingClientRect().top - liveAnchor.current;
    // The page scrolls in `<body>`; either element can hold the offset.
    document.body.scrollTop += drift;
    document.documentElement.scrollTop += drift;
    liveAnchor.current = null;
  }, [pastShown]);
  // The tabs follow the scroll: the unfolded past is in view while the Today rule is below the sticky head.
  useEffect(() => {
    if (!onPastInView) return;
    const check = () => {
      const rule = todayRef.current;
      onPastInView(pastShown && !!rule && rule.getBoundingClientRect().top > headBottom(rule));
    };
    check();
    document.addEventListener('scroll', check, true);
    return () => {
      document.removeEventListener('scroll', check, true);
      onPastInView(false);
    };
  }, [pastShown, onPastInView]);

  const timeline = (groups: { day: string; events: AllEventsItem[] }[], isPast: boolean, unfolded = false) => (
    <ol className={clsx(s.timeline, isPast && s.timelinePast)}>
      {groups.map(({ day, events: dayEvents }) => {
        const { label, weekday } = isPast ? pastDayHeading(day, todayIso) : dayHeading(day, todayIso);
        // The unfolded past's days are no stops for the side calendar, which marks the live list's days.
        const dayAttr = unfolded ? { 'data-past-day': day } : { 'data-list-day': day };
        return (
          <li key={day} className={s.day} {...dayAttr}>
            <h3 className={s.dayHeading}>
              {label}
              <span className={s.dayWeekday}>{weekday}</span>
            </h3>
            <ul className={s.dayEvents}>
              {dayEvents.map((item) => (
                <li key={item.uid}>
                  <EventCard
                    item={item}
                    day={day}
                    going={(unfolded ? wentUids : goingUids).has(item.uid)}
                    past={isPast}
                    live={liveUids.has(item.uid)}
                    highlighted={item.uid === highlightUid}
                    onOpen={() => onOpen(item.uid)}
                    onPrepare={() => onPrepare(item.uid)}
                    onOpenPeople={onOpenPeople && (() => onOpenPeople(item.uid))}
                  />
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ol>
  );

  const list = !events.length ? (
    <EventsEmpty past={past} onClear={onClear} />
  ) : (
    <>
      {pastInline && pastInline.length > 0 && (
        <div className={s.pastBar}>
          <button type="button" className={s.pastToggle} aria-expanded={pastShown} onClick={unfold}>
            {pastShown ? 'Hide past events' : recentPastLabel(pastTotal)}
          </button>
        </div>
      )}
      {pastShown && pastInline && (
        <>
          {timeline(
            groupPastByDay(pastInline)
              .reverse()
              .map((d) => ({ ...d, events: [...d.events].reverse() })),
            true,
            true,
          )}
          <div ref={todayRef}>
            <TodayRule todayIso={todayIso} onHidePast={hidePastInPlace} />
          </div>
        </>
      )}
      {past && <TodayRule todayIso={todayIso} />}
      <div ref={liveRef} className={s.liveStart} data-live-start>
        {timeline(days, past)}
      </div>
    </>
  );

  if (!calendar) {
    return (
      <>
        {list}
        {events.length > 0 && foot}
      </>
    );
  }

  const shownDay = activeDay && dayKeys.includes(activeDay) ? activeDay : (days[0]?.day ?? todayIso);
  const goTo = (day: string) =>
    document.querySelector(`[data-list-day="${day}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div className={s.listGrid}>
      <div className={s.listCol}>
        {asideInline}
        {list}
        {events.length > 0 && foot}
      </div>
      <div className={s.sidePane}>
        {days.length > 0 && (
          <SideCalendar eventDays={days.map((d) => d.day)} todayIso={todayIso} activeDay={shownDay} onPick={goTo} />
        )}
        {aside}
      </div>
    </div>
  );
}
