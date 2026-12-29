import { decodeFilterValues } from '@/services/filters';

import type { AllEventsItem } from './all-events.types';
import type { EventMode } from './event-drawer.types';
import { ACCESS_COPY } from './event-facts';
import { FOCUS_AREA_CODES, focusAreaName } from './focus-areas';

/*
 * The All Events page's pure views over the loaded events (LAB-3247, design D4): filtering, day groups, cities and
 * Near you. Everything happens in the browser over one array, so a filter never makes a request.
 */

/**
 * The rail's Mode labels, which are also what the `mode` param stores. An online event is "Online", the word its card
 * and drawer use (LAB-3370; the events service calls it Virtual).
 */
export const MODE_LABEL: Record<EventMode, string> = { 'In-Person': 'In person', Virtual: 'Online', Hybrid: 'Hybrid' };

/** The params that count as applied filters. `view`, `cal`, `when`, `year` and `event` are page state, not filters. */
export const FILTER_PARAMS = [
  'search',
  'going',
  'featured',
  'mode',
  'access',
  'focus',
  'topic',
  'city',
  'host',
] as const;
export type FilterParam = (typeof FILTER_PARAMS)[number];
export const isFilterParam = (key: string): key is FilterParam => (FILTER_PARAMS as readonly string[]).includes(key);

/** `?when=past` shows the events that have ended, in List and Map (LAB-3418); anything else is Live & upcoming. */
export const WHEN_PARAM = 'when';
export const WHEN_PAST = 'past';
/** `?year=2025` narrows Past to one year (LAB-3418). */
export const YEAR_PARAM = 'year';
/**
 * `?month=2026-03`: the month the Calendar shows (LAB-3460). Not in the filter store: the calendar writes it itself. Never
 * in an Embed link: an embed opens on today.
 */
export const MONTH_PARAM = 'month';

/**
 * The Schedule view's `view` value (LAB-3665). Its key in the code stays `calendar`, its name until then, and so does
 * its analytics value. Every address the page writes says `schedule`; `calendar` still opens it, so old links and
 * embeds keep working.
 */
export const SCHEDULE_VIEW_PARAM = 'schedule';

/**
 * The view an address's `view` value names: `schedule` is the Schedule view (`calendar`). The old `view=calendar` is
 * that key already, so it reads as the Schedule view with no mapping of its own.
 */
export function readViewParam(value: string | null | undefined): string | null {
  return value === SCHEDULE_VIEW_PARAM ? 'calendar' : (value ?? null);
}

/** A view's `view` value in an address the page writes: `schedule` for the Schedule view, else the view itself. */
export function viewParamValue(view: string): string {
  return view === 'calendar' ? SCHEDULE_VIEW_PARAM : view;
}

/**
 * The part of the address the server's HTML is made from, as a query (LAB-3418): on a link to Past, all of the page's
 * state but the open event, so the page is Past from its first paint. Empty for any other address: its HTML is the plain
 * page, and the browser reads the address itself.
 */
export function pastLandingQuery(searchParams: Record<string, string | string[] | undefined>): string {
  const query = new URLSearchParams();
  ['view', 'cal', WHEN_PARAM, YEAR_PARAM, ...FILTER_PARAMS].forEach((key) => {
    const value = [searchParams[key]].flat()[0];
    if (value) query.set(key, value);
  });
  return query.get(WHEN_PARAM) === WHEN_PAST && readViewParam(query.get('view')) !== 'calendar' ? query.toString() : '';
}

/** The embed page's address (LAB-3352). */
export const EVENTS_EMBED_PATH = '/events/embed';

/**
 * What an embed link carries (LAB-3352): the view, the calendar mode, Past and its year (LAB-3418) and every filter but
 * "Events I'm going to", which needs a signed-in member. Never the open event. In the page's own order, so a copied link
 * reads like the address.
 */
export const EMBED_PARAMS = [
  'view',
  'cal',
  WHEN_PARAM,
  YEAR_PARAM,
  ...FILTER_PARAMS.filter((key) => key !== 'going'),
] as const;

/**
 * The embed link's one choice that isn't the page's state (LAB-3392): with `details=labos` an event opens on LabOS in
 * a new tab; without it, its details open in the embed's own drawer.
 */
export const EMBED_DETAILS_PARAM = 'details';
export const EMBED_DETAILS_ON_LABOS = 'labos';

/** The embed link with the host's choice to open events on LabOS (LAB-3392); unchanged for the default. */
export function withEmbedDetails(link: string, onLabOs: boolean): string {
  if (!onLabOs) return link;
  return `${link}${link.includes('?') ? '&' : '?'}${EMBED_DETAILS_PARAM}=${EMBED_DETAILS_ON_LABOS}`;
}

/** An event on the All Events page, its drawer open: where the embed sends a reader to LabOS. */
export const allEventsEventHref = (uid: string) => `/events/all?event=${encodeURIComponent(uid)}`;

/** The query of the embed link for the page's address, without a leading `?`; empty for the plain List. */
export function embedQuery(params: URLSearchParams): string {
  const next = new URLSearchParams();
  EMBED_PARAMS.forEach((key) => {
    const value = params.get(key);
    // An address that still says `view=calendar` gives `view=schedule` (LAB-3665).
    if (value) next.set(key, key === 'view' ? viewParamValue(value) : value);
  });
  return next.toString();
}

/** A filter param's values as analytics records them: the decoded list, `['true']` for a toggle, the search text. */
export function filterValues(key: FilterParam, value: string | null | undefined): string[] {
  if (isFacetKey(key)) return decodeFilterValues(value ?? undefined);
  return value ? [value] : [];
}

/**
 * The rail's lists of values, in the prototype's order (LAB-3540 section 0.4): Focus area, Host, City, Topic, Mode,
 * Access type. Focus area holds the events portal's focus area codes and Topic every other tag (LAB-3404). Access,
 * Focus area, Topic and Host come from the event's details, which the events service fills by its details sync; an
 * event without them simply has no value there.
 */
export const FACET_KEYS = ['focus', 'host', 'city', 'topic', 'mode', 'access'] as const;
export type FacetKey = (typeof FACET_KEYS)[number];
const isFacetKey = (key: string): key is FacetKey => (FACET_KEYS as readonly string[]).includes(key);

export type AllEventsFilters = { search: string; going: boolean; featured: boolean } & Record<FacetKey, string[]>;

export function readFilters(params: URLSearchParams): AllEventsFilters {
  return {
    search: params.get('search')?.trim() ?? '',
    going: params.get('going') === 'true',
    featured: params.get('featured') === 'true',
    mode: decodeFilterValues(params.get('mode')),
    access: decodeFilterValues(params.get('access')),
    focus: decodeFilterValues(params.get('focus')),
    topic: decodeFilterValues(params.get('topic')),
    city: decodeFilterValues(params.get('city')),
    host: decodeFilterValues(params.get('host')),
  };
}

/** The filters the page's pill rows show (LAB-3576): Focus area and City. */
export const QUICK_FILTER_KEYS = ['focus', 'city'] as const;

/**
 * One per applied value. `quick: false` leaves out the filters the pill rows show (Focus area and City), as "More
 * filters" and the phone Filters button count them (LAB-3576); the embed's and share's counts take every filter.
 */
export function countAppliedFilters(params: URLSearchParams, { quick = true }: { quick?: boolean } = {}): number {
  const f = readFilters(params);
  const keys: readonly FacetKey[] = quick
    ? FACET_KEYS
    : FACET_KEYS.filter((key) => !(QUICK_FILTER_KEYS as readonly string[]).includes(key));
  return (f.search ? 1 : 0) + (f.going ? 1 : 0) + (f.featured ? 1 : 0) + keys.reduce((n, key) => n + f[key].length, 0);
}

/**
 * The `access` param's value for an event that takes RSVPs. It reads "RSVP" (LAB-3407), but links and embeds made when
 * it read "Free" are on other sites, so the value in the address stays.
 */
const RSVP_ACCESS_VALUE = 'Free';
const RSVP_ACCESS_LABEL = 'RSVP';

/**
 * The values an event has for a facet: the words its card and drawer use ("Invite only", "In person"), except that a
 * focus area is its code and RSVP access is `RSVP_ACCESS_VALUE`. `facetLabel` gives what a reader sees.
 */
export function facetValues(item: AllEventsItem, key: FacetKey): string[] {
  switch (key) {
    case 'mode':
      return item.mode ? [MODE_LABEL[item.mode]] : [];
    case 'access':
      if (!item.access) return [];
      return [item.access === 'FREE w/ RSVP' ? RSVP_ACCESS_VALUE : ACCESS_COPY[item.access].main];
    case 'focus':
      return item.focusAreas;
    case 'topic':
      return item.tags;
    case 'host':
      return item.hosts.map((host) => host.name);
    case 'city':
      return item.city ? [item.city] : [];
  }
}

/**
 * What a reader sees for a facet's value: a focus area's name for its code (LAB-3404), "RSVP" for RSVP access
 * (LAB-3407), any other value as it is.
 */
export function facetLabel(key: FacetKey, value: string): string {
  if (key === 'focus') return focusAreaName(value);
  if (key === 'access' && value.toLowerCase() === RSVP_ACCESS_VALUE.toLowerCase()) return RSVP_ACCESS_LABEL;
  return value;
}

/** An applied filter as All Events shows it: a chip on the page, a label in Share and Embed. */
export interface Chip {
  key: string;
  /** The one value a chip removes from a multi-value filter; undefined removes the whole param. */
  value?: string;
  label: string;
}

/** "Events I'm going to", and on Past "Events I went to" (P14): the same filter, `?going=`, in the tense of the tab. */
export const goingFilterLabel = (past: boolean) => (past ? 'Events I went to' : "Events I'm going to");

/**
 * Every applied filter as a chip. The city is left out when the city header already says it. `focus: false` and
 * `city: false` leave those out too: on the page their pill rows show them (LAB-3540 section 1, LAB-3576); the Embed
 * dialog's scope keeps them.
 */
export function appliedChips(
  params: URLSearchParams,
  scopedCity: string | null,
  past = false,
  { focus = true, city = true }: { focus?: boolean; city?: boolean } = {},
): Chip[] {
  const f = readFilters(params);
  const chips: Chip[] = [];
  if (f.search) chips.push({ key: 'search', label: `“${f.search}”` });
  if (f.going) chips.push({ key: 'going', label: goingFilterLabel(past) });
  if (f.featured) chips.push({ key: 'featured', label: 'Featured events' });
  FACET_KEYS.forEach((key) => {
    if (key === 'city' && (scopedCity || !city)) return;
    if (key === 'focus' && !focus) return;
    f[key].forEach((value) => chips.push({ key, value, label: facetLabel(key, value) }));
  });
  return chips;
}

/**
 * A facet's options with how many events carry each, most first. Focus areas keep the events portal's order instead,
 * as the pill row has them (LAB-3540).
 */
export function facetOptions(items: AllEventsItem[], key: FacetKey) {
  const counts = new Map<string, number>();
  items.forEach((item) => facetValues(item, key).forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1)));
  const rank = (value: string) => FOCUS_AREA_CODES.indexOf(value);
  return Array.from(counts, ([value, count]) => ({ value, count, disabled: false })).sort((a, b) =>
    key === 'focus'
      ? rank(a.value) - rank(b.value)
      : b.count - a.count || facetLabel(key, a.value).localeCompare(facetLabel(key, b.value)),
  );
}

function matchesSearch(item: AllEventsItem, search: string): boolean {
  const q = search.trim().toLowerCase();
  if (!q) return true;
  return [
    item.name,
    item.city ?? '',
    ...item.hosts.map((host) => host.name),
    ...item.focusAreas.map(focusAreaName),
    ...item.tags,
  ].some((v) => v.toLowerCase().includes(q));
}

function matchesFacet(item: AllEventsItem, key: FacetKey, selected: string[]): boolean {
  if (!selected.length) return true;
  const wanted = selected.map((v) => v.toLowerCase());
  return facetValues(item, key).some((v) => wanted.includes(v.toLowerCase()));
}

/** Values within one filter are OR; filters together are AND (the events app's rule). */
export function filterEvents(items: AllEventsItem[], f: AllEventsFilters, goingUids: Set<string>): AllEventsItem[] {
  return items.filter(
    (item) =>
      (!f.going || goingUids.has(item.uid)) &&
      (!f.featured || item.featured) &&
      matchesSearch(item, f.search) &&
      FACET_KEYS.every((key) => matchesFacet(item, key, f[key])),
  );
}

/* ---------- Days ---------- */

/** The viewer's local day, "2026-12-03". */
export function localIso(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** Noon on that day, so a calendar day never slips across a DST change. */
/** An ISO day at local noon, so day arithmetic never trips over a daylight-saving change. */
export const atNoon = (isoDay: string) => new Date(`${isoDay}T12:00:00`);

/** "Dec 3". */
export const shortDate = (isoDay: string) =>
  atNoon(isoDay).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** Where an event sits in the list: its first day, or today if it is already under way. */
export function listDay(item: AllEventsItem, todayIso: string): string {
  return item.startDay < todayIso ? todayIso : item.startDay;
}

/** Events grouped by their list day, soonest first; within a day, earliest start first. */
export function groupByDay(items: AllEventsItem[], todayIso: string): { day: string; events: AllEventsItem[] }[] {
  const sorted = [...items].sort(
    (a, b) =>
      listDay(a, todayIso).localeCompare(listDay(b, todayIso)) ||
      new Date(a.startDate).getTime() - new Date(b.startDate).getTime(),
  );
  return sorted.reduce<{ day: string; events: AllEventsItem[] }[]>((days, item) => {
    const day = listDay(item, todayIso);
    const last = days[days.length - 1];
    if (last?.day === day) last.events.push(item);
    else days.push({ day, events: [item] });
    return days;
  }, []);
}

const yearOf = (isoDay: string) => isoDay.slice(0, 4);

/** The year in the address; null for none, or for anything but four digits. */
export function readYear(params: URLSearchParams): string | null {
  const year = params.get(YEAR_PARAM) ?? '';
  return /^\d{4}$/.test(year) ? year : null;
}

/** `?year=all`: Past with every year (LAB-3540). */
export const YEAR_ALL = 'all';
/** No `year`: Past opens on its most recent events, "Most recent" in the year menu (LAB-3540 section 8). */
export const YEAR_RECENT = 'recent';
/** How many events "Most recent" shows. */
export const RECENT_PAST_COUNT = 10;

/** Past's choice in the year menu: a year, `all`, else `recent` (no `year`, or one that is not 4 digits). */
export function readPastYear(params: URLSearchParams): string {
  return readYear(params) ?? (params.get(YEAR_PARAM) === YEAR_ALL ? YEAR_ALL : YEAR_RECENT);
}

/** The years that have a past event, newest first. An event's year is that of its first day, as the list groups it. */
export function pastYears(items: AllEventsItem[]): string[] {
  return Array.from(new Set(items.map((item) => yearOf(item.startDay))))
    .sort()
    .reverse();
}

/** The events of one year; every event without one. */
export function inYear(items: AllEventsItem[], year: string | null): AllEventsItem[] {
  return year ? items.filter((item) => yearOf(item.startDay) === year) : items;
}

/** Past (LAB-3418): newest first, by first day and then by start. */
export function sortPast(items: AllEventsItem[]): AllEventsItem[] {
  return [...items].sort(
    (a, b) => b.startDay.localeCompare(a.startDay) || new Date(b.startDate).getTime() - new Date(a.startDate).getTime(),
  );
}

/** Past events grouped by their first day, newest first: nothing is under way, so no event moves to today. */
export function groupPastByDay(items: AllEventsItem[]): { day: string; events: AllEventsItem[] }[] {
  return sortPast(items).reduce<{ day: string; events: AllEventsItem[] }[]>((days, item) => {
    const last = days[days.length - 1];
    if (last?.day === item.startDay) last.events.push(item);
    else days.push({ day: item.startDay, events: [item] });
    return days;
  }, []);
}

/**
 * "Day 2 of 5" for a multi-day event on a given day; empty for a one-day event. The day can be outside the span: it is
 * the viewer's, who may be east of the event on its last day, or have left the page open past its end.
 */
export function dayOfSpan(item: AllEventsItem, isoDay: string): string {
  if (item.endDay <= item.startDay) return '';
  const dayMs = 86_400_000;
  const total = Math.round((atNoon(item.endDay).getTime() - atNoon(item.startDay).getTime()) / dayMs) + 1;
  const n = Math.round((atNoon(isoDay).getTime() - atNoon(item.startDay).getTime()) / dayMs) + 1;
  return `Day ${Math.min(Math.max(n, 1), total)} of ${total}`;
}

/** Luma's date column: "Today" / "Tomorrow" / "Dec 3", with the weekday under it. */
export function dayHeading(isoDay: string, todayIso: string): { label: string; weekday: string } {
  const d = atNoon(isoDay);
  const weekday = d.toLocaleDateString('en-US', { weekday: 'long' });
  const tomorrow = atNoon(todayIso);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (isoDay === todayIso) return { label: 'Today', weekday };
  if (isoDay === localIso(tomorrow)) return { label: 'Tomorrow', weekday };
  return { label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), weekday };
}

/** "Dec 1 – 5", "Nov 30 – Dec 2", "Jan 14". */
export function spanLabel(startDay: string, endDay: string): string {
  const s = atNoon(startDay);
  const e = atNoon(endDay);
  if (startDay === endDay) return shortDate(startDay);
  if (s.getFullYear() === e.getFullYear() && s.getMonth() === e.getMonth())
    return `${shortDate(startDay)} – ${e.getDate()}`;
  return `${shortDate(startDay)} – ${shortDate(endDay)}`;
}

/** A past day's heading (LAB-3418): as `dayHeading`, with the year outside this one ("Nov 12, 2025"). */
export function pastDayHeading(isoDay: string, todayIso: string): { label: string; weekday: string } {
  const heading = dayHeading(isoDay, todayIso);
  return yearOf(isoDay) === yearOf(todayIso) ? heading : { ...heading, label: `${heading.label}, ${yearOf(isoDay)}` };
}

/**
 * A past span (LAB-3418): as `spanLabel`, with the year outside this one ("Dec 1 – 5, 2025"); a span over New Year
 * carries a year on each end ("Dec 30, 2025 – Jan 2, 2026").
 */
export function pastSpanLabel(startDay: string, endDay: string, todayIso: string): string {
  const [from, to] = [yearOf(startDay), yearOf(endDay)];
  if (from !== to) return `${shortDate(startDay)}, ${from} – ${shortDate(endDay)}, ${to}`;
  return from === yearOf(todayIso) ? spanLabel(startDay, endDay) : `${spanLabel(startDay, endDay)}, ${from}`;
}

/** A card's start in the event's time zone: "9:00 AM UTC+5:30". Empty for an all-day event. */
export const startLabel = (item: AllEventsItem) => [item.startTime, item.zone].filter(Boolean).join(' ');

/** "6:00 PM – 9:00 PM" in the event's time zone; the start alone when it ends when it starts. Empty when all-day. */
export const timeRange = (item: AllEventsItem) =>
  item.endTime && item.endTime !== item.startTime ? `${item.startTime} – ${item.endTime}` : item.startTime;

/**
 * A Near you tile's when: "Thu, Nov 19 · 6:00 PM"; a multi-day event reads its span ("Tue, Dec 1 – 5"); an all-day
 * event reads its day with no time.
 */
export function whenLine(item: AllEventsItem, todayIso: string): string {
  const weekdayDate = (iso: string) =>
    atNoon(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  if (item.startDay !== item.endDay) {
    if (item.startDay < todayIso) return `Today · ${dayOfSpan(item, todayIso)}`;
    return `${weekdayDate(item.startDay).split(',')[0]}, ${spanLabel(item.startDay, item.endDay)}`;
  }
  return [item.startDay === todayIso ? 'Today' : weekdayDate(item.startDay), item.startTime]
    .filter(Boolean)
    .join(' · ');
}

/* ---------- Cities ---------- */

/** The Browse by city band shows this many; "All N cities" opens the rest. */
export const MAIN_CITY_COUNT = 5;

export interface CitySummary {
  city: string;
  eventCount: number;
  startDay: string;
  endDay: string;
  /** "UTC+0", from the city's first event that has a time. Empty when every event there is all-day. */
  zone: string;
}

/** Every city with something coming up, most events first, then the one whose events start first. */
export function topCities(items: AllEventsItem[]): CitySummary[] {
  const byCity = new Map<string, AllEventsItem[]>();
  items.forEach((item) => {
    if (item.city) byCity.set(item.city, [...(byCity.get(item.city) ?? []), item]);
  });
  return Array.from(byCity, ([city, list]) => {
    const first = [...list].sort((a, b) => a.startDay.localeCompare(b.startDay))[0];
    return {
      city,
      eventCount: list.length,
      startDay: first.startDay,
      endDay: list.reduce((m, e) => (e.endDay > m ? e.endDay : m), first.endDay),
      zone: list.find((e) => e.zone)?.zone ?? '',
    };
  }).sort(
    (a, b) => b.eventCount - a.eventCount || a.startDay.localeCompare(b.startDay) || a.city.localeCompare(b.city),
  );
}

/**
 * The UTC offset every event shares ("UTC+1"), else null: the city header says "Times in <city> time" only when the
 * whole list is in one offset (P13). A city's events can sit either side of a clock change, or be online elsewhere.
 */
export function sharedZone(items: AllEventsItem[]): string | null {
  // An all-day event has no zone and no times to read, so it never breaks the header.
  const timed = items.filter((item) => item.zone);
  const zone = timed[0]?.zone;
  return zone && timed.every((item) => item.zone === zone) ? zone : null;
}

/** The span and the zone of one city's past events, newest first (LAB-3418); undefined with none. */
export function pastCitySummary(city: string, items: AllEventsItem[]): CitySummary | undefined {
  if (!items.length) return undefined;
  return {
    city,
    eventCount: items.length,
    startDay: items.reduce((m, e) => (e.startDay < m ? e.startDay : m), items[0].startDay),
    endDay: items.reduce((m, e) => (e.endDay > m ? e.endDay : m), items[0].endDay),
    zone: items.find((e) => e.zone)?.zone ?? '',
  };
}

/**
 * The city the All Events page shows for a gathering name, and filters on:
 * "Lisbon, Portugal" → "Lisbon"; "new york" → "New York". "Others" and "Online" are not cities.
 */
export function toDisplayCity(raw: string | null | undefined): string | null {
  const head = (raw ?? '').split(',')[0]?.trim() ?? '';
  if (!head || head.toLowerCase() === 'others' || head.toLowerCase() === 'online') return null;
  return head === head.toLowerCase() ? head.replace(/(^|[\s-])(\p{L})/gu, (m) => m.toUpperCase()) : head;
}

/** "Lisbon", "lisbon, portugal" and " LISBON " all mean the same city. */
export function cityKeyOf(text: string | null | undefined): string | null {
  const head = (text ?? '').split(',')[0]?.trim().toLowerCase();
  return head || null;
}

/**
 * Near you: up to 3 upcoming in-person or hybrid events in the member's profile city, soonest first, how many there are
 * in all (`total`), and the city as the events name it. Null when nothing matches, so the section doesn't show.
 */
export function nearYou(
  items: AllEventsItem[],
  memberCity: string | null | undefined,
): { city: string; events: AllEventsItem[]; total: number } | null {
  const key = cityKeyOf(memberCity);
  if (!key) return null;
  const events = items
    .filter((item) => item.cityKey === key && item.mode !== 'Virtual')
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  return events.length ? { city: events[0].city as string, events: events.slice(0, 3), total: events.length } : null;
}
