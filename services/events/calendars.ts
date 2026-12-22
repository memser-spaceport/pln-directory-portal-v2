import { filterEvents, listDay } from './all-events.filters';
import type { AllEventsItem } from './all-events.types';
import type { CalendarFilters, CalendarVisibility } from './calendars.types';
import { focusAreaName } from './focus-areas';

/*
 * Calendars (LAB-3663), ported from the prototype's `calendars.ts` (events-page-redesign, 2026-12-14). The API keeps a
 * calendar's filters only: its upcoming count and next date are counted here, by All Events' own filter over the same
 * list of live and upcoming events, so the numbers always match the page.
 */

export const NO_FILTERS: CalendarFilters = { focus: [], city: [], host: [], topic: [] };

export const hasAnyFilter = (f: CalendarFilters) => f.focus.length + f.city.length + f.host.length + f.topic.length > 0;

/** What each focus area covers, so a visitor who doesn't know PL's vocabulary can tell what they follow. By code. */
export const FOCUS_DESCRIPTIONS: Record<string, string> = {
  FA1: 'Privacy, censorship resistance and digital identity: tools and policy that keep people in control of their data and speech online.',
  FA2: 'Public goods funding, DAOs, DeSci and mechanism design: new ways to fund, govern and coordinate open research and networks.',
  FA3: 'Decentralized AI, agents, open models and robotics: building AI that is verifiable, open and owned by its users.',
  FA4: 'Brain-computer interfaces, NeuroAI and neural recording: research and companies working on how we understand and connect to the brain.',
};

/*
 * What a calendar gives a member, before they make or follow one (LAB-3714). "Your calendars" lists calendars, not their
 * events, so the lines say "open it". The backend sends no email or push for a calendar.
 */
export const CALENDAR_SAVES_LINE =
  "Saves these filters as a calendar in Your calendars. Open it to see matching events. You won't get emails about new ones.";
export const CALENDARS_PAGE_LINE =
  "Subscribe to a calendar to keep it in Your calendars and open it any time. You won't get emails about new events.";
/** Where there is a Subscribe button: true before and after the press. */
export const FOLLOW_LINE = "Subscribing keeps this calendar in Your calendars. You won't get emails about new events.";

export const VISIBILITY_OPTIONS: { value: CalendarVisibility; label: string; hint: string }[] = [
  { value: 'PRIVATE', label: 'Private', hint: 'Only you' },
  { value: 'MEMBERS', label: 'Members', hint: 'Anyone signed in to the directory' },
  { value: 'LINK', label: 'Anyone with the link', hint: 'Shareable outside the network' },
];

export const visibilityLabel = (v: CalendarVisibility) =>
  VISIBILITY_OPTIONS.find((o) => o.value === v)?.label ?? VISIBILITY_OPTIONS[0].label;

/**
 * Whether a calendar's name and description may leave the page (LAB-3667): in its metadata, share cards and embed code.
 * Only a calendar open to anyone with the link; a Private or Members one never, whoever makes the link, its owner too.
 */
export const calendarNameIsPublic = (calendar: { visibility: CalendarVisibility }) => calendar.visibility === 'LINK';

/** The events a calendar holds: All Events' filter with only the calendar's four lists set. */
export function calendarEvents(items: AllEventsItem[], f: CalendarFilters): AllEventsItem[] {
  return filterEvents(
    items,
    { search: '', going: false, featured: false, mode: [], access: [], ...pickFilters(f) },
    new Set(),
  );
}

/**
 * A calendar's upcoming count and next date, over the live and upcoming events All Events has loaded: the date is the
 * soonest list day (today for an event under way), null with none.
 */
export function calendarUpcoming(
  items: AllEventsItem[],
  f: CalendarFilters,
  todayIso: string,
): { count: number; nextDay: string | null } {
  const matching = calendarEvents(items, f);
  const nextDay = matching.reduce<string | null>((soonest, item) => {
    const day = listDay(item, todayIso);
    return soonest === null || day < soonest ? day : soonest;
  }, null);
  return { count: matching.length, nextDay };
}

/** Just the four lists, whatever else the object holds. */
export const pickFilters = (f: CalendarFilters): CalendarFilters => ({
  focus: [...f.focus],
  city: [...f.city],
  host: [...f.host],
  topic: [...f.topic],
});

/** "AI & Robotics · Berlin · Hosted by PL Venture · #ai" */
export const filtersSummary = (f: CalendarFilters) =>
  [
    f.focus.map(focusAreaName).join(', '),
    f.city.join(', '),
    f.host.length ? `Hosted by ${f.host.join(', ')}` : '',
    f.topic.length ? f.topic.map((t) => `#${t}`).join(' ') : '',
  ]
    .filter(Boolean)
    .join(' · ');

const valueSet = (values: string[]) => new Set(values.map((v) => v.trim().toLowerCase()));
const sameSet = (a: string[], b: string[]) => {
  const [x, y] = [valueSet(a), valueSet(b)];
  return x.size === y.size && Array.from(x).every((v) => y.has(v));
};

/** The same filters, whatever their order and case (the API dedupes ignoring case, focus upper-case). */
export const sameFilters = (a: CalendarFilters, b: CalendarFilters) =>
  sameSet(a.focus, b.focus) && sameSet(a.city, b.city) && sameSet(a.host, b.host) && sameSet(a.topic, b.topic);

/**
 * The member's calendar that is exactly this view of focus areas and cities, with no hosts or topics: the header's
 * "Saved as <name>".
 */
export function savedViewCalendar<T extends { filters: CalendarFilters }>(
  created: T[],
  view: { focus: string[]; city: string[] },
): T | undefined {
  return created.find((c) => sameFilters(c.filters, { ...NO_FILTERS, focus: view.focus, city: view.city }));
}
