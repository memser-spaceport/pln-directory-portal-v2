import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';

import { facetOptions, facetValues, toDisplayCity } from './all-events.filters';
import type { AllEventsItem } from './all-events.types';
import type { EventFacet } from './calendars.types';
import type { EventHostMatch } from './event-drawer.types';
import { hostImage } from './event-hosts';
import type { HostSuggestion } from './event-submission.types';

/*
 * The city and host search of the calendar modal (LAB-3713): which rows a text finds, in what order, and what each says.
 * Cities and hosts come from the modal's own live and upcoming events and from every visible event the API lists, past
 * ones too (LAB-3712); hosts also from the directory's members and teams (LAB-3655). A calendar keeps a name only, and
 * All Events matches it ignoring case (it lower-cases and does not trim, so a pick is trimmed before it is saved), so one
 * name is one row whatever its source.
 */

/** The API refuses more values than this in one list, and longer ones. */
export const CALENDAR_VALUES_MAX = 20;
const VALUE_LENGTH_MAX = 120;
/** Event hosts, then directory-only results: at most this many of each. */
const HOST_ROWS_MAX = 8;

export type SearchFacet = 'city' | 'host';

const keyOf = (value: string) => value.trim().toLowerCase();

/** Values once each, trimmed and ignoring case; the first spelling wins. */
export function uniqueIgnoringCase(values: string[]) {
  const seen = new Set<string>();
  return values.filter((v) => {
    const key = keyOf(v);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export const includesIgnoringCase = (values: string[], value: string) => values.some((v) => keyOf(v) === keyOf(value));

/** A city or host that has had an event, or has one coming. */
export interface KnownValue {
  key: string;
  name: string;
  /** Live and upcoming events in the modal's list: 0 means the calendar would open empty. */
  upcoming: number;
  /** Every visible event, past ones too. */
  total: number;
  /** A host's directory profile, as its events give it. */
  match: EventHostMatch | null;
}

/** Every known city or host once: the modal's own, in the pills' spelling, then the API's. */
export function knownValues(facet: SearchFacet, items: AllEventsItem[], listed: EventFacet[]): KnownValue[] {
  const known = new Map<string, KnownValue>();
  const entry = (name: string) => {
    const key = keyOf(name);
    const found = known.get(key) ?? { key, name: name.trim(), upcoming: 0, total: 0, match: null };
    known.set(key, found);
    return found;
  };
  facetOptions(items, facet).forEach(({ value }) => entry(value));
  items.forEach((item) => {
    uniqueIgnoringCase(facetValues(item, facet)).forEach((value) => (entry(value).upcoming += 1));
    if (facet === 'host') item.hosts.forEach(({ name, match }) => (entry(name).match ??= match));
  });
  listed.forEach(({ name, count }) => {
    // The API sends cities as stored ("new york", "Lisbon, Portugal"); All Events shows and filters the display name.
    const shown = facet === 'city' ? toDisplayCity(name) : name.trim();
    if (shown) entry(shown).total += count;
  });
  return Array.from(known.values(), (value) => ({ ...value, total: Math.max(value.total, value.upcoming) }));
}

/** Lower case without accents, so "sao" finds "São Paulo". For finding only: a saved name is matched as it is. */
export const fold = (text: string) => text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

/** How well a name matches: 0 the same, 1 starts with the text, 2 a word starts with it, 3 holds it; null: no match. */
function matchRank(name: string, text: string): number | null {
  const [value, wanted] = [fold(name), fold(text)];
  if (!wanted) return null;
  if (value === wanted) return 0;
  let at = value.indexOf(wanted);
  if (at === -1) return null;
  if (at === 0) return 1;
  for (; at !== -1; at = value.indexOf(wanted, at + 1)) {
    if (!/[\p{L}\p{N}]/u.test(value[at - 1])) return 2;
  }
  return 3;
}

const fits = (name: string) => name.trim().length <= VALUE_LENGTH_MAX;

/** The known values the text finds: best match first, then most upcoming, then most events, then A to Z. */
function findKnown(known: KnownValue[], text: string): KnownValue[] {
  return known
    .flatMap((value) => {
      const rank = fits(value.name) ? matchRank(value.name, text) : null;
      return rank === null ? [] : [{ value, rank }];
    })
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        b.value.upcoming - a.value.upcoming ||
        b.value.total - a.value.total ||
        a.value.name.localeCompare(b.value.name),
    )
    .map(({ value }) => value);
}

/** One row of the dropdown; its name is what a pick saves. */
export interface SearchRow {
  key: string;
  name: string;
  /** A city's count at the right, a host's second line. */
  detail: string;
  /** A host's picture; null for a city, which has none. */
  picture: { src: string; round: boolean } | null;
}

/** "3 upcoming" when any are, else "12 past events": whether the calendar would open empty. */
function countText({ upcoming, total }: Pick<KnownValue, 'upcoming' | 'total'>): string {
  if (upcoming > 0) return `${upcoming} upcoming`;
  return `${total} past ${total === 1 ? 'event' : 'events'}`;
}

export function cityRows(known: KnownValue[], text: string): SearchRow[] {
  return findKnown(known, text).map((city) => ({
    key: city.key,
    name: city.name,
    detail: countText(city),
    picture: null,
  }));
}

/** "Team" for a team, else the member's team, else "Member"; "2 profiles" when several share the name. */
function profileText(profiles: HostSuggestion[]): string | null {
  if (profiles.length > 1) return `${profiles.length} profiles`;
  const [profile] = profiles;
  if (!profile) return null;
  return profile.kind === 'team' ? 'Team' : (profile.team ?? 'Member');
}

function hostRow(name: string, event: KnownValue | undefined, profiles: HostSuggestion[]): SearchRow {
  // Several profiles share the name, and the calendar matches them all: no one's picture.
  const match = profiles.length > 1 ? null : (profiles[0] ?? event?.match ?? null);
  return {
    key: keyOf(name),
    name,
    detail: [profileText(profiles), event && countText(event)].filter(Boolean).join(' · '),
    picture: { src: match ? hostImage({ name, match }) : getDefaultAvatar(name), round: match?.kind === 'member' },
  };
}

/**
 * Event hosts first, then the directory's other members and teams in the API's order, so an answer that comes late adds
 * rows below and moves none. A name in both is one row, in the events' spelling.
 */
export function hostRows(known: KnownValue[], directory: HostSuggestion[], text: string): SearchRow[] {
  const profiles = new Map<string, HostSuggestion[]>();
  directory
    .filter(({ name }) => fits(name))
    .forEach((profile) => {
      const key = keyOf(profile.name);
      profiles.set(key, [...(profiles.get(key) ?? []), profile]);
    });
  const hosts = findKnown(known, text).slice(0, HOST_ROWS_MAX);
  const shown = new Set(hosts.map((host) => host.key));
  const others = Array.from(profiles)
    .filter(([key]) => !shown.has(key))
    .slice(0, HOST_ROWS_MAX);
  return [
    ...hosts.map((host) => hostRow(host.name, host, profiles.get(host.key) ?? [])),
    ...others.map(([key, same]) => {
      const event = known.find((value) => value.key === key);
      return hostRow(event?.name ?? same[0].name.trim(), event, same);
    }),
  ];
}

/** `off`: not asked (a city, or under 2 letters). */
export type LookupState = 'off' | 'loading' | 'failed' | 'ready';

/** What the dropdown says under its rows, if anything, and the lookups "Try again" asks again. */
export interface SearchStatus {
  line: string;
  hint?: string;
  retry?: { facets: boolean; directory: boolean };
}

const NO_RESULTS_HINT: Record<SearchFacet, string> = {
  city: 'You can pick any city that has had an event.',
  host: 'You can pick past hosts, members and teams.',
};

/** Loading first, then what failed; "No results" only once every lookup has answered. */
export function searchStatus(
  facet: SearchFacet,
  { text, rows, facets, directory }: { text: string; rows: number; facets: LookupState; directory: LookupState },
): SearchStatus | null {
  if (directory === 'loading' && rows > 0) return { line: 'Searching members and teams…' };
  if (directory === 'loading' || facets === 'loading') return { line: 'Searching…' };
  const retry = { facets: facets === 'failed', directory: directory === 'failed' };
  if (retry.facets && retry.directory) return { line: 'Could not load all hosts.', retry };
  if (retry.facets) return { line: `Could not load past ${facet === 'city' ? 'cities' : 'hosts'}.`, retry };
  if (retry.directory) return { line: 'Could not search members and teams.', retry };
  if (rows > 0) return null;
  if (facet === 'host' && directory === 'off') return { line: 'Type 2 or more letters to search members and teams.' };
  return { line: `No results for “${text.trim()}”`, hint: NO_RESULTS_HINT[facet] };
}
