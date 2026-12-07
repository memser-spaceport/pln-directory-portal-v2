import { formatDistanceStrict } from 'date-fns';

import type { TeamMissingField } from '@/services/teams/team-viewers.service';

/** Labels for the missing fields, in the order the card lists them (Figma "F1 landing · Who viewed Acme"). */
export const MISSING_FIELD_LABELS: Record<TeamMissingField, string> = {
  focusAreas: 'Focus areas',
  events: 'Events you’re going to',
  deals: 'Deals for network teams',
};

const MISSING_ORDER: TeamMissingField[] = ['focusAreas', 'events', 'deals'];

/** The missing fields the page knows, in card order, without repeats. Unknown keys from a newer API are skipped. */
export function knownMissingFields(missing: readonly string[] | null | undefined): TeamMissingField[] {
  const set = new Set(missing ?? []);
  return MISSING_ORDER.filter((field) => set.has(field));
}

/** The F1 window (LAB-3534): the API sends it as `windowDays`; this is only for a body without a usable one. */
export const DEFAULT_VIEWERS_WINDOW_DAYS = 14;

/**
 * The window as the F1 email words it, from the API's `windowDays`, so the page and the email cannot drift:
 * 14 → "2 weeks", 7 → "week", 30 → "30 days", 1 → "day". Reads after "in the last" and "last".
 */
export function viewersWindowLabel(windowDays: number | null | undefined): string {
  const days =
    typeof windowDays === 'number' && Number.isInteger(windowDays) && windowDays > 0
      ? windowDays
      : DEFAULT_VIEWERS_WINDOW_DAYS;
  if (days % 7 === 0) return days === 7 ? 'week' : `${days / 7} weeks`;
  return days === 1 ? 'day' : `${days} days`;
}

/**
 * The line under the title. `outsideCount` signed-out visitors are part of `total` (LAB-3556); with none the line
 * names members only, as before.
 */
export function membersViewedLine(
  total: number,
  teamName: string,
  windowDays: number | null | undefined,
  outsideCount = 0,
): string {
  const window = viewersWindowLabel(windowDays);
  const visitors = Math.max(0, outsideCount);
  if (visitors === 0) {
    if (total === 0) return `No members viewed ${teamName}’s team profile in the last ${window}.`;
    return `${total} ${total === 1 ? 'member' : 'members'} viewed ${teamName}’s team profile in the last ${window}.`;
  }
  const members = Math.max(0, total - visitors);
  const visitorPart = outsideNetworkTitle(visitors);
  if (members === 0) return `${visitorPart} viewed ${teamName}’s team profile in the last ${window}.`;
  return `${members} ${members === 1 ? 'member' : 'members'} and ${visitorPart} viewed ${teamName}’s team profile in the last ${window}.`;
}

/**
 * The note under the list. With signed-out visitors counted (LAB-3556) it can no longer say only signed-in members
 * are; that wording waits for design.
 */
export function viewersCountedNote(teamName: string, outsideCount = 0): string {
  if (outsideCount > 0) {
    return `Everyone who opened ${teamName}’s team page is counted, signed in or not. Someone who came back counts once.`;
  }
  return `Only signed-in members who opened ${teamName}’s team page are counted. Someone who came back counts once.`;
}

export function viewersHeading(total: number, windowDays: number | null | undefined): string {
  return `${total} ${total === 1 ? 'viewer' : 'viewers'} · last ${viewersWindowLabel(windowDays)}`;
}

/** "2 days ago". '' for an unreadable date; "just now" for a date ahead of this clock. */
export function timeAgo(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  if (date.getTime() > now.getTime()) return 'just now';
  return formatDistanceStrict(date, now, { addSuffix: true });
}

/** The title of the one row for all signed-out visitors (LAB-3555 members, LAB-3556 teams). */
export function outsideNetworkTitle(count: number): string {
  return `${count} ${count === 1 ? 'visitor' : 'visitors'} outside the network`;
}

export const OUTSIDE_NETWORK_LINE = "Viewed without signing in, so names aren't shown.";

/** "Last visit 2 days ago"; '' when the date is missing or unreadable. */
export function lastVisitLine(lastViewedAt: string | null, now?: Date): string {
  const when = lastViewedAt ? timeAgo(lastViewedAt, now) : '';
  return when ? `Last visit ${when}` : '';
}

/** "Viewed 2 times · last 2 days ago" for a repeat viewer, "Viewed 6 days ago" for one view. */
export function viewedLine(views: number, lastViewedAt: string, now?: Date): string {
  const when = timeAgo(lastViewedAt, now);
  if (views > 1) return when ? `Viewed ${views} times · last ${when}` : `Viewed ${views} times`;
  return when ? `Viewed ${when}` : 'Viewed';
}

/** "Partner · Placeholder VC"; either part may be missing. '' when both are. */
export function roleAndTeam(roleTitle: string | null, teamName: string | null): string {
  return [roleTitle, teamName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' · ');
}

/** "DO" for Daniel Okoye; the first letter for a one-word name. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const first = words[0][0] ?? '';
  const last = words.length > 1 ? (words[words.length - 1][0] ?? '') : '';
  return `${first}${last}`.toUpperCase();
}

/** The three avatar tints in Figma, picked from the name so a member keeps theirs. */
export const AVATAR_TINTS = ['#dee8ff', '#dcf5e8', '#feecdb'] as const;

export function avatarTint(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TINTS[hash % AVATAR_TINTS.length];
}
