import type {
  ContributorLastEvent,
  ContributorPerson,
  ContributorsResponse,
  ContributorTeam,
} from './contributors.types';

/*
 * Test fixtures in the shape of `GET /v1/irl/contributors` (LAB-3645), for the Event contributors page and tiles
 * (LAB-3646). `CONTRIBUTORS_NOW` sits between the past and the coming events below.
 */

export const CONTRIBUTORS_NOW = Date.UTC(2026, 11, 16, 12);

export const lastEvent = (over: Partial<ContributorLastEvent> = {}): ContributorLastEvent => ({
  uid: 'e-past',
  name: 'Funding the Commons',
  slugURL: 'funding-the-commons',
  startDate: '2026-10-01T10:00:00.000Z',
  city: 'Lisbon',
  online: false,
  ...over,
});

export const contributorPerson = (over: Partial<ContributorPerson> = {}): ContributorPerson => ({
  uid: 'p0',
  name: 'Person',
  image: null,
  role: null,
  team: null,
  city: null,
  hosted: 0,
  spoke: 0,
  sponsored: 0,
  events: 1,
  focusAreas: [],
  regions: [],
  lastEvent: null,
  ...over,
});

export const contributorTeam = (over: Partial<ContributorTeam> = {}): ContributorTeam => ({
  uid: 't0',
  name: 'Team',
  logo: null,
  city: null,
  hosted: 0,
  spoke: 0,
  sponsored: 0,
  events: 1,
  focusAreas: [],
  regions: [],
  lastEvent: null,
  ...over,
});

/** Five people: hosts 2, speakers 3, sponsors 2; Europe 3, North America 2, Asia-Pacific 1, nobody elsewhere. */
export const CONTRIBUTOR_PEOPLE: ContributorPerson[] = [
  contributorPerson({
    uid: 'p1',
    name: 'Ada Lovelace',
    image: 'https://img/ada.png',
    role: 'Founder',
    team: { uid: 't1', name: 'Protocol Labs' },
    city: 'Lisbon',
    hosted: 2,
    spoke: 1,
    events: 2,
    focusAreas: ['FA1', 'FA3'],
    regions: ['Europe'],
    lastEvent: lastEvent(),
  }),
  contributorPerson({
    uid: 'p2',
    name: 'Ben Okafor',
    team: { uid: 't2', name: 'Filecoin Foundation' },
    city: 'New York',
    spoke: 3,
    events: 3,
    focusAreas: ['FA2'],
    regions: ['North America'],
    lastEvent: lastEvent({ city: null, online: true }),
  }),
  contributorPerson({
    uid: 'p3',
    name: 'Cara Ito',
    image: 'https://img/cara.png',
    role: 'Researcher',
    sponsored: 1,
    events: 1,
    regions: ['Asia-Pacific'],
    lastEvent: lastEvent({ uid: 'e-next', startDate: '2027-01-20T09:00:00.000Z', city: 'Tokyo' }),
  }),
  contributorPerson({
    uid: 'p4',
    name: 'Dan Weber',
    image: 'https://img/dan.png',
    city: 'Berlin',
    hosted: 1,
    sponsored: 1,
    events: 1,
    focusAreas: ['FA4'],
    regions: ['Europe', 'North America'],
  }),
  contributorPerson({
    uid: 'p5',
    name: 'Eve Martin',
    city: 'Paris',
    spoke: 1,
    events: 1,
    focusAreas: ['FA1'],
    regions: ['Europe'],
    lastEvent: lastEvent({ city: null, online: false }),
  }),
];

/** Three teams: hosts 2, speakers 1, sponsors 2; Europe 2, North America 1, Latin America 1. */
export const CONTRIBUTOR_TEAMS: ContributorTeam[] = [
  contributorTeam({
    uid: 't1',
    name: 'Protocol Labs',
    logo: 'https://img/pl.png',
    city: 'San Francisco',
    hosted: 5,
    spoke: 2,
    sponsored: 1,
    events: 6,
    focusAreas: ['FA1', 'FA2'],
    regions: ['North America', 'Europe'],
    lastEvent: lastEvent({ city: 'San Francisco' }),
  }),
  contributorTeam({
    uid: 't2',
    name: 'Filecoin Foundation',
    sponsored: 2,
    events: 2,
    focusAreas: ['FA2'],
    regions: ['Latin America'],
    lastEvent: lastEvent({ city: null, online: true }),
  }),
  contributorTeam({
    uid: 't3',
    name: 'Molecule',
    logo: 'https://img/molecule.png',
    city: 'Berlin',
    hosted: 1,
    events: 1,
    focusAreas: ['FA4'],
    regions: ['Europe'],
  }),
];

export const CONTRIBUTORS_BODY: ContributorsResponse = {
  windowStart: '2025-12-16T00:00:00.000Z',
  people: CONTRIBUTOR_PEOPLE,
  teams: CONTRIBUTOR_TEAMS,
};
