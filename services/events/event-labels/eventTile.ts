import { eventDateText } from './eventDateText';

/** The date tile's "NOV" and "3": the event's first day in its own time zone. */
export function eventTile(startDate: string, timezone: string | null): { month: string; day: string } {
  return {
    month: eventDateText({ date: startDate, timezone, pattern: 'MMM' }).toUpperCase(),
    day: eventDateText({ date: startDate, timezone, pattern: 'd' }),
  };
}
