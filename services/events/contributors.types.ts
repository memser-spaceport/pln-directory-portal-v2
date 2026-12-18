/**
 * Event contributors (LAB-3627): members and teams with a host, speaker or sponsor mark on an event, counted over all
 * time, from `GET /v1/irl/contributors` (LAB-3645). Counts are distinct events per role; `events` is the distinct
 * events with any role.
 */

/** The five regions the API puts a contributor in, in the rail's order. */
export const CONTRIBUTOR_REGIONS = [
  'Europe',
  'North America',
  'Asia-Pacific',
  'Latin America',
  'Africa & Middle East',
] as const;

/** The contributor's most recent event (or its next one, when that is the latest). */
export interface ContributorLastEvent {
  uid: string;
  name: string;
  slugURL: string;
  startDate: string;
  city: string | null;
  online: boolean;
}

interface ContributorBase {
  uid: string;
  name: string;
  city: string | null;
  hosted: number;
  spoke: number;
  sponsored: number;
  events: number;
  /** Focus area codes, FA1..FA4. */
  focusAreas: string[];
  /** A subset of `CONTRIBUTOR_REGIONS`. */
  regions: string[];
  lastEvent: ContributorLastEvent | null;
}

export interface ContributorPerson extends ContributorBase {
  image: string | null;
  role: string | null;
  team: { uid: string; name: string } | null;
}

export interface ContributorTeam extends ContributorBase {
  logo: string | null;
}

export type Contributor = ContributorPerson | ContributorTeam;

export interface ContributorsResponse {
  /** Where the counting starts; null is all time. */
  windowStart: string | null;
  people: ContributorPerson[];
  teams: ContributorTeam[];
}

/** One tile on All Events: how many, how many hosted, and up to four pictures for its mosaic. */
export interface ContributorsTileSummary {
  total: number;
  hosted: number;
  images: { uid: string; src: string }[];
}

/** What the All Events tiles need, so the page never loads the whole list. */
export interface ContributorsSummary {
  people: ContributorsTileSummary;
  teams: ContributorsTileSummary;
}

/** The All Events lede's "run by N teams and N people" (LAB-3654): the tiles' totals, read on the server. */
export interface ContributorCounts {
  teams: number;
  people: number;
}
