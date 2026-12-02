import type { AllEventsItem } from '@/services/events/all-events.types';
import { WHEN_PARAM, WHEN_PAST, YEAR_PARAM, readYear } from '@/services/events/all-events.filters';

export function pastLinkParams(address: URLSearchParams, pastItems: AllEventsItem[]): URLSearchParams | null {
  const uid = address.get('event');
  const linked = uid && address.get('view') !== 'calendar' ? pastItems.find((item) => item.uid === uid) : undefined;

  if (!linked) {
    return null;
  }

  // Past groups an event under the year of its first day.
  const year = linked.startDay.slice(0, 4);
  const shownYear = readYear(address);

  if (address.get(WHEN_PARAM) === WHEN_PAST && (shownYear === null || shownYear === year)) {
    return null;
  }

  const next = new URLSearchParams(address);
  next.set(WHEN_PARAM, WHEN_PAST);
  next.set(YEAR_PARAM, year);

  return next;
}
