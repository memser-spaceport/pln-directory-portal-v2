import { eventTile } from '@/services/events/event-labels/eventTile';
import { eventDateText } from '@/services/events/event-labels/eventDateText';
import { eventRangeText } from '@/services/events/event-labels/eventRangeText';

// Dev events from the bug report: All Events reads them in their own time zone, so the rail, the digest and the profile
// cards must too.
const LA_ONE_DAY = {
  startDate: '2026-12-10T18:00:00.000Z', // Dec 10, 10:00 AM in Los Angeles
  endDate: '2026-12-11T01:00:00.000Z', // Dec 10, 5:00 PM in Los Angeles
  timezone: 'America/Los_Angeles',
};
const SINGAPORE_MIDNIGHT = {
  startDate: '2026-11-29T16:00:00.000Z', // Nov 30, 12:00 AM in Singapore (UTC+8)
  endDate: '2026-12-04T10:00:00.000Z', // Dec 4, 6:00 PM in Singapore
  timezone: 'Asia/Singapore',
};

describe('eventTile', () => {
  it("shows the first day in the event's time zone", () => {
    expect(eventTile(LA_ONE_DAY.startDate, LA_ONE_DAY.timezone)).toEqual({ month: 'DEC', day: '10' });
    expect(eventTile(SINGAPORE_MIDNIGHT.startDate, SINGAPORE_MIDNIGHT.timezone)).toEqual({ month: 'NOV', day: '30' });
  });

  it('reads UTC when the event has no time zone, or one it cannot read', () => {
    expect(eventTile(SINGAPORE_MIDNIGHT.startDate, null)).toEqual({ month: 'NOV', day: '29' });
    expect(eventTile(SINGAPORE_MIDNIGHT.startDate, 'Not/AZone')).toEqual({ month: 'NOV', day: '29' });
  });
});

describe('eventRangeText', () => {
  it("has no range for a day that ends after midnight UTC but not in the event's zone", () => {
    expect(eventRangeText(LA_ONE_DAY)).toBeNull();
    expect(eventRangeText({ ...LA_ONE_DAY, timezone: null })).toBe('Dec 10–11');
  });

  it("starts the range on the event's own first day", () => {
    expect(eventRangeText(SINGAPORE_MIDNIGHT)).toBe('Nov 30–Dec 4');
  });

  it('names the month once within a month', () => {
    expect(
      eventRangeText({ startDate: '2026-11-03T09:00:00.000Z', endDate: '2026-11-07T18:00:00.000Z', timezone: 'UTC' }),
    ).toBe('Nov 3–7');
  });

  it('has no range for an event that ends before it starts, or unreadable dates', () => {
    const start = '2026-11-03T09:00:00.000Z';
    expect(eventRangeText({ startDate: start, endDate: '2026-11-01T09:00:00.000Z', timezone: 'UTC' })).toBeNull();
    expect(eventRangeText({ startDate: start, endDate: 'not a date', timezone: 'UTC' })).toBeNull();
  });
});

describe('eventDateText', () => {
  it("formats a date in the event's time zone", () => {
    expect(
      eventDateText({ date: SINGAPORE_MIDNIGHT.startDate, timezone: SINGAPORE_MIDNIGHT.timezone, pattern: 'EEE' }),
    ).toBe('Mon');
    expect(eventDateText({ date: SINGAPORE_MIDNIGHT.startDate, timezone: null, pattern: 'EEE' })).toBe('Sun');
  });
});
