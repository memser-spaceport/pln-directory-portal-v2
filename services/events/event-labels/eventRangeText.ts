import type { EventDates } from './types';
import { eventDateText } from './eventDateText';

/**
 * "Nov 3–7" (or "Nov 30–Dec 2") when an event runs over several days of its own time zone; null for a one-day event,
 * one that ends before it starts, or unreadable dates.
 */
export function eventRangeText(event: EventDates): string | null {
  const { startDate, endDate, timezone } = event;
  if (!isDate(startDate) || !isDate(endDate)) {
    return null;
  }

  const at = (date: string, pattern: string) => eventDateText({ date, timezone, pattern });
  if (at(endDate, 'yyyy-MM-dd') <= at(startDate, 'yyyy-MM-dd')) {
    return null;
  }

  const endPattern = at(startDate, 'yyyy-MM') === at(endDate, 'yyyy-MM') ? 'd' : 'MMM d';
  return `${at(startDate, 'MMM d')}–${at(endDate, endPattern)}`;
}

function isDate(value: string): boolean {
  return !Number.isNaN(new Date(value).getTime());
}
