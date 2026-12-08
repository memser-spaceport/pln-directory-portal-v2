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

/**
 * The page keeps this wording, the same as the email. The count is 60 days. The page does not name that window.
 * Reads after "in the last" and "last".
 */
export function viewersWindowLabel(_windowDays?: number | null): string {
  return '2 weeks';
}

export function membersViewedLine(total: number, teamName: string, windowDays: number | null | undefined): string {
  const window = viewersWindowLabel(windowDays);
  if (total === 0) return `No members viewed ${teamName}’s team profile in the last ${window}.`;
  return `${total} ${total === 1 ? 'member' : 'members'} viewed ${teamName}’s team profile in the last ${window}.`;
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

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * "Viewed 2 times · last 2 days ago" for a repeat viewer, "Viewed 6 days ago" for one view.
 * A last view older than a week says "more than a week ago", because the window is 60 days and the
 * email can name a view from earlier than the last 14 days.
 */
export function viewedLine(views: number, lastViewedAt: string, now: Date = new Date()): string {
  const date = new Date(lastViewedAt);
  if (Number.isNaN(date.getTime())) return views > 1 ? `Viewed ${views} times` : 'Viewed';
  if (now.getTime() - date.getTime() > WEEK_MS) {
    return views > 1 ? `Viewed ${views} times · more than a week ago` : 'Viewed more than a week ago';
  }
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
