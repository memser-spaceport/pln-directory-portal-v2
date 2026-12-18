import type { AllEventsItem } from '@/services/events/all-events.types';
import {
  RECENT_PAST_COUNT,
  WHEN_PARAM,
  WHEN_PAST,
  YEAR_ALL,
  YEAR_PARAM,
  YEAR_RECENT,
  readPastYear,
  readViewParam,
} from '@/services/events/all-events.filters';

export function pastLinkParams(address: URLSearchParams, pastItems: AllEventsItem[]): URLSearchParams | null {
  const uid = address.get('event');
  const linked =
    uid && readViewParam(address.get('view')) !== 'calendar' ? pastItems.find((item) => item.uid === uid) : undefined;

  if (!linked) {
    return null;
  }

  // Past groups an event under the year of its first day.
  const year = linked.startDay.slice(0, 4);
  const shownYear = readPastYear(address);
  // "Most recent" (LAB-3540) shows the event only when it is one of the latest ones; `pastItems` is newest first.
  const inRecent = pastItems.slice(0, RECENT_PAST_COUNT).includes(linked);

  if (
    address.get(WHEN_PARAM) === WHEN_PAST &&
    (shownYear === YEAR_ALL || shownYear === year || (shownYear === YEAR_RECENT && inRecent))
  ) {
    return null;
  }

  const next = new URLSearchParams(address);
  next.set(WHEN_PARAM, WHEN_PAST);
  next.set(YEAR_PARAM, year);

  return next;
}
