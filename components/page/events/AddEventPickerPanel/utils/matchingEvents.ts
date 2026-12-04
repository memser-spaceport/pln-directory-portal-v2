import type { UpcomingEvent } from '@/services/events/hooks/useUpcomingEvents';

/** Events whose name or location contain the query; all of them for an empty query. */
export function matchingEvents(events: UpcomingEvent[], query: string): UpcomingEvent[] {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return events;
  }
  return events.filter((event) => `${event.name} ${event.location ?? ''}`.toLowerCase().includes(needle));
}
