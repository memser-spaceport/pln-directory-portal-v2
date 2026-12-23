import { filterEvents, readFilters } from '@/services/events/all-events.filters';
import { allEventsItem as item, namedHosts } from '@/services/events/all-events.fixtures';
import {
  customCalendarHref,
  EVENT_CALENDARS_PATH,
  focusAreaCalendarHref,
  focusAreaCodeFromSlug,
  focusAreaSlug,
} from '@/services/events/calendar-routes';
import {
  calendarEvents,
  calendarTexts,
  calendarsEmail,
  calendarsNotify,
  calendarUpcoming,
  FOCUS_DESCRIPTIONS,
  filtersSummary,
  hasAnyFilter,
  NO_FILTERS,
  sameFilters,
  savedViewCalendar,
  VISIBILITY_OPTIONS,
  visibilityLabel,
} from '@/services/events/calendars';
import type { CalendarFilters } from '@/services/events/calendars.types';
import { encodeFilterValues } from '@/services/filters';

/* LAB-3663: calendar helpers. Counts must equal All Events' own filter over the same list. */

const TODAY = '2030-12-03';

const events = [
  item({ uid: 'a', city: 'Berlin', focusAreas: ['FA3'], hosts: namedHosts('PL Venture'), startDay: '2030-12-05' }),
  // Co-hosted: the second host counts too.
  item({
    uid: 'b',
    city: 'berlin',
    focusAreas: ['FA3'],
    hosts: namedHosts('Other', 'PL Venture'),
    startDay: '2030-12-04',
  }),
  item({ uid: 'c', city: 'Lisbon', focusAreas: ['FA1', 'FA3'], tags: ['DeSci'], startDay: '2030-12-09' }),
  // Under way since yesterday: its list day is today.
  item({ uid: 'd', city: 'Berlin', focusAreas: ['FA4'], startDay: '2030-12-02', endDay: '2030-12-06' }),
  item({ uid: 'e', city: null, mode: 'Virtual', focusAreas: [], tags: ['desci'] }),
];

/** The page's filter from an address, the way All Events reads it. */
const pageFilter = (f: CalendarFilters) => {
  const params = new URLSearchParams();
  (Object.keys(f) as (keyof CalendarFilters)[]).forEach((key) => {
    if (f[key].length) params.set(key, encodeFilterValues(f[key]));
  });
  return filterEvents(events, readFilters(params), new Set()).map((e) => e.uid);
};

describe('calendarEvents / calendarUpcoming', () => {
  const cases: [string, CalendarFilters][] = [
    ['one focus area', { ...NO_FILTERS, focus: ['FA3'] }],
    ['a city in another case', { ...NO_FILTERS, city: ['BERLIN'] }],
    ['a co-host', { ...NO_FILTERS, host: ['pl venture'] }],
    ['a topic in another case', { ...NO_FILTERS, topic: ['DESCI'] }],
    ['two areas and a city', { ...NO_FILTERS, focus: ['FA3', 'FA4'], city: ['Berlin'] }],
    ['focus and host together', { ...NO_FILTERS, focus: ['FA3'], host: ['PL Venture'] }],
  ];

  it.each(cases)('holds exactly the events All Events shows for %s', (_name, f) => {
    const uids = calendarEvents(events, f).map((e) => e.uid);
    expect(uids).toEqual(pageFilter(f));
    expect(calendarUpcoming(events, f, TODAY).count).toBe(uids.length);
  });

  it('counts a co-hosted event and a city in any case', () => {
    expect(calendarEvents(events, { ...NO_FILTERS, host: ['PL Venture'] }).map((e) => e.uid)).toEqual(['a', 'b']);
    expect(calendarUpcoming(events, { ...NO_FILTERS, city: ['berlin'] }, TODAY).count).toBe(3);
  });

  it('gives the soonest list day as the next date: today for an event under way, null with none', () => {
    expect(calendarUpcoming(events, { ...NO_FILTERS, city: ['Berlin'] }, TODAY).nextDay).toBe(TODAY);
    expect(calendarUpcoming(events, { ...NO_FILTERS, focus: ['FA3'] }, TODAY).nextDay).toBe('2030-12-04');
    expect(calendarUpcoming(events, { ...NO_FILTERS, focus: ['FA2'] }, TODAY)).toEqual({ count: 0, nextDay: null });
  });

  it('ignores the page-only filters a calendar object might carry', () => {
    const f = { ...NO_FILTERS, focus: ['FA3'], going: true, search: 'zzz' } as unknown as CalendarFilters;
    expect(calendarUpcoming(events, f, TODAY).count).toBe(3);
  });
});

describe('filtersSummary', () => {
  it('names focus areas, then cities, hosts and topics, joined by middots', () => {
    expect(
      filtersSummary({
        focus: ['FA3', 'FA4'],
        city: ['Berlin', 'Paris'],
        host: ['PL Venture'],
        topic: ['ai', 'desci'],
      }),
    ).toBe('AI & Robotics, Neurotech · Berlin, Paris · Hosted by PL Venture · #ai #desci');
    expect(filtersSummary({ ...NO_FILTERS, city: ['Berlin'] })).toBe('Berlin');
  });
});

describe('sameFilters / savedViewCalendar', () => {
  it('ignores order and case', () => {
    expect(
      sameFilters(
        { focus: ['FA3', 'FA1'], city: ['berlin'], host: [], topic: [] },
        { focus: ['fa1', 'FA3'], city: ['Berlin'], host: [], topic: [] },
      ),
    ).toBe(true);
    expect(sameFilters({ ...NO_FILTERS, focus: ['FA1'] }, { ...NO_FILTERS, focus: ['FA1', 'FA3'] })).toBe(false);
    expect(sameFilters({ ...NO_FILTERS, focus: ['FA1', 'FA1'] }, { ...NO_FILTERS, focus: ['FA1', 'FA3'] })).toBe(false);
  });

  it('finds the calendar that is the view, and none that also has hosts or topics', () => {
    const created = [
      { uid: 'h', name: 'With host', filters: { focus: ['FA1', 'FA3'], city: [], host: ['PL'], topic: [] } },
      { uid: 't', name: 'With topic', filters: { focus: ['FA1', 'FA3'], city: [], host: [], topic: ['ai'] } },
      { uid: 'x', name: 'Rights & AI', filters: { focus: ['FA3', 'FA1'], city: [], host: [], topic: [] } },
    ];
    expect(savedViewCalendar(created, { focus: ['FA1', 'FA3'], city: [] })?.uid).toBe('x');
    expect(savedViewCalendar(created.slice(0, 2), { focus: ['FA1', 'FA3'], city: [] })).toBeUndefined();
    expect(savedViewCalendar(created, { focus: ['FA1', 'FA3'], city: ['Berlin'] })).toBeUndefined();
  });

  it('hasAnyFilter needs one value in any list', () => {
    expect(hasAnyFilter(NO_FILTERS)).toBe(false);
    expect(hasAnyFilter({ ...NO_FILTERS, topic: ['ai'] })).toBe(true);
  });
});

describe('copy (verbatim from the prototype)', () => {
  it('describes each focus area by its code', () => {
    expect(Object.keys(FOCUS_DESCRIPTIONS)).toEqual(['FA1', 'FA2', 'FA3', 'FA4']);
    expect(FOCUS_DESCRIPTIONS.FA4).toBe(
      'Brain-computer interfaces, NeuroAI and neural recording: research and companies working on how we understand and connect to the brain.',
    );
  });

  it('offers Private, Members and Anyone with the link', () => {
    expect(VISIBILITY_OPTIONS).toEqual([
      { value: 'PRIVATE', label: 'Private', hint: 'Only you' },
      { value: 'MEMBERS', label: 'Members', hint: 'Anyone signed in to the directory' },
      { value: 'LINK', label: 'Anyone with the link', hint: 'Shareable outside the network' },
    ]);
    expect(visibilityLabel('LINK')).toBe('Anyone with the link');
  });
});

describe('calendar routes', () => {
  it('gives each focus area its slug and page, and reads the slug back', () => {
    expect(['FA1', 'FA2', 'FA3', 'FA4'].map(focusAreaSlug)).toEqual([
      'digital-human-rights',
      'economies-governance',
      'ai-robotics',
      'neurotech',
    ]);
    expect(focusAreaCalendarHref('FA2')).toBe('/events/calendars/focus-areas/economies-governance');
    expect(focusAreaCodeFromSlug('AI-Robotics')).toBe('FA3');
    expect(focusAreaCodeFromSlug('robotics')).toBeNull();
  });

  it('puts the Calendars page and a custom calendar under /events/calendars', () => {
    expect(EVENT_CALENDARS_PATH).toBe('/events/calendars');
    expect(customCalendarHref('cal 1')).toBe('/events/calendars/cal%201');
  });
});

describe('calendarTexts (LAB-3705)', () => {
  const all = (inApp: boolean, email = false) => {
    const { page, empty, card, modal, note, toast } = calendarTexts({ inApp, email });
    return { page, empty: `${empty.title} ${empty.text}`, card, modal: modal.join(' '), note, toast: toast ?? '' };
  };

  it('on: every text promises notices, and none speaks of email', () => {
    Object.entries(all(true)).forEach(([where, text]) => {
      expect([where, text]).toEqual([where, expect.stringMatching(/notified/)]);
      expect([where, text]).toEqual([where, expect.not.stringMatching(/email/i)]);
    });
  });

  it('off: no text promises a notice', () => {
    Object.entries(all(false)).forEach(([where, text]) =>
      expect([where, text]).toEqual([where, expect.not.stringMatching(/notif/i)]),
    );
  });
});

describe('calendarTexts and calendar emails (LAB-3751 v2)', () => {
  const all = (inApp: boolean, email: boolean) => {
    const { page, empty, card, modal, note, toast } = calendarTexts({ inApp, email });
    return { page, empty: `${empty.title} ${empty.text}`, card, modal: modal.join(' '), note, toast: toast ?? '' };
  };

  it('notices and email on: every text promises notices, and all but the All Events card a weekly email', () => {
    Object.entries(all(true, true)).forEach(([where, text]) => {
      expect([where, text]).toEqual([where, expect.stringMatching(/notified/)]);
      if (where !== 'card') expect([where, text]).toEqual([where, expect.stringMatching(/a weekly email/)]);
      expect([where, text]).toEqual([where, expect.not.stringMatching(/won.t get emails|one email a day/)]);
    });
  });

  it('says it in these words', () => {
    expect(calendarTexts({ inApp: true, email: true })).toEqual({
      page: 'Subscribe to a calendar to get notified about its new events and changes to existing ones, and a weekly email with them. Find one below, or create your own.',
      empty: {
        title: 'No calendars yet',
        text: 'Subscribe to a calendar to get notified when it adds an event or an event in it changes, plus a weekly email. Find one below by focus area or city, or create your own from any mix of focus areas, cities and hosts.',
      },
      card: 'No calendars yet. Subscribe to one to get notified about its new events and changes.',
      modal: [
        'Pick what it shows. You’ll get notified about its new events and changes, and a weekly email with them.',
      ],
      note: 'Subscribers get notified when this calendar adds an event or an event in it changes, and get a weekly email with them.',
      toast: "You'll get notified about new events and changes, and a weekly email.",
    });
  });

  it('notices only: the texts of LAB-3705, with no email', () => {
    Object.entries(all(true, false)).forEach(([where, text]) =>
      expect([where, text]).toEqual([where, expect.not.stringMatching(/email/i)]),
    );
  });

  it('email alone: the off texts, which still say no emails come', () => {
    expect(calendarTexts({ inApp: false, email: true })).toEqual(calendarTexts({ inApp: false, email: false }));
    expect(all(false, true).page).toMatch(/You won't get emails/);
  });
});

describe('calendarTexts with the switch unknown (LAB-3751)', () => {
  it('says only what is true whether calendars notify or not', () => {
    const texts = calendarTexts('unknown');
    expect(texts).toEqual({
      page: 'Subscribe to a calendar to keep it in Your calendars and open it any time.',
      empty: {
        title: 'Nothing here yet',
        text: 'Subscribe to a focus area or a city below, or create your own from any mix of focus areas, cities and hosts.',
      },
      card: 'Subscribe to a focus area or a city, or create your own calendar.',
      modal: ['Pick what it shows.'],
      note: 'Subscribing keeps this calendar in Your calendars.',
      toast: null,
    });
    expect(JSON.stringify(texts)).not.toMatch(/notif|email/i);
  });

  it('is neither on nor off', () => {
    expect([calendarsNotify('unknown'), calendarsEmail('unknown')]).toEqual([false, false]);
    expect([calendarsNotify({ inApp: true, email: false }), calendarsEmail({ inApp: true, email: false })]).toEqual([
      true,
      false,
    ]);
    expect([calendarsNotify({ inApp: true, email: true }), calendarsEmail({ inApp: true, email: true })]).toEqual([
      true,
      true,
    ]);
    // `email` alone turns nothing on.
    expect(calendarsEmail({ inApp: false, email: true })).toBe(false);
  });
});
