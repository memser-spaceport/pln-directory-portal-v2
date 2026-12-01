import { formatInTimeZone } from 'date-fns-tz';

import { safeTimezone } from '../event-dates';

interface Input {
  date: string;
  timezone: string | null;
  pattern: string;
}

/** A date in the event's own time zone, so the server, the browser and All Events all draw the same day. */
export function eventDateText(input: Input): string {
  const { date, timezone, pattern } = input;
  return formatInTimeZone(new Date(date), safeTimezone(timezone), pattern);
}
