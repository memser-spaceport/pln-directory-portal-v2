import type { AllEventsItem } from '@/services/events/all-events.types';
import { eventDateText } from '@/services/events/event-labels/eventDateText';

export const eventsText = (count: number) => `${count} ${count === 1 ? 'event' : 'events'}`;

/**
 * You're going's tile: the next date, then how many more events there are. "Jan 14 +2". The next date is the first event
 * that starts today or later; one under way may have started months ago. With only those, it is today.
 */
export function nextGoingText(events: AllEventsItem[], todayIso: string): string {
  const day = events.find((item) => item.startDay >= todayIso)?.startDay ?? todayIso;
  const date = eventDateText({ date: `${day}T00:00:00Z`, timezone: 'UTC', pattern: 'MMM d' });
  return events.length > 1 ? `${date} +${events.length - 1}` : date;
}
