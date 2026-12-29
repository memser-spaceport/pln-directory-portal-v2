import clsx from 'clsx';

import { EventCover } from '@/components/page/events/EventCover/EventCover';
import { atNoon } from '@/services/events/all-events.filters';
import type { CalendarFilters } from '@/services/events/calendars.types';
import { FOCUS_AREA_COLORS, FOCUS_AREA_COVERS } from '@/services/events/focus-areas';

import s from './calendarArt.module.scss';

/** A focus area's cover: the generated art in its own colours, seeded by its code (All Events' view header too). */
export function FocusArt({ code, className }: { code: string; className?: string }) {
  return <EventCover seed={code} colors={FOCUS_AREA_COVERS[code]} className={className} />;
}

/**
 * A calendar's mark (the prototype's `calendarMark`): one focus area's art, else each area's dot on a quiet tile, else
 * the calendar's own art, seeded by its uid.
 */
export function CalendarMark({
  seed,
  filters,
  className,
}: {
  seed: string;
  filters: CalendarFilters;
  className?: string;
}) {
  if (filters.focus.length === 1) return <FocusArt code={filters.focus[0]} className={className} />;
  if (filters.focus.length > 1)
    return (
      <span className={clsx(s.dots, className)}>
        {filters.focus.map((code) => (
          <span key={code} className={s.dot} style={{ background: FOCUS_AREA_COLORS[code] }} />
        ))}
      </span>
    );
  return <EventCover seed={seed} className={className} />;
}

/** "Jan 14" for "2027-01-14". */
export const formatNextDay = (isoDay: string) =>
  atNoon(isoDay).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
