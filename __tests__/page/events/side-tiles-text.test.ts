import { nextGoingText } from '@/components/page/events/all-events/SideTiles/tileText';
import { allEventsItem } from '@/services/events/all-events.fixtures';

/* LAB-3823: "You're going" as a tile says the member's next date. */

const from = (...days: string[]) => days.map((startDay, i) => allEventsItem({ uid: `e${i}`, startDay }));

it.each([
  ['one event', from('2031-01-14'), 'Jan 14'],
  ['more events', from('2031-01-14', '2031-01-20', '2031-02-01'), 'Jan 14 +2'],
  ['one that started months ago first', from('2030-09-04', '2031-01-14'), 'Jan 14 +1'],
  ['only one that started months ago', from('2030-09-04'), 'Dec 29'],
])('with %s', (_what, events, text) => {
  expect(nextGoingText(events, '2030-12-29')).toBe(text);
});
