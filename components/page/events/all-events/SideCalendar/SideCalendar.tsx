'use client';

import clsx from 'clsx';
import { useState } from 'react';

import { CaretLeftIcon, CaretRightIcon } from '@/components/icons';

import s from './SideCalendar.module.scss';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const monthKey = (y: number, m: number) => {
  const d = new Date(y, m - 1, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

/**
 * The side calendar on List (LAB-3540 section 8, desktop from 1200px): a small month beside the list, from the
 * prototype's `MiniCalendar`. A day with events has a dot and scrolls the list to that day. The day at the top of the
 * list is filled, and the month follows it while the list scrolls. The arrows step through months and do not move the
 * list. Monday first, as the Calendar view.
 */
export function SideCalendar({
  eventDays,
  todayIso,
  activeDay,
  onPick,
}: {
  /** The list's days (YYYY-MM-DD). */
  eventDays: string[];
  todayIso: string;
  /** The day at the top of the list. */
  activeDay: string;
  onPick: (day: string) => void;
}) {
  const [month, setMonth] = useState(activeDay.slice(0, 7));
  // The month follows the list as it scrolls (set during render, not in an effect).
  const [followed, setFollowed] = useState(activeDay);
  if (followed !== activeDay) {
    setFollowed(activeDay);
    setMonth(activeDay.slice(0, 7));
  }

  const has = new Set(eventDays);
  const [y, m] = month.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const lead = (first.getDay() + 6) % 7;
  const count = new Date(y, m, 0).getDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`),
  ];
  const inMonth = eventDays.filter((day) => day.startsWith(month)).length;

  return (
    <nav className={s.cal} aria-label="Jump to a date">
      <div className={s.head}>
        <span className={s.title}>{first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
        <span className={s.steps}>
          <button
            type="button"
            className={s.step}
            onClick={() => setMonth(monthKey(y, m - 1))}
            aria-label="Previous month"
          >
            <CaretLeftIcon width={14} height={14} />
          </button>
          <button type="button" className={s.step} onClick={() => setMonth(monthKey(y, m + 1))} aria-label="Next month">
            <CaretRightIcon width={14} height={14} />
          </button>
        </span>
      </div>
      <div className={s.grid}>
        {WEEKDAYS.map((w, i) => (
          <span key={i} className={s.weekday} aria-hidden>
            {w}
          </span>
        ))}
        {cells.map((day, i) => {
          if (!day) return <span key={`pad-${i}`} />;
          const today = day === todayIso;
          if (!has.has(day)) {
            return (
              <span key={day} className={clsx(s.day, today && s.today)}>
                {Number(day.slice(8))}
              </span>
            );
          }
          const active = day === activeDay;
          return (
            <button
              key={day}
              type="button"
              className={clsx(s.day, s.dayEvents, today && s.today, active && s.active)}
              aria-current={active ? 'date' : undefined}
              aria-label={new Date(y, m - 1, Number(day.slice(8))).toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
              onClick={() => onPick(day)}
            >
              {Number(day.slice(8))}
            </button>
          );
        })}
      </div>
      <p className={s.foot}>
        {inMonth ? `${inMonth} ${inMonth === 1 ? 'day' : 'days'} with events this month` : 'No events this month'}
      </p>
    </nav>
  );
}
