'use client';

import { useEffect, useState, type ReactNode } from 'react';

import { dayHeading, groupByDay, groupPastByDay, pastDayHeading } from '@/services/events/all-events.filters';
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
  /** Under the side calendar: the Near you card. */
  aside?: ReactNode;
  /** Under the list. */
  foot?: ReactNode;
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
 * the date above its cards. From 1200px the side calendar (LAB-3540) takes the fifth column, sticky, with the Near you
 * card under it: a day with events scrolls the list there, and the calendar marks the day at the top of the list.
 */
export function ListView({
  events,
  past = false,
  todayIso,
  goingUids,
  liveUids,
  highlightUid,
  onOpen,
  onPrepare,
  onOpenPeople,
  onClear,
  calendar = false,
  aside,
  foot,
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

  const list = !events.length ? (
    <EventsEmpty past={past} onClear={onClear} />
  ) : (
    <ol className={s.timeline}>
      {days.map(({ day, events: dayEvents }) => {
        const { label, weekday } = past ? pastDayHeading(day, todayIso) : dayHeading(day, todayIso);
        return (
          <li key={day} className={s.day} data-list-day={day}>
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
                    going={goingUids.has(item.uid)}
                    past={past}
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
