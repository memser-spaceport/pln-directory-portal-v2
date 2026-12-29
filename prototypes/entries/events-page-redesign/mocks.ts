import { CAL_EVENTS as DRAWER_EVENTS, DETAILS, THUMBS, type CalEvent } from '../event-drawer-redesign/mocks';

/**
 * The page reads event-drawer-redesign's event list, so every row opens the
 * same drawer with the same facts. Nothing new is invented here: only views
 * over that list (day groups, cities, filters, a day schedule).
 */
export { DETAILS, THUMBS };

/**
 * Filler upcoming events (2026-12-10, "If there are more events? Should we add Show more?"). The
 * shared list has 8 upcoming events, too few to show what a long list does, so this page adds 36
 * smaller ones (meetups, office hours, reading groups) from mid-December to May. They live here
 * only: the drawer prototype and the other readers of its list keep theirs. Their details join the
 * shared DETAILS object, so the drawer opens them like any other event.
 */
type FillerKind = 'meetup' | 'online' | 'workshop';
const FILLER: [uid: string, name: string, start: string, city: string, host: string, kind: FillerKind][] = [
  ['ipfs-meetup-berlin-dec', 'IPFS Berlin Meetup', '2026-12-16', 'Berlin', 'IPFS Foundation', 'meetup'],
  ['fil-office-hours-dec', 'Filecoin Builder Office Hours', '2026-12-17', 'Online', 'Filecoin Foundation', 'online'],
  ['sf-founders-coffee-dec', 'Founders Coffee SF', '2026-12-18', 'San Francisco', 'PL Venture', 'meetup'],
  ['neuro-reading-dec', 'Neurotech Reading Group', '2026-12-21', 'Online', 'PL Neurotech', 'online'],
  ['nyc-year-end-drinks', 'Year-End Builders Drinks', '2026-12-22', 'New York', 'Protocol Labs', 'meetup'],
  ['desci-journal-club-jan', 'DeSci Journal Club', '2027-01-07', 'Online', 'DeSci Labs', 'online'],
  ['lisbon-builders-jan', 'Lisbon Builders Night', '2027-01-12', 'Lisbon', 'Protocol Labs', 'meetup'],
  ['ai-agents-workshop-sf', 'Agents on Open Data: Workshop', '2027-01-15', 'San Francisco', 'Protocol Labs', 'workshop'],
  ['fil-office-hours-jan', 'Filecoin Builder Office Hours', '2027-01-19', 'Online', 'Filecoin Foundation', 'online'],
  ['london-desci-jan', 'DeSci London Meetup', '2027-01-21', 'London', 'DeSci Labs', 'meetup'],
  ['tokyo-ipfs-jan', 'IPFS Tokyo Meetup', '2027-01-26', 'Tokyo', 'IPFS Foundation', 'meetup'],
  ['paris-founders-breakfast-feb', 'Founders Breakfast Paris', '2027-02-02', 'Paris', 'PL Venture', 'meetup'],
  ['neuro-reading-feb', 'Neurotech Reading Group', '2027-02-04', 'Online', 'PL Neurotech', 'online'],
  ['berlin-governance-feb', 'Onchain Governance Roundtable', '2027-02-09', 'Berlin', 'Protocol Labs', 'workshop'],
  ['singapore-builders-feb', 'Singapore Builders Night', '2027-02-11', 'Singapore', 'Filecoin Foundation', 'meetup'],
  ['fil-office-hours-feb', 'Filecoin Builder Office Hours', '2027-02-16', 'Online', 'Filecoin Foundation', 'online'],
  ['austin-desci-feb', 'DeSci Austin Happy Hour', '2027-02-23', 'Austin', 'DeSci Labs', 'meetup'],
  ['nyc-ai-builders-feb', 'AI Builders Night NYC', '2027-02-25', 'New York', 'Protocol Labs', 'meetup'],
  ['privacy-workshop-mar', 'Private Data Workshop', '2027-03-02', 'Lisbon', 'IPFS Foundation', 'workshop'],
  ['desci-journal-club-mar', 'DeSci Journal Club', '2027-03-04', 'Online', 'DeSci Labs', 'online'],
  ['bangalore-builders-mar', 'Bangalore Builders Meetup', '2027-03-09', 'Bangalore', 'Filecoin Foundation', 'meetup'],
  ['sf-founders-coffee-mar', 'Founders Coffee SF', '2027-03-11', 'San Francisco', 'PL Venture', 'meetup'],
  ['fil-office-hours-mar', 'Filecoin Builder Office Hours', '2027-03-16', 'Online', 'Filecoin Foundation', 'online'],
  ['london-neuro-mar', 'Neurotech Salon London', '2027-03-18', 'London', 'PL Neurotech', 'meetup'],
  ['berlin-ipfs-mar', 'IPFS Berlin Meetup', '2027-03-23', 'Berlin', 'IPFS Foundation', 'meetup'],
  ['buenos-aires-builders-mar', 'Buenos Aires Builders Night', '2027-03-25', 'Buenos Aires', 'Protocol Labs', 'meetup'],
  ['ai-reading-apr', 'AI Reading Group', '2027-04-01', 'Online', 'Protocol Labs', 'online'],
  ['paris-builders-apr', 'Paris Builders Night', '2027-04-06', 'Paris', 'Filecoin Foundation', 'meetup'],
  ['tokyo-founders-apr', 'Founders Breakfast Tokyo', '2027-04-08', 'Tokyo', 'PL Venture', 'meetup'],
  ['fil-office-hours-apr', 'Filecoin Builder Office Hours', '2027-04-13', 'Online', 'Filecoin Foundation', 'online'],
  ['nyc-desci-apr', 'DeSci NYC Meetup', '2027-04-15', 'New York', 'DeSci Labs', 'meetup'],
  ['sf-robotics-apr', 'Open Robotics Workshop', '2027-04-20', 'San Francisco', 'Protocol Labs', 'workshop'],
  ['lisbon-founders-apr', 'Founders Breakfast Lisbon', '2027-04-22', 'Lisbon', 'PL Venture', 'meetup'],
  ['neuro-reading-may', 'Neurotech Reading Group', '2027-05-04', 'Online', 'PL Neurotech', 'online'],
  ['singapore-ipfs-may', 'IPFS Singapore Meetup', '2027-05-06', 'Singapore', 'IPFS Foundation', 'meetup'],
  ['berlin-builders-may', 'Berlin Builders Night', '2027-05-11', 'Berlin', 'Protocol Labs', 'meetup'],
  /* 2026-12-17, "make it so there are enough events to fill the right rail": a focus area filtered
     to 3 events left the list far shorter than the side pane. Each area now has a dozen or so
     upcoming, from several hosts, so Who hosts has a ranking to show. */
  ['dhr-privacy-clinic-dec', 'Privacy Tools Clinic', '2026-12-29', 'Online', 'IPFS Foundation', 'online'],
  ['dhr-censorship-berlin-jan', 'Censorship Resistance Meetup', '2027-01-08', 'Berlin', 'Protocol Labs', 'meetup'],
  ['dhr-identity-workshop-jan', 'Self-Sovereign Identity Workshop', '2027-01-14', 'London', 'Filecoin Foundation', 'workshop'],
  ['dhr-archive-sprint-jan', 'Web Archiving Sprint', '2027-01-28', 'Online', 'Filecoin Foundation', 'online'],
  ['dhr-lisbon-privacy-feb', 'Privacy Builders Lisbon', '2027-02-03', 'Lisbon', 'IPFS Foundation', 'meetup'],
  ['dhr-journalists-feb', 'Secure Publishing for Journalists', '2027-02-10', 'New York', 'Filecoin Foundation', 'workshop'],
  ['dhr-reading-feb', 'Digital Rights Reading Group', '2027-02-18', 'Online', 'Protocol Labs', 'online'],
  ['dhr-paris-mar', 'Data Sovereignty Roundtable', '2027-03-10', 'Paris', 'Protocol Labs', 'workshop'],
  ['dhr-tokyo-identity-mar', 'Decentralized Identity Tokyo', '2027-03-30', 'Tokyo', 'IPFS Foundation', 'meetup'],
  ['dhr-reading-apr', 'Digital Rights Reading Group', '2027-04-14', 'Online', 'Protocol Labs', 'online'],
  ['dhr-sf-privacy-apr', 'Privacy Engineering Night', '2027-04-27', 'San Francisco', 'IPFS Foundation', 'meetup'],
  ['neuro-bci-sf-jan', 'BCI Builders Night', '2027-01-13', 'San Francisco', 'PL Neurotech', 'meetup'],
  ['neuro-data-workshop-jan', 'Open Neurodata Workshop', '2027-01-27', 'Berlin', 'PL Neurotech', 'workshop'],
  ['neuro-nyc-feb', 'Neurotech Founders Dinner', '2027-02-17', 'New York', 'PL Venture', 'meetup'],
  ['neuro-reading-mar', 'Neurotech Reading Group', '2027-03-03', 'Online', 'PL Neurotech', 'online'],
  ['neuro-desci-mar', 'Neuroscience x DeSci', '2027-03-24', 'Online', 'DeSci Labs', 'online'],
  ['neuro-lisbon-apr', 'Neurotech Salon Lisbon', '2027-04-07', 'Lisbon', 'PL Neurotech', 'meetup'],
  ['neuro-reading-apr', 'Neurotech Reading Group', '2027-04-21', 'Online', 'PL Neurotech', 'online'],
  ['eg-public-goods-jan', 'Public Goods Funding Call', '2027-01-20', 'Online', 'Protocol Labs', 'online'],
  ['eg-dao-paris-mar', 'DAO Operators Meetup', '2027-03-17', 'Paris', 'Protocol Labs', 'meetup'],
  ['eg-mechanism-apr', 'Mechanism Design Workshop', '2027-04-28', 'Berlin', 'DeSci Labs', 'workshop'],
  ['ai-agents-online-jan', 'Agents Office Hours', '2027-01-22', 'Online', 'Protocol Labs', 'online'],
  ['ai-london-mar', 'AI Builders Night London', '2027-03-12', 'London', 'Filecoin Foundation', 'meetup'],
  ['ai-robotics-tokyo-may', 'Robotics Demo Night Tokyo', '2027-05-13', 'Tokyo', 'PL Venture', 'meetup'],
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ZONES: Record<string, [utc: string, region: string]> = {
  Berlin: ['+1:00', 'Berlin, Berlin, Germany'],
  Paris: ['+1:00', 'Paris, Île-de-France, France'],
  Lisbon: ['+0:00', 'Lisbon, Lisbon, Portugal'],
  London: ['+0:00', 'London, England, United Kingdom'],
  'New York': ['-5:00', 'New York, New York, United States'],
  'San Francisco': ['-8:00', 'San Francisco, California, United States'],
  Austin: ['-6:00', 'Austin, Texas, United States'],
  'Buenos Aires': ['-3:00', 'Buenos Aires, Buenos Aires, Argentina'],
  Bangalore: ['+5:30', 'Bengaluru, Karnataka, India'],
  Singapore: ['+8:00', 'Singapore, Singapore'],
  Tokyo: ['+9:00', 'Tokyo, Tokyo, Japan'],
  Online: ['+0:00', 'Online'],
};
const FILLER_TAG: Record<FillerKind, { name: string; color: string }> = {
  meetup: { name: 'Networking', color: '#3949AB' },
  online: { name: 'Talks & Presentation', color: '#8E24AA' },
  workshop: { name: 'Workshop', color: '#6D4C41' },
};

const FILLER_EVENTS: CalEvent[] = FILLER.map(([uid, name, start, city], i) => {
  const [, m, d] = start.split('-');
  return {
    uid,
    name,
    startDate: start,
    endDate: start,
    range: `${MONTHS[Number(m) - 1]} ${Number(d)}`,
    city,
    attendeeCount: 12 + ((i * 7) % 40),
  };
});

FILLER.forEach(([uid, name, start, city, host, kind]) => {
  const [y, m, d] = start.split('-');
  const n = Number(d);
  const th = n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th';
  const day = `${n}${th} ${MONTHS[Number(m) - 1]} ${y}`;
  const [utc, region] = ZONES[city];
  const online = kind === 'online';
  DETAILS[uid] = {
    mode: online ? 'Virtual' : 'In-Person',
    access: kind === 'workshop' ? 'INVITE ONLY' : 'FREE w/ RSVP',
    dateLine: `${day}, ${online ? '16:00' : '18:30'} - ${day}, ${online ? '17:00' : '21:00'} (UTC ${utc})`,
    address: online ? 'Zoom' : `${host} space, ${city}`,
    region,
    tags: [FILLER_TAG[kind]],
    hosts: [host],
    description: [`${name}, hosted by ${host}.`],
    agenda: [],
  };
});

export const CAL_EVENTS: CalEvent[] = [...DRAWER_EVENTS, ...FILLER_EVENTS].sort((a, b) =>
  a.startDate.localeCompare(b.startDate),
);

export const eventByUid = (uid: string) => CAL_EVENTS.find((e) => e.uid === uid) ?? null;
export type { CalEvent };

/**
 * The events app's Filters rail (/events/all), kept in full and moved to the directory's left
 * rail: Show featured events, Modes, Access Types, Focus Areas, Gatherings, Hosts. Plus "Going",
 * the page's own view of your plans. Values are the labels the rail shows (GenericCheckboxList
 * stores what it displays), and options come off the events, so none is ever empty.
 *
 * 2026-11-17 (Nov 16 standup): IRL gatherings are being hidden, so the app's "Gatherings"
 * filter is kept as **City**: the same question ("which place?"), answered by every event's
 * city rather than only the ones inside a gathering. The "Browse by city" tiles write the same
 * `city` param, so a tile and the rail are one selection.
 */
export type FacetKey = 'focus' | 'host' | 'city' | 'topic' | 'mode' | 'access';

export interface EventFilters {
  going: boolean;
  featured: boolean;
  mode: string[];
  access: string[];
  focus: string[];
  topic: string[];
  city: string[];
  host: string[];
}

/**
 * Focus areas (2026-12-03). The events app's "Focus Areas" list mixed two kinds of value: formats
 * (Conference, Talks & Presentation, Workshop, Networking, Hackathon) and topics (AI, Filecoin,
 * Neurotech). Picking between them was the unclear part. Focus area is now the network's own five
 * areas (marketing's islands, explore-pl-network/islands.ts, in its order), which also drive the
 * pills above the list; the formats became their own Format filter in the rail.
 */
// 2026-12-04 review ("the prototype doesn't match the filters in prod"): production's four focus areas
// (services/events/focus-areas.ts, FA1–FA4, in that order). PL Infra is not one; those events have none.
export const FOCUS_AREAS = ['Digital Human Rights', 'Economies & Governance', 'AI & Robotics', 'Neurotech'];

/** Mock: each event's focus areas. Network-wide events (office hours, founder breakfasts) have none. */
const EVENT_FOCUS: Record<string, string[]> = {
  'labweek-lisbon': ['AI & Robotics', 'Economies & Governance'],
  'labweek-lisbon-2025': ['AI & Robotics'],
  'libp2p-day': [],
  'ipfs-camp-lisbon': ['Digital Human Rights'],
  'ipfs-camp-singapore': ['Digital Human Rights'],
  'ipfs-thing-berlin': [],
  'filecoin-builders-ny': [],
  'filecoin-community-call': [],
  'filecoin-community-call-oct': [],
  'fil-dev-summit': [],
  'lisbon-storage-providers': [],
  'paris-builders-night': [],
  'dai-founders-dinner': ['AI & Robotics'],
  'dai-summit-bangalore': ['AI & Robotics'],
  'sf-ai-builders-night': ['AI & Robotics'],
  'ai-reading-group': ['AI & Robotics'],
  'neurotech-salon': ['Neurotech'],
  'funding-commons-sf': ['Economies & Governance'],
  'funding-commons-berlin-2025': ['Economies & Governance', 'Digital Human Rights'],
  'desci-day-nyc-2025': ['Economies & Governance', 'Neurotech'],
  'desci-london': ['Economies & Governance'],
  'desci-austin': ['Economies & Governance'],
  // Filler events (2026-12-10): office hours and city builder nights stay network-wide.
  'neuro-reading-dec': ['Neurotech'],
  'neuro-reading-feb': ['Neurotech'],
  'neuro-reading-may': ['Neurotech'],
  'london-neuro-mar': ['Neurotech'],
  'desci-journal-club-jan': ['Economies & Governance'],
  'desci-journal-club-mar': ['Economies & Governance'],
  'london-desci-jan': ['Economies & Governance'],
  'austin-desci-feb': ['Economies & Governance'],
  'nyc-desci-apr': ['Economies & Governance'],
  'berlin-governance-feb': ['Economies & Governance'],
  'ai-agents-workshop-sf': ['AI & Robotics'],
  'nyc-ai-builders-feb': ['AI & Robotics'],
  'ai-reading-apr': ['AI & Robotics'],
  'sf-robotics-apr': ['AI & Robotics'],
  'privacy-workshop-mar': ['Digital Human Rights'],
  'ipfs-meetup-berlin-dec': ['Digital Human Rights'],
  'tokyo-ipfs-jan': ['Digital Human Rights'],
  // 2026-12-17 fillers: by their uid prefix (dhr-, neuro-, eg-, ai-); see FILLER.
};
const PREFIX_FOCUS: [prefix: string, area: string][] = [
  ['dhr-', 'Digital Human Rights'],
  ['neuro-', 'Neurotech'],
  ['eg-', 'Economies & Governance'],
  ['ai-', 'AI & Robotics'],
];
FILLER.forEach(([uid]) => {
  if (EVENT_FOCUS[uid]) return;
  const hit = PREFIX_FOCUS.find(([p]) => uid.startsWith(p));
  if (hit) EVENT_FOCUS[uid] = [hit[1]];
});

export const focusAreasOf = (uid: string) => EVENT_FOCUS[uid] ?? [];

/**
 * Calendar colour per focus area (2026-12-04, "color code events by focus area"). One hue each,
 * far enough apart to tell at a glance; network-wide events (no focus area) stay neutral grey.
 * Replaces the colour of the event app's first topic tag, which had no key and repeated across areas.
 */
export const FOCUS_COLORS: Record<string, string> = {
  'AI & Robotics': '#7b4dff',
  Neurotech: '#e0457b',
  'Economies & Governance': '#0a9952',
  'Digital Human Rights': '#e8890c',
};
export const NO_FOCUS_COLOR = '#8897ae';

/** The cover gradient per focus area (base + three blobs), for events with no photo (2026-12-04). */
export const FOCUS_PALETTES: Record<string, [string, string, string, string]> = {
  // Base (the area colour) and the shape colour that contrasts with it; the last two are spare.
  'AI & Robotics': ['#5a1dff', '#ff4d8d', '#8b7bff', '#d6c9ff'],
  Neurotech: ['#e0457b', '#7b4dff', '#ff6f9e', '#ffd0e0'],
  'Economies & Governance': ['#0a9952', '#b8f04c', '#36d6a6', '#bff8df'],
  'Digital Human Rights': ['#e8890c', '#ff4d4d', '#ff9b4a', '#ffe2b0'],
};

/** An event's lead focus area: one the page is filtered to, else its first. */
export const leadFocus = (uid: string, prefer: string[] = []) => {
  const areas = focusAreasOf(uid);
  return areas.find((a) => prefer.includes(a)) ?? areas[0];
};

/** An event's colour: its first focus area, preferring one the page is filtered to. */
export const focusColor = (uid: string, prefer: string[] = []) => {
  const area = leadFocus(uid, prefer);
  return area ? FOCUS_COLORS[area] : NO_FOCUS_COLOR;
};

/** Mock: the events app marks a few events featured; there is no flag in the drawer mocks. */
export const FEATURED = new Set(['labweek-lisbon', 'fil-dev-summit', 'dai-summit-bangalore']);

const MODE_LABEL: Record<string, string> = { 'In-Person': 'In person', Virtual: 'Virtual', Hybrid: 'Hybrid' };
const ACCESS_LABEL: Record<string, string> = {
  'FREE w/ RSVP': 'Free with RSVP',
  PAID: 'Paid',
  'INVITE ONLY': 'Invite only',
};

/** The labels an event has for each facet. */
export function facetValues(event: CalEvent, key: FacetKey): string[] {
  const d = DETAILS[event.uid];
  if (key === 'mode') return [MODE_LABEL[d.mode]];
  if (key === 'access') return [ACCESS_LABEL[d.access]];
  if (key === 'focus') return focusAreasOf(event.uid);
  if (key === 'topic') return d.tags.map((x) => x.name);
  if (key === 'city') return event.city ? [event.city] : [];
  return d.hosts;
}

export const FACETS: { key: FacetKey; title: string; label?: string; placeholder?: string; searchable: boolean }[] = [
  // Order from the 2026-12-04 review: focus area on top, then hosts, city, topics; the rest after.
  // Titles, labels and placeholders are production's (AllEventsFilters FACETS).
  { key: 'focus', title: 'Focus area', searchable: false },
  { key: 'host', title: 'Host', label: 'Search or select a host', placeholder: 'E.g. Protocol Labs', searchable: true },
  { key: 'city', title: 'City', searchable: false },
  { key: 'topic', title: 'Topic', label: 'Search or select a topic', placeholder: 'E.g. AI', searchable: true },
  { key: 'mode', title: 'Mode', searchable: false },
  { key: 'access', title: 'Access type', searchable: false },
];

/** Options for a facet with how many of the given events carry each, most first. */
export function facetOptions(events: CalEvent[], key: FacetKey) {
  const counts = new Map<string, number>();
  events.forEach((e) => facetValues(e, key).forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1)));
  return Array.from(counts, ([value, count]) => ({ value, count, disabled: false })).sort(
    (x, y) => y.count - x.count || x.value.localeCompare(y.value),
  );
}

/** Values within one filter are OR; filters together are AND (the events app's rule). */
export function matchesFilters(event: CalEvent, f: EventFilters, goingUids: Set<string>) {
  if (f.going && !goingUids.has(event.uid)) return false;
  if (f.featured && !FEATURED.has(event.uid)) return false;
  return FACETS.every(({ key }) => !f[key].length || facetValues(event, key).some((v) => f[key].includes(v)));
}

export const iso = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const at = (isoDay: string) => new Date(`${isoDay}T12:00:00`);

export const addDays = (isoDay: string, n: number) => {
  const d = at(isoDay);
  d.setDate(d.getDate() + n);
  return iso(d);
};

/** Upcoming = not over yet. A multi-day event already under way still counts. */
export const isUpcoming = (event: CalEvent, todayIso: string) => event.endDate >= todayIso;

/**
 * Live = under way right now (2026-11-25). A multi-day event is live on every one of its days; a
 * one-day event only between its start and end time, read in its own zone off the dateLine.
 */
export function isLive(event: CalEvent, now: Date) {
  const todayIso = iso(now);
  if (event.startDate > todayIso || event.endDate < todayIso) return false;
  if (event.startDate !== event.endDate) return true;
  const m = DETAILS[event.uid].dateLine.match(/(\d{2}):(\d{2}) - .*?(\d{2}):(\d{2}) \(UTC\s*([+-])(\d+):(\d{2})\)/);
  if (!m) return true;
  const [, sh, sm, eh, em, sign, oh, om] = m;
  const offset = (sign === '-' ? -1 : 1) * (Number(oh) * 60 + Number(om));
  const local = (((now.getUTCHours() * 60 + now.getUTCMinutes() + offset) % 1440) + 1440) % 1440;
  return local >= Number(sh) * 60 + Number(sm) && local < Number(eh) * 60 + Number(em);
}

/** Where a row sits in the list: its first day, or today if it is already under way. */
export const listDay = (event: CalEvent, todayIso: string) => (event.startDate < todayIso ? todayIso : event.startDate);

export function matchesQuery(event: CalEvent, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const detail = DETAILS[event.uid];
  return [event.name, event.city, ...detail.hosts, ...detail.tags.map((t) => t.name), ...focusAreasOf(event.uid)].some(
    (v) => v.toLowerCase().includes(q),
  );
}

/* ---------- Cities ---------- */

/** A "Browse by city" tile: the city, how many upcoming events, and their span. */
export interface CitySummary {
  city: string;
  eventCount: number;
  startDate: string;
  endDate: string;
  /** "UTC+0", read off the city's first event. */
  zone: string;
}

/** Every city with something coming up (Online is a mode, not a place), most events first. */
export function upcomingCities(todayIso: string): CitySummary[] {
  const byCity = new Map<string, CalEvent[]>();
  CAL_EVENTS.filter((e) => isUpcoming(e, todayIso) && e.city && e.city !== 'Online').forEach((e) =>
    byCity.set(e.city, [...(byCity.get(e.city) ?? []), e]),
  );
  return Array.from(byCity, ([city, list]) => ({
    city,
    eventCount: list.length,
    startDate: list.reduce((m, e) => (e.startDate < m ? e.startDate : m), list[0].startDate),
    endDate: list.reduce((m, e) => (e.endDate > m ? e.endDate : m), list[0].endDate),
    zone: zoneOf(DETAILS[list[0].uid]),
  })).sort((a, b) => b.eventCount - a.eventCount || a.startDate.localeCompare(b.startDate));
}

/** The tiles show the main cities only (Luma shows a handful); the rail's City filter lists them all. */
export const MAIN_CITY_COUNT = 5;

/**
 * Mock: the signed-in member's profile location (production: the member's location city). Drives
 * "Near you" on a plain landing. `?location=none` is a member with no location set;
 * `?location=<City>` tries another city.
 */
export const MEMBER_LOCATION = 'San Francisco';

/* ---------- Labels ---------- */

/** "Dec 1 – 5", "Nov 30 – Dec 2", "Jan 14". */
export function spanLabel(startDate: string, endDate: string) {
  const s = at(startDate);
  const e = at(endDate);
  const md = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  if (startDate === endDate) return md(s);
  if (s.getMonth() === e.getMonth()) return `${md(s)} – ${e.getDate()}`;
  return `${md(s)} – ${md(e)}`;
}

/** Luma's day header: "Today" / "Tomorrow" / "Nov 19", with the weekday beside it. */
export function dayHeading(isoDay: string, todayIso: string) {
  const d = at(isoDay);
  const weekday = d.toLocaleDateString('en-US', { weekday: 'long' });
  const tomorrow = at(todayIso);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (isoDay === todayIso) return { label: 'Today', weekday };
  if (isoDay === iso(tomorrow)) return { label: 'Tomorrow', weekday };
  return { label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), weekday };
}

/** "Day 2 of 5" for a multi-day event on a given day; empty for one-day events. */
export function dayOfSpan(event: CalEvent, isoDay: string) {
  if (event.startDate === event.endDate) return '';
  const total = Math.round((at(event.endDate).getTime() - at(event.startDate).getTime()) / 86400000) + 1;
  const n = Math.round((at(isoDay).getTime() - at(event.startDate).getTime()) / 86400000) + 1;
  return `Day ${n} of ${total}`;
}

/* ---------- Times (the Schedule view) ---------- */

/** "UTC+0", "UTC−3", "UTC+5:30" from the events app's one-line date. */
export function zoneOf(detail: { dateLine: string }) {
  const tz = detail.dateLine.match(/\(UTC\s*([+-])(\d+):(\d{2})\)/);
  if (!tz) return '';
  const [, sign, hours, minutes] = tz;
  return `UTC${sign === '-' ? '−' : '+'}${Number(hours)}${minutes === '00' ? '' : `:${minutes}`}`;
}

/** Minutes since midnight from "18:00" or "6:00 PM". */
function minutesOf(t: string) {
  const m = t.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!m) return 0;
  let h = Number(m[1]);
  if (m[3]) {
    h %= 12;
    if (m[3].toUpperCase() === 'PM') h += 12;
  }
  return h * 60 + Number(m[2]);
}

/** "9:00 AM", "6:30 PM". */
export function clock(minutes: number) {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

/** One block on the day schedule. Times are minutes in the event's own (local) time. */
export interface Session {
  event: CalEvent;
  title: string;
  /** The event's name when the block is one item of its agenda. */
  partOf?: string;
  about?: string;
  start: number;
  end: number;
  zone: string;
}

/** The agenda day matching an ISO day ("Day 2 - 2nd Dec Wed" ↔ 2026-12-02). */
function agendaDay(detail: (typeof DETAILS)[string], isoDay: string) {
  const d = at(isoDay);
  const month = d.toLocaleDateString('en-US', { month: 'short' });
  return detail.agenda.find((a) => {
    const m = a.day.match(/(\d{1,2})(?:st|nd|rd|th)\s+([A-Za-z]{3})/);
    return !!m && Number(m[1]) === d.getDate() && m[2] === month;
  });
}

/**
 * What happens on one day, LabWeek-schedule style: an event's agenda items for that day when it
 * has them, otherwise the event itself across its daily hours. Times stay in the event's local
 * zone (the dateLine's "(UTC …)"), so a Lisbon day reads in Lisbon time.
 */
export function sessionsOn(events: CalEvent[], isoDay: string): Session[] {
  const out: Session[] = [];
  events
    .filter((e) => e.startDate <= isoDay && e.endDate >= isoDay)
    .forEach((event) => {
      const detail = DETAILS[event.uid];
      const zone = zoneOf(detail);
      const day = agendaDay(detail, isoDay);
      if (day?.items.length) {
        day.items.forEach((item) => {
          const [from, to] = item.time.split(' - ').map((t) => t.trim());
          const start = minutesOf(from);
          out.push({
            event,
            title: item.title,
            partOf: event.name,
            about: item.about,
            start,
            end: to ? minutesOf(to) : start + 60,
            zone,
          });
        });
        return;
      }
      const [from = '09:00', to = '18:00'] = detail.dateLine.match(/\d{2}:\d{2}/g) ?? [];
      const start = minutesOf(from);
      const end = minutesOf(to);
      out.push({ event, title: event.name, start, end: end > start ? end : 24 * 60, zone });
    });
  return out.sort((a, b) => a.start - b.start || b.end - a.end);
}
