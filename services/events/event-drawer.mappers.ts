import { formatInTimeZone } from 'date-fns-tz';

import { formatEventDateLine, safeTimezone } from './event-dates';
import type { EventRole, EventRoleSelection, Resource } from '@/components/core/UpdatesPanel/IrlGatheringModal/types';
import type {
  EventAccess,
  EventAgendaDay,
  EventAttendee,
  EventDetail,
  EventDetailResponse,
  EventDetailsResponse,
  EventMode,
  EventRoleName,
  EventRolesPayload,
  EventSocialLink,
  EventTag,
  MyGatheringPlans,
} from './event-drawer.types';
import { isValidEmail, normalizeSocialHandle, SOCIAL_PLATFORMS } from './event-form';
import { uniqueHosts } from './event-hosts';
import { toFocusAreaCode } from './focus-areas';

/*
 * Pure mapping from the BE's wire shapes to what the event drawer draws (LAB-3216).
 *
 * The events service sends `format`, `accessOption` and tag names as free strings, and never tag colours, so each is
 * normalised tolerantly here and left out when it can't be read.
 */

export { formatEventDateLine };

/** The PL events app's fixed tag colours (icon, background). */
const DEFAULT_TAGS: Record<string, [string, string]> = {
  'industry event': ['#FF7A00', '#FFEDD5'],
  'pl event': ['#FFB800', '#FEF3C7'],
  workshop: ['#FF1493', '#FFD9EB'],
  'art exhibition': ['#00FF00', '#CCFFCC'],
  'social event': ['#87CEEB', '#D0E6FF'],
};

/** The PL events app's colour pairs for any other tag, picked by a hash of its name. Index 0 is never picked. */
const COLOR_PAIRS: [string, string][] = [
  ['#757575', '#7575751F'],
  ['#E53935', '#E539351F'],
  ['#3F51B5', '#3F51B51F'],
  ['#9C27B0', '#9C27B01F'],
  ['#00897B', '#00897B1F'],
  ['#00ACC1', '#00ACC11F'],
  ['#ACA84C', '#ACA84C1F'],
  ['#2196F3', '#2196F31F'],
  ['#FFC107', '#FFC1071F'],
  ['#FFEB3B', '#FFEB3B1F'],
  ['#4CAF50', '#4CAF501F'],
  ['#00C853', '#00C8531F'],
  ['#03A9F4', '#03A9F41F'],
  ['#9C27B0', '#9C27B01F'],
  ['#F50057', '#FDDCDC'],
  ['#FF4081', '#FF40811F'],
];

/** The events app's `stringToUniqueInteger`: a 32-bit string hash mapped to 1..15. */
export function tagColorIndex(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash << 5) - hash + name.charCodeAt(i);
    hash |= 0;
  }
  return (((hash % 15) + 15) % 15) + 1;
}

export function toEventTag(name: string): EventTag {
  const fixed = DEFAULT_TAGS[name.trim().toLowerCase()];
  const [icon, background] = fixed ?? COLOR_PAIRS[tagColorIndex(name)];
  return { name, icon, background };
}

function normalizeKey(value: string | null | undefined): string {
  return (value ?? '')
    .trim()
    .toUpperCase()
    .replace(/[\s_-]+/g, ' ');
}

/** "IN-PERSON", "IN_PERSON", "In person" → In-Person; unknown → null. Falls back to `PLEvent.type`. */
export function toEventMode(format: string | null | undefined, type?: string | null): EventMode | null {
  for (const raw of [format, type]) {
    const key = normalizeKey(raw).replace(/ /g, '');
    if (key === 'INPERSON') return 'In-Person';
    if (key === 'VIRTUAL' || key === 'ONLINE') return 'Virtual';
    if (key === 'HYBRID') return 'Hybrid';
  }
  return null;
}

/** "PAID" → PAID, "OPEN" / "FREE…" → FREE w/ RSVP, "INVITE…" → INVITE ONLY; unknown → null. */
export function toEventAccess(
  accessOption: string | null | undefined,
  accessType?: string | null,
  type?: string | null,
): EventAccess | null {
  for (const raw of [accessOption, accessType]) {
    const key = normalizeKey(raw);
    if (!key) continue;
    if (key === 'PAID') return 'PAID';
    if (key === 'OPEN' || key.startsWith('FREE')) return 'FREE w/ RSVP';
    if (key.startsWith('INVITE')) return 'INVITE ONLY';
  }
  return normalizeKey(type) === 'INVITE ONLY' ? 'INVITE ONLY' : null;
}

function isValidDate(value: unknown): value is string | number {
  if (typeof value !== 'string' && typeof value !== 'number') return false;
  return !Number.isNaN(new Date(value).getTime());
}

interface AgendaSession {
  name: string;
  start: Date;
  end: Date | null;
  description: string | null;
}

function readSession(raw: unknown): AgendaSession | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Record<string, unknown>;
  const name = typeof s.name === 'string' ? s.name.trim() : typeof s.title === 'string' ? s.title.trim() : '';
  const start = s.start_date ?? s.startDate;
  const end = s.end_date ?? s.endDate;
  if (!name || !isValidDate(start)) return null;
  const description = typeof s.description === 'string' && s.description.trim() ? s.description.trim() : null;
  return { name, start: new Date(start), end: isValidDate(end) ? new Date(end) : null, description };
}

/**
 * The events app's agenda: sessions grouped by their start day in the event's timezone, "Day N - 19th Nov Thu",
 * each "6:00 PM - 6:45 PM • name" with its description under it.
 */
export function toAgendaDays(agenda: EventDetailsResponse['agenda'], timezone: string): EventAgendaDay[] {
  const sessions = Array.isArray(agenda?.sessions) ? agenda.sessions : [];
  const tz = safeTimezone(timezone);
  const parsed = sessions
    .map(readSession)
    .filter((s): s is AgendaSession => !!s)
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  const days: { key: string; label: string; items: EventAgendaDay['items'] }[] = [];
  for (const session of parsed) {
    const key = formatInTimeZone(session.start, tz, 'yyyy-MM-dd');
    let day = days.find((d) => d.key === key);
    if (!day) {
      day = { key, label: `Day ${days.length + 1} - ${formatInTimeZone(session.start, tz, 'do MMM EEE')}`, items: [] };
      days.push(day);
    }
    const startTime = formatInTimeZone(session.start, tz, 'h:mm a');
    const time = session.end ? `${startTime} - ${formatInTimeZone(session.end, tz, 'h:mm a')}` : startTime;
    day.items.push({ time, title: session.name, ...(session.description ? { about: session.description } : {}) });
  }
  return days.map((d) => ({ day: d.label, items: d.items }));
}

function toResource(raw: unknown): Resource | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const link = typeof r.link === 'string' ? r.link.trim() : '';
  if (!link) return null;
  return {
    link,
    name: typeof r.name === 'string' && r.name.trim() ? r.name.trim() : link,
    type: r.type === 'custom' ? 'custom' : 'social',
    isPublic: r.isPublic === false || r.isPublic === 'false' ? 'false' : 'true',
    description: typeof r.description === 'string' ? r.description : null,
    ...(typeof r.icon === 'string' ? { icon: r.icon } : {}),
  };
}

/** "Others" is the events app's catch-all. "Online" is the shared gathering for an event with no city. Neither is a place. */
function isCatchAllGathering(name: string | null | undefined): boolean {
  const key = (name ?? '').trim().toLowerCase();
  return key === 'others' || key === 'online';
}

function shownGatheringCity(city: string): string {
  return isCatchAllGathering(city) ? '' : city;
}

/**
 * The place line of the drawer: the event's own venue address; for an event with no venue, its gathering's location.
 * A catch-all gathering is never shown.
 */
export function eventAddress(raw: Pick<EventDetailResponse, 'venue' | 'location'>): string | null {
  const venue = raw.venue?.address?.trim();
  if (venue) return venue;
  const gathering = raw.location?.location?.trim();
  return gathering && !isCatchAllGathering(gathering) ? gathering : null;
}

/** The URL as given (trimmed) when it is an `http` or `https` address, otherwise null. */
export function httpUrlOrNull(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  const value = url.trim();
  if (!value) return null;
  try {
    const { protocol } = new URL(value);
    return protocol === 'https:' || protocol === 'http:' ? value : null;
  } catch {
    return null;
  }
}

const REGISTRATION_RESOURCE = 'registration';

/** The link of the event-level resource named "Registration" (any case, end spaces ignored), when it is a web address. */
function registrationResource(resources: unknown[] | null | undefined): string | null {
  for (const raw of Array.isArray(resources) ? resources : []) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    if (typeof r.name !== 'string' || r.name.trim().toLowerCase() !== REGISTRATION_RESOURCE) continue;
    const link = httpUrlOrNull(r.link);
    if (link) return link;
  }
  return null;
}

/**
 * LAB-3334: the event's own link. `websiteUrl` comes first. When it is empty or not a web address, the link of the
 * event-level resource named "Registration" (any case, end spaces ignored) is the fallback. Some synced events (for
 * example Luma imports) have an empty `websiteUrl` and keep their page there.
 */
export function toEventUrl(
  websiteUrl: string | null | undefined,
  resources: unknown[] | null | undefined,
): string | null {
  return toEventLinks(websiteUrl, null, resources).eventUrl;
}

/**
 * LAB-3456: the event's links, one rule for the drawer and Preview. Only `http` and `https` addresses count.
 * - `registrationUrl`: the registration link, else the "Registration" resource's link.
 * - `eventUrl`: the event's own page row: the website, else the registration link (LAB-3334).
 * - `registerUrl`: what Register opens: the registration link, else the website.
 * With both a website and a registration link, the page row shows the website and Register opens the registration.
 */
export function toEventLinks(
  websiteUrl: string | null | undefined,
  registrationUrl: string | null | undefined,
  resources: unknown[] | null | undefined,
): Pick<EventDetail, 'eventUrl' | 'registrationUrl' | 'registerUrl'> {
  const website = httpUrlOrNull(websiteUrl);
  const registration = httpUrlOrNull(registrationUrl) ?? registrationResource(resources);
  return { eventUrl: website ?? registration, registrationUrl: registration, registerUrl: registration ?? website };
}

/** "https://www.x.com/plabs/" → "x.com/plabs". */
function linkLabel(href: string): string {
  const { host, pathname, search } = new URL(href);
  const path = pathname === '/' ? '' : pathname.replace(/\/$/, '');
  return `${host.replace(/^www\./, '')}${path}${search}`;
}

/**
 * LAB-3451: the event's social handles as links, by `normalizeSocialHandle()`, the form's own rule. An email becomes a
 * `mailto:` link. A handle that gives no `http` or `https` address (or no valid email) is left out, so no other scheme
 * reaches an `href`. Duplicates show once.
 */
export function toEventSocials(contactInfos: unknown): EventSocialLink[] {
  if (!contactInfos || typeof contactInfos !== 'object' || Array.isArray(contactInfos)) return [];
  const out: EventSocialLink[] = [];
  const seen = new Set<string>();
  for (const [platform, handles] of Object.entries(contactInfos as Record<string, unknown>)) {
    const key = platform.trim().toLowerCase();
    const name = SOCIAL_PLATFORMS.find((p) => p.value === key)?.label ?? platform.trim();
    for (const handle of Array.isArray(handles) ? handles : []) {
      if (typeof handle !== 'string' || !handle.trim()) continue;
      let link: EventSocialLink | null = null;
      if (key === 'email') {
        const email = handle.trim().replace(/^mailto:/i, '');
        if (isValidEmail(email) && !/[\s?#&/]/.test(email))
          link = { platform: name, href: `mailto:${email}`, label: email };
      } else {
        const href = httpUrlOrNull(normalizeSocialHandle(key, handle));
        if (href) link = { platform: name, href, label: linkLabel(href) };
      }
      if (!link || seen.has(link.href)) continue;
      seen.add(link.href);
      out.push(link);
    }
  }
  return out;
}

function uniqueNames(names: (string | null | undefined)[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of names) {
    const name = raw?.trim();
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    out.push(name);
  }
  return out;
}

function cityOf(location: string): string {
  return location.split(',')[0]?.trim() || location;
}

export function toEventDetail(raw: EventDetailResponse): EventDetail {
  const details = raw.details;
  const timezone = safeTimezone(raw.timezone || raw.location?.timezone);
  const allDay = raw.allDay === true;
  // LAB-3639: each host keeps the directory match the API sent. The older guest-row fallback is names only.
  // LAB-3655: a matched host is kept once per profile, so namesakes linked to two people both show.
  const partyHosts = uniqueHosts([details?.host, ...(details?.coHosts ?? [])], { ignoreCase: true, byMatch: true });
  const hosts = partyHosts.length
    ? partyHosts
    : uniqueHosts(
        (raw.hosts ?? []).map((h) => ({ name: h.name })),
        { ignoreCase: true },
      );
  const tagNames = uniqueNames((details?.tags ?? []).map((t) => t.name));
  const focusAreas = uniqueNames(tagNames.map(toFocusAreaCode));
  const tags = tagNames.filter((name) => !toFocusAreaCode(name)).map(toEventTag);
  const access = toEventAccess(details?.accessOption, details?.accessType, raw.type);

  return {
    uid: raw.uid,
    name: raw.name,
    startDate: raw.startDate,
    endDate: raw.endDate,
    timezone,
    mode: toEventMode(details?.format, raw.type),
    access,
    status: raw.status ?? null,
    allDay,
    dateLine: formatEventDateLine(raw.startDate, raw.endDate, timezone, allDay),
    address: eventAddress(raw),
    locationUrl: details?.locationUrl?.trim() || null,
    locationInstructions: (raw.venue?.address?.trim() && details?.locationInstructions?.trim()) || null,
    image: raw.logo || raw.banner || null,
    focusAreas,
    tags,
    hosts,
    description: raw.description?.trim() || raw.shortDescription?.trim() || null,
    agenda: toAgendaDays(details?.agenda ?? null, timezone),
    socials: toEventSocials(details?.contactInfos),
    websiteUrl: raw.websiteUrl,
    externalId: raw.externalId || null,
    ...toEventLinks(raw.websiteUrl, raw.registrationUrl, raw.resources),
    gathering: raw.location
      ? {
          uid: raw.location.uid,
          location: raw.location.location,
          city: shownGatheringCity(raw.location.city?.trim() || cityOf(raw.location.location)),
          timezone: safeTimezone(raw.location.timezone || raw.timezone),
          resources: (raw.location.resources ?? []).map(toResource).filter((r): r is Resource => !!r),
          events: (raw.location.events ?? []).map(({ uid, name, startDate, endDate }) => ({
            uid,
            name,
            startDate,
            endDate,
          })),
        }
      : null,
    inviteOnly: access === 'INVITE ONLY' || normalizeKey(raw.type) === 'INVITE ONLY',
    goingCount: raw.goingCount ?? 0,
    faces: (raw.faces ?? []).slice(0, 3),
    viewer: raw.viewerGoing && raw.viewer ? raw.viewer : null,
  };
}

/** A guests-list row (`GET /v1/irl/locations/:uid/guests?eventUid=`), as `transformMembers` reads it. */
export function toEventAttendee(raw: any, eventUid: string): EventAttendee {
  const teamUid: string | undefined = raw?.team?.uid ?? raw?.teamUid;
  const memberships: any[] = [...(raw?.member?.teamMemberRoles ?? []), ...(raw?.teamMemberRoles ?? [])];
  const membership = memberships.find((tm) => (tm?.team?.uid ?? tm?.teamUid) === teamUid) ?? null;
  const event = (raw?.events ?? []).find((e: any) => e?.uid === eventUid);
  const roles: EventRoleName[] = [];
  if (event?.isHost) roles.push('Host');
  if (event?.isSpeaker) roles.push('Speaker');
  if (event?.isSponsor) roles.push('Sponsor');

  return {
    memberUid: raw?.memberUid ?? raw?.member?.uid ?? '',
    name: raw?.member?.name ?? '',
    image: raw?.member?.image?.url || null,
    role: membership?.role?.trim() || null,
    teamName: raw?.team?.name ?? membership?.team?.name ?? null,
    roles,
  };
}

const ROLE_ORDER: EventRole[] = ['Attendee', 'Speaker', 'Host', 'Sponsor'];

/** The caller's own rows at a gathering (`GET /v1/irl/locations/:uid/guests/:memberUid?type=upcoming`). */
export function toMyGatheringPlans(rows: unknown): MyGatheringPlans {
  const list: any[] = Array.isArray(rows) ? rows : [];
  const first = list[0] ?? {};
  const eventRows = list.filter((r) => r?.event?.uid ?? r?.eventUid);
  const eventUids = Array.from(new Set(eventRows.map((r) => (r.event?.uid ?? r.eventUid) as string)));
  const eventRoles: EventRoleSelection[] = eventUids.map((uid) => {
    const row = eventRows.find((r) => (r.event?.uid ?? r.eventUid) === uid);
    const roles = ROLE_ORDER.filter(
      (role) =>
        role === 'Attendee' ||
        (role === 'Host' && row?.isHost) ||
        (role === 'Speaker' && row?.isSpeaker) ||
        (role === 'Sponsor' && row?.isSponsor),
    );
    return { eventUid: uid, roles: roles.length > 1 ? roles.filter((r) => r !== 'Attendee') : roles };
  });

  return {
    eventUids,
    eventRoles,
    topics: Array.isArray(first.topics) ? first.topics : [],
    reason: typeof first.reason === 'string' ? first.reason : '',
    teamUid: first.teamUid || first.team?.uid || null,
    checkInDate: first.additionalInfo?.checkInDate || null,
    checkOutDate: first.additionalInfo?.checkOutDate || null,
    telegramId: first.telegramId || first.member?.telegramHandler || null,
    officeHours: first.officeHours || first.member?.officeHours || null,
  };
}

export const EMPTY_PLANS: MyGatheringPlans = {
  eventUids: [],
  eventRoles: [],
  topics: [],
  reason: '',
  teamUid: null,
  checkInDate: null,
  checkOutDate: null,
  telegramId: null,
  officeHours: null,
};

export function toEventRolesPayload(eventUid: string, roles: EventRole[] = []): EventRolesPayload {
  return {
    uid: eventUid,
    isHost: roles.includes('Host'),
    isSpeaker: roles.includes('Speaker'),
    isSponsor: roles.includes('Sponsor'),
  };
}
