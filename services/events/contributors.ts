import { decodeFilterValues } from '@/services/filters/decodeFilterValues';

import { FOCUS_AREA_CODES } from './focus-areas';
import {
  CONTRIBUTOR_REGIONS,
  type Contributor,
  type ContributorCounts,
  type ContributorLastEvent,
  type ContributorPerson,
  type ContributorsResponse,
  type ContributorsSummary,
  type ContributorsTileSummary,
  type ContributorTeam,
} from './contributors.types';

/*
 * The Event contributors page's rules (LAB-3646), client-safe: the tab, the filters, the rail's options and the card
 * lines. The page and the All Events tiles both read the API body through here.
 */

export type ContributorsTab = 'people' | 'teams';

/** `?tab=teams` opens Teams; anything else is People. */
export const readContributorsTab = (value: string | null | undefined): ContributorsTab =>
  value === 'teams' ? 'teams' : 'people';

/** The rail's Contributed as labels; the `role` param holds these. */
export const CONTRIBUTOR_ROLES = ['Hosts', 'Speakers', 'Sponsors'] as const;
export type ContributorRoleLabel = (typeof CONTRIBUTOR_ROLES)[number];

/** The page's filter keys, in the rail's order. Only `search` is free text. */
export const CONTRIBUTOR_FILTER_KEYS = ['search', 'role', 'focus', 'region'] as const;
export type ContributorFilterKey = (typeof CONTRIBUTOR_FILTER_KEYS)[number];

/** The keys shown as chips: search shows in its own field. */
export const CONTRIBUTOR_CHIP_KEYS = ['role', 'focus', 'region'] as const;
export type ContributorChipKey = (typeof CONTRIBUTOR_CHIP_KEYS)[number];

export interface ContributorFilters {
  search: string;
  roles: string[];
  focus: string[];
  regions: string[];
}

export function readContributorFilters(params: URLSearchParams): ContributorFilters {
  return {
    search: (params.get('search') ?? '').trim(),
    roles: decodeFilterValues(params.get('role')),
    focus: decodeFilterValues(params.get('focus')),
    regions: decodeFilterValues(params.get('region')),
  };
}

/** The rail's applied-filters badge: one per key in use. */
export const countContributorFilters = (params: URLSearchParams): number =>
  CONTRIBUTOR_FILTER_KEYS.filter((key) => !!params.get(key)).length;

export const isPerson = (contributor: Contributor): contributor is ContributorPerson => 'image' in contributor;

/** A person's "Role · Team", the role or the team alone when one is missing; null for both missing or a team. */
/** Directory data has placeholder roles and team names like "--"; a value with no letter or digit is no value. */
const hasWords = (value: string | null | undefined): value is string => !!value && /[\p{L}\p{N}]/u.test(value);

export function contributorSubLine(contributor: Contributor): string | null {
  if (!isPerson(contributor)) return null;
  const parts = [contributor.role, contributor.team?.name].filter(hasWords).map((part) => part.trim());
  return parts.length ? parts.join(' · ') : null;
}

/** Whether the contributor did this role on at least one event. */
export function contributedAs(contributor: Contributor, role: string): boolean {
  if (role === 'Hosts') return contributor.hosted > 0;
  if (role === 'Speakers') return contributor.spoke > 0;
  if (role === 'Sponsors') return contributor.sponsored > 0;
  return false;
}

/** "Host · Speaker · Sponsor", each role with a count over 0. */
export function contributorRoleLine(contributor: Contributor): string {
  return [contributor.hosted > 0 && 'Host', contributor.spoke > 0 && 'Speaker', contributor.sponsored > 0 && 'Sponsor']
    .filter(Boolean)
    .join(' · ');
}

/** Search matches the name, a person's role and team line, and the city. */
function matchesSearch(contributor: Contributor, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  return [contributor.name, contributorSubLine(contributor), contributor.city].some(
    (value) => !!value && value.toLowerCase().includes(q),
  );
}

/** Each filter narrows the list; the values inside one filter widen it (any of them). */
export function matchesContributorFilters(contributor: Contributor, filters: ContributorFilters): boolean {
  return (
    matchesSearch(contributor, filters.search) &&
    (!filters.roles.length || filters.roles.some((role) => contributedAs(contributor, role))) &&
    (!filters.focus.length || contributor.focusAreas.some((code) => filters.focus.includes(code))) &&
    (!filters.regions.length || contributor.regions.some((region) => filters.regions.includes(region)))
  );
}

export function filterContributors<T extends Contributor>(list: T[], filters: ContributorFilters): T[] {
  return list.filter((contributor) => matchesContributorFilters(contributor, filters));
}

export interface ContributorOption {
  value: string;
  count: number;
  disabled: false;
}

/**
 * Options with their counts over the tab's whole list. An option nobody matches is left out, unless it is selected: a
 * value ticked on the other tab stays, with its count of 0, so it can be seen and unticked.
 */
function options(
  list: Contributor[],
  values: readonly string[],
  has: (c: Contributor, v: string) => boolean,
  selected: readonly string[],
) {
  return values
    .map((value): ContributorOption => ({ value, count: list.filter((c) => has(c, value)).length, disabled: false }))
    .filter((option) => option.count > 0 || selected.includes(option.value));
}

export function contributorOptions(
  list: Contributor[],
  selected: Pick<ContributorFilters, 'roles' | 'focus' | 'regions'> = { roles: [], focus: [], regions: [] },
) {
  return {
    role: options(list, CONTRIBUTOR_ROLES, contributedAs, selected.roles),
    focus: options(list, FOCUS_AREA_CODES, (c, code) => c.focusAreas.includes(code), selected.focus),
    region: options(list, CONTRIBUTOR_REGIONS, (c, region) => c.regions.includes(region), selected.regions),
  };
}

/** The events app's catch-all gathering name, which the API can send as a city. */
export const OTHERS_CITY = 'Others';

/**
 * The card's "Last: Lisbon", "Online" for an online event, and "Next: Berlin" when that event has not started yet.
 * Null with no event, or an event that is not online and has no city (or only "Others").
 */
export function contributorEventLine(contributor: Contributor, now: number): string | null {
  const event = contributor.lastEvent;
  if (!event) return null;
  const city = event.city?.trim();
  // "Others" is the events app's catch-all gathering, not a place (LAB-3645): treat it as no city.
  const place = event.online ? 'Online' : city && city.toLowerCase() !== OTHERS_CITY.toLowerCase() ? city : null;
  if (!place) return null;
  const start = new Date(event.startDate).getTime();
  return `${Number.isFinite(start) && start > now ? 'Next' : 'Last'}: ${place}`;
}

const tileSummary = (list: Contributor[], picture: (c: Contributor) => string | null): ContributorsTileSummary => ({
  total: list.length,
  hosted: list.filter((c) => c.hosted > 0).length,
  images: list
    .map((c) => ({ uid: c.uid, src: picture(c)?.trim() ?? '' }))
    .filter((image) => !!image.src)
    .slice(0, 4),
});

/** The All Events tiles: counts, and the first four (API order) with a photo or a logo. */
export function toContributorsSummary(body: ContributorsResponse): ContributorsSummary {
  return {
    people: tileSummary(body.people, (c) => (c as ContributorPerson).image),
    teams: tileSummary(body.teams, (c) => (c as ContributorTeam).logo),
  };
}

/** The All Events lede (LAB-3654): the same totals the tiles print, so the two never disagree. */
export function toContributorCounts(body: ContributorsResponse): ContributorCounts {
  const summary = toContributorsSummary(body);
  return { teams: summary.teams.total, people: summary.people.total };
}

type Row = Record<string, unknown>;

const num = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : 0);
const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null);
const strings = (value: unknown) =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
const isRow = (value: unknown): value is Row => !!value && typeof value === 'object';

function toBase(row: Row) {
  return {
    uid: String(row.uid),
    name: String(row.name ?? ''),
    city: text(row.city),
    hosted: num(row.hosted),
    spoke: num(row.spoke),
    sponsored: num(row.sponsored),
    events: num(row.events),
    focusAreas: strings(row.focusAreas),
    regions: strings(row.regions),
    lastEvent: isRow(row.lastEvent) ? (row.lastEvent as unknown as ContributorLastEvent) : null,
  };
}

/** The API body with its arrays and counts made safe; throws when the lists are missing. */
export function parseContributorsResponse(body: unknown): ContributorsResponse {
  if (!isRow(body) || !Array.isArray(body.people) || !Array.isArray(body.teams)) {
    throw new Error('Contributors have an unexpected shape');
  }
  return {
    windowStart: text(body.windowStart),
    people: body.people.filter(isRow).map((row) => ({
      ...toBase(row),
      image: text(row.image),
      role: text(row.role),
      team: isRow(row.team) ? { uid: String(row.team.uid), name: String(row.team.name ?? '') } : null,
    })),
    teams: body.teams.filter(isRow).map((row) => ({ ...toBase(row), logo: text(row.logo) })),
  };
}
