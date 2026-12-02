export interface EventDates {
  /** ISO timestamps. */
  startDate: string;
  endDate: string;
  /** The event's own zone, else its gathering's; null when it has neither (read as UTC). */
  timezone: string | null;
}
