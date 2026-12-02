// Mock data for the LAB-3488 / LAB-3511 / LAB-3512 prototype. Every name, team, email and event is invented.
// No real member data, photos or API.

import type { ProfileEventRole } from '@/services/events/profile-events.types';

export interface MockPerson {
  uid: string;
  name: string;
  email: string;
  /** Null: the card draws production's default avatar from the name. */
  image: string | null;
  /** The member's own team affiliation (mock). Null: no team, as for the LabOS admin. */
  team: string | null;
}

export interface MockTeam {
  id: string;
  name: string;
}

/** One upcoming event the picker can list. Dates are ISO, drawn in the event's own time zone. */
export interface MockEvent {
  uid: string;
  name: string;
  startDate: string;
  endDate: string;
  timezone: string;
  /** "City, Country", as the upcoming events API sends it. */
  location: string;
  roles: ProfileEventRole[];
  /** Members from other teams who go, for the card's count. */
  othersGoing: number;
}

export interface MockPastEvent {
  uid: string;
  name: string;
  startDate: string;
  timezone: string;
  city: string;
  roles: ProfileEventRole[];
}

export const MOCK_TEAM: MockTeam = { id: 'team-kestrel', name: 'Kestrel Labs' };

/** The team's current members. The lead is first; "you" is the lead in the lead view. */
export const MOCK_TEAM_MEMBERS: MockPerson[] = [
  { uid: 'm-rivera', name: 'Alex Rivera', email: 'alex@kestrel.example', image: null, team: 'Kestrel Labs' },
  { uid: 'm-okafor', name: 'Bea Okafor', email: 'bea@kestrel.example', image: null, team: 'Kestrel Labs' },
  { uid: 'm-lindqvist', name: 'Cal Lindqvist', email: 'cal@kestrel.example', image: null, team: 'Kestrel Labs' },
  { uid: 'm-moreau', name: 'Dee Moreau', email: 'dee@kestrel.example', image: null, team: 'Kestrel Labs' },
  { uid: 'm-tanaka', name: 'Eli Tanaka', email: 'eli@kestrel.example', image: null, team: 'Kestrel Labs' },
  { uid: 'm-novak', name: 'Fay Novak', email: 'fay@kestrel.example', image: null, team: 'Kestrel Labs' },
  { uid: 'm-haddad', name: 'Gus Haddad', email: 'gus@kestrel.example', image: null, team: 'Kestrel Labs' },
];

/** A LabOS admin who is not on the team. */
export const MOCK_ADMIN: MockPerson = {
  uid: 'm-admin',
  name: 'Ivy Admin',
  email: 'ivy@labos.example',
  image: null,
  team: null,
};

/** The signed-in member on their own profile (not a lead). */
export const MOCK_SELF: MockPerson = MOCK_TEAM_MEMBERS[2];

export const MOCK_EVENTS: MockEvent[] = [
  {
    uid: 'ev-storage-summit',
    name: 'Open Storage Summit',
    startDate: '2027-01-14T09:00:00.000Z',
    endDate: '2027-01-15T17:00:00.000Z',
    timezone: 'Europe/Lisbon',
    location: 'Lisbon, Portugal',
    roles: [],
    othersGoing: 38,
  },
  {
    uid: 'ev-founders-breakfast',
    name: 'Founders Breakfast',
    startDate: '2027-01-21T08:00:00.000Z',
    endDate: '2027-01-21T10:00:00.000Z',
    timezone: 'Europe/Berlin',
    location: 'Berlin, Germany',
    roles: [],
    othersGoing: 12,
  },
  {
    uid: 'ev-zk-workshop',
    name: 'Zero-Knowledge Builders Workshop',
    startDate: '2027-02-03T15:00:00.000Z',
    endDate: '2027-02-03T19:00:00.000Z',
    timezone: 'America/New_York',
    location: 'New York, United States',
    roles: ['Speaker'],
    othersGoing: 21,
  },
  {
    uid: 'ev-research-retreat',
    name: 'Network Research Retreat with a long name that wraps on a phone',
    startDate: '2027-02-17T09:00:00.000Z',
    endDate: '2027-02-20T17:00:00.000Z',
    timezone: 'Asia/Tokyo',
    location: 'Tokyo, Japan',
    roles: [],
    othersGoing: 9,
  },
  {
    uid: 'ev-demo-night',
    name: 'Builders Demo Night',
    startDate: '2027-03-04T18:00:00.000Z',
    endDate: '2027-03-04T21:00:00.000Z',
    timezone: 'America/Denver',
    location: 'Denver, United States',
    roles: [],
    othersGoing: 44,
  },
];

/** Who from the team goes to which event at the start. The first two events show as upcoming team cards. */
export const MOCK_INITIAL_GOING: Record<string, string[]> = {
  'ev-storage-summit': ['m-rivera', 'm-okafor', 'm-tanaka'],
  'ev-zk-workshop': ['m-lindqvist'],
};

export const MOCK_PAST_EVENTS: MockPastEvent[] = [
  {
    uid: 'past-lab-week',
    name: 'Network Lab Week',
    startDate: '2026-10-12T09:00:00.000Z',
    timezone: 'Europe/Lisbon',
    city: 'Lisbon',
    roles: ['Sponsor'],
  },
  {
    uid: 'past-infra-day',
    name: 'Infra Day',
    startDate: '2026-06-03T09:00:00.000Z',
    timezone: 'America/Denver',
    city: 'Denver',
    roles: [],
  },
];

/** The event the submit form sends in the mock. */
export const MOCK_SUBMITTED_EVENT: MockEvent = {
  uid: 'ev-submitted',
  name: 'Kestrel Labs Office Hours Social',
  startDate: '2027-03-18T17:00:00.000Z',
  endDate: '2027-03-18T20:00:00.000Z',
  timezone: 'Europe/Berlin',
  location: 'Berlin, Germany',
  roles: ['Host'],
  othersGoing: 0,
};
