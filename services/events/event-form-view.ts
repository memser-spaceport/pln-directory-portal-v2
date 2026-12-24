import { formatEventDateLine, safeTimezone } from './event-dates';
import {
  toAgendaDays,
  toEventAccess,
  toEventLinks,
  toEventMode,
  toEventSocials,
  toEventTag,
} from './event-drawer.mappers';
import { toFocusAreaCode } from './focus-areas';
import { toHostLink, toHostMatch, uniqueHosts } from './event-hosts';
import type { EventDetail, EventDetailResponse, EventDetailsPartyResponse } from './event-drawer.types';
import {
  browserTimezone,
  defaultEventFormValues,
  descriptionText,
  eventInstants,
  fromContactInfos,
  fromInstant,
  toContactInfos,
  toHttpUrl,
} from './event-form';
import type {
  EditableEvent,
  EventAccessOption,
  EventBodyAgenda,
  EventBodyCoHost,
  EventFormat,
  EventFormHostLink,
  EventFormValues,
  EventStatus,
} from './event-submission.types';

/*
 * The two views of the event form's values: the event as LabOS will show it (Preview and the edit page's read-only
 * view, both drawn by the drawer's `EventSummary`), and the form filled from a stored event (the edit page).
 */

/**
 * `GET /v1/irl/events/:uid` as the edit page reads it: the event read, plus the status and the fields the form fills.
 * The backend returns them to the submitter and a directory admin. Each is optional here, and the mapping falls back
 * to `details`, so an event stored before these fields existed still opens.
 */
export interface EventEditResponse extends EventDetailResponse {
  updatedAt?: string | null;
  logoUid?: string | null;
  format?: string | null;
  accessOption?: string | null;
  tags?: string[] | null;
  hostName?: string | null;
  hostEmail?: string | null;
  coHosts?: EventBodyCoHost[] | null;
  registrationUrl?: string | null;
  meetingUrl?: string | null;
  contactInfos?: Record<string, string[]> | null;
  agenda?: EventBodyAgenda | null;
  address?: {
    address?: string | null;
    city?: string | null;
    state?: string | null;
    country?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    locationUrl?: string | null;
    locationInstructions?: string | null;
  } | null;
}

const FORMAT_BY_MODE: Record<string, EventFormat> = { 'In-Person': 'IN_PERSON', Virtual: 'VIRTUAL', Hybrid: 'HYBRID' };
const ACCESS_BY_LABEL: Record<string, EventAccessOption> = {
  'FREE w/ RSVP': 'OPEN',
  PAID: 'PAID',
  'INVITE ONLY': 'INVITE',
};

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

function readAgenda(raw: EventEditResponse): EventBodyAgenda | null {
  const agenda = raw.agenda ?? raw.details?.agenda;
  if (!agenda || !Array.isArray(agenda.sessions) || !agenda.sessions.length) return null;
  const summary = (agenda as { agendaSummary?: unknown }).agendaSummary;
  return {
    sessions: agenda.sessions as EventBodyAgenda['sessions'],
    agendaSummary: typeof summary === 'string' ? summary : null,
  };
}

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/**
 * A host's saved link (LAB-3655) as the form holds it, with the picture of the profile it matches (the API gives the
 * match from the link first). A link with no such match keeps the generated mark. No link read is `undefined`, not
 * `null`: the API leaves out a link to a hidden profile, so the form must not send `null` and clear it.
 */
function formLink(party: EventDetailsPartyResponse | null | undefined): EventFormHostLink | undefined {
  const link = toHostLink(party?.link);
  if (!link) return undefined;
  const match = toHostMatch(party?.match);
  return { ...link, image: match && match.kind === link.kind && match.uid === link.uid ? match.image : null };
}

/**
 * The co-host rows with their saved links. The rows (names and emails) and the links (on `details.coHosts`) come in two
 * lists: each row takes the link of the first co-host not yet used with the same name, so namesakes keep their order.
 */
function coHostRows(rows: (EventBodyCoHost | null | undefined)[], parties: EventDetailsPartyResponse[]) {
  const used = new Set<number>();
  return rows.map((row) => {
    const name = text(row?.name);
    const at = parties.findIndex((party, i) => !used.has(i) && sameName(text(party?.name), name));
    if (at >= 0) used.add(at);
    const link = at >= 0 ? formLink(parties[at]) : undefined;
    // Typing this name back after an edit brings the loaded link (or its unknown state) back.
    return { name, email: text(row?.email), link, linkRestore: { name, link } };
  });
}

/** A stored event as the edit page holds it: its status, and the form filled with its values. */
export function toEditableEvent(raw: EventEditResponse): EditableEvent {
  const details = raw.details;
  const timezone = safeTimezone(raw.timezone || raw.location?.timezone || browserTimezone());
  const start = fromInstant(raw.startDate, timezone);
  const end = fromInstant(raw.endDate, timezone);
  const mode = toEventMode(raw.format ?? details?.format, raw.type);
  const access = toEventAccess(raw.accessOption ?? details?.accessOption, details?.accessType, raw.type);
  const address = raw.address;
  const venue = text(address?.address);
  const hasPlace = !!address && (address.latitude != null || !!text(address.city));
  const coHosts: (EventBodyCoHost | null | undefined)[] = raw.coHosts ?? details?.coHosts ?? [];
  const hostName = text(raw.hostName) || text(details?.host?.name);
  const hostLink = hostName && sameName(text(details?.host?.name), hostName) ? formLink(details?.host) : undefined;
  const tags = raw.tags ?? (details?.tags ?? []).map((tag) => tag.name);

  const values: EventFormValues = {
    ...defaultEventFormValues(timezone),
    accessOption: (access && ACCESS_BY_LABEL[access]) || 'OPEN',
    registrationUrl: text(raw.registrationUrl),
    logo: raw.logo ? { kind: 'stored', uid: raw.logoUid ?? null, url: raw.logo } : null,
    name: raw.name ?? '',
    format: (mode && FORMAT_BY_MODE[mode]) || 'IN_PERSON',
    venue,
    place:
      venue && hasPlace
        ? {
            city: address?.city ?? null,
            state: address?.state ?? null,
            country: address?.country ?? null,
            latitude: address?.latitude ?? null,
            longitude: address?.longitude ?? null,
            locationUrl: address?.locationUrl ?? details?.locationUrl ?? null,
          }
        : null,
    instruction: text(address?.locationInstructions),
    meetingUrl: text(raw.meetingUrl),
    startDay: start.day,
    startTime: start.time,
    endDay: end.day,
    endTime: end.time,
    // The stored times count as picked, so a date change keeps them.
    chosenStartTime: start.day ? start.time : undefined,
    chosenEndTime: end.day ? end.time : undefined,
    description: raw.description ?? '',
    agenda: readAgenda(raw),
    tags: Array.from(new Set(tags.map(text).filter(Boolean))),
    hostName,
    hostEmail: text(raw.hostEmail),
    // The saved links, so an edit sends them back as they are (LAB-3655).
    hostLink,
    hostLinkRestore: { name: hostName, link: hostLink },
    coHosts: coHostRows(coHosts, details?.coHosts ?? []),
    websiteUrl: text(raw.websiteUrl),
    socialHandles: fromContactInfos(raw.contactInfos),
  };

  return {
    uid: raw.uid,
    // An event read with no status is one every visitor can read: an approved event.
    status: raw.status ?? 'APPROVED',
    values,
    logoUrl: raw.logo ?? null,
    updatedAt: raw.updatedAt ?? null,
  };
}

/**
 * The event as LabOS will show it, from the values typed so far: what Preview and the edit page's read-only view
 * draw. A missing value is left out, as the drawer does for a stored event.
 */
export function toPreviewEvent(values: EventFormValues, uid = 'preview'): EventDetail {
  const timezone = safeTimezone(values.timezone);
  const instants = eventInstants(values);
  const hasVenue = values.format !== 'VIRTUAL';
  // LAB-3447: only a venue that Google found (a place is set) shows. Text that matched no place shows no location.
  const place = hasVenue && values.venue.trim() ? values.place : null;
  const venue = place ? values.venue.trim() : '';
  // LAB-3655: a picked or loaded link draws its profile and picture, as the drawer does for the saved event.
  const hostRows = [{ name: values.hostName, link: values.hostLink }, ...values.coHosts];
  const hosts = uniqueHosts(
    hostRows.map(({ name, link }) => ({
      name,
      match: link ? { kind: link.kind, uid: link.uid, image: link.image } : null,
    })),
    { ignoreCase: true, byMatch: true },
  );
  const access = toEventAccess(values.accessOption);

  return {
    uid,
    externalId: null,
    name: values.name.trim() || 'Untitled event',
    startDate: instants?.start ?? '',
    endDate: instants?.end ?? '',
    timezone,
    status: null,
    allDay: false,
    mode: toEventMode(values.format),
    access,
    dateLine: instants ? formatEventDateLine(instants.start, instants.end, timezone) : '',
    address: venue || null,
    locationUrl: place?.locationUrl ?? null,
    // LAB-3454: the instruction shows under a found venue only, as `address` does.
    locationInstructions: (venue && values.instruction.trim()) || null,
    image: values.logo ? (values.logo.kind === 'file' ? values.logo.previewUrl : values.logo.url) : null,
    focusAreas: Array.from(new Set(values.tags.map(toFocusAreaCode).filter((code): code is string => !!code))),
    tags: values.tags.filter((name) => !toFocusAreaCode(name)).map(toEventTag),
    // Typed names match nobody until the event is saved and the API reads it (LAB-3639); linked rows do (LAB-3655).
    hosts,
    description: descriptionText(values.description) ? values.description : null,
    agenda: toAgendaDays(values.agenda ? { ...values.agenda } : null, timezone),
    // LAB-3451: the same links as the drawer draws for the stored event.
    socials: toEventSocials(toContactInfos(values.socialHandles)),
    websiteUrl: toHttpUrl(values.websiteUrl),
    // LAB-3456: the drawer's rule, so Preview shows the website and the registration link both.
    ...toEventLinks(toHttpUrl(values.websiteUrl), toHttpUrl(values.registrationUrl), null),
    gathering: null,
    inviteOnly: access === 'INVITE ONLY',
    goingCount: 0,
    faces: [],
    viewer: null,
  };
}
