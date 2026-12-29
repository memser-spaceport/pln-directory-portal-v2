import type { AllEventsItem, EventListItemResponse } from '@/services/events/all-events.types';
import { toAllEventsItem } from '@/services/events/all-events.service';
import { calendarEvents } from '@/services/events/calendars';
import type { CalendarFilters } from '@/services/events/calendars.types';

import table from './pl-event-calendar-match.cases.json';

/*
 * LAB-3751: the backend sends notices for the events a calendar holds, so its matcher must agree with the calendar's
 * page. Both repos run their own matcher on this one table (libs/contracts/src/pl-event-calendar-match.cases.json in
 * pln-directory-portal). The file is a byte for byte copy: change both together. A red case here is a drift between
 * them; do not change its `expected` to make it pass.
 */
jest.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }));

interface MatchCase {
  name: string;
  event: Partial<EventListItemResponse>;
  filters: CalendarFilters;
  expected: boolean;
}
const cases = table.cases as unknown as MatchCase[];
const itemOf = ({ event }: MatchCase): AllEventsItem =>
  toAllEventsItem({ ...(table.baseEvent as unknown as EventListItemResponse), ...event });

it('has cases of both answers', () => {
  expect(new Set(cases.map((c) => c.expected))).toEqual(new Set([true, false]));
});

it.each(cases.map((c) => [c.name, c] as const))('%s', (_name, c) => {
  expect(calendarEvents([itemOf(c)], c.filters).length === 1).toBe(c.expected);
});
