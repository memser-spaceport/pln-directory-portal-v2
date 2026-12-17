import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';

import type { EventHost, EventHostMatch } from './event-drawer.types';
import type { EventHostLink } from './event-submission.types';

/*
 * LAB-3639: event hosts with the directory member or team their name matches. The events API decides the match
 * (LAB-3637: exact name, one visible member or team, else null); the frontend only reads it, builds the profile
 * address and picks the picture.
 */

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const text = (value: unknown): string | null => (typeof value === 'string' && value.trim() ? value.trim() : null);

/** A host's `match`, checked. Absent, null or malformed (an older API, a bad row) gives null: the host stays text. */
export function toHostMatch(value: unknown): EventHostMatch | null {
  if (!isRecord(value)) return null;
  const kind = value.kind;
  const uid = text(value.uid);
  if ((kind !== 'member' && kind !== 'team') || !uid) return null;
  return { kind, uid, image: text(value.image) };
}

/** A host's saved `link` (LAB-3655), checked: a member or a team with a uid, else null. */
export function toHostLink(value: unknown): EventHostLink | null {
  if (!isRecord(value)) return null;
  const kind = value.kind;
  const uid = text(value.uid);
  if ((kind !== 'member' && kind !== 'team') || !uid) return null;
  return { kind, uid };
}

/**
 * The hosts in order (the host, then the co-hosts), each once by name, the first one kept. The drawer dedupes names
 * whatever their case; the All Events lists compare them as written. Entries with no name are dropped.
 */
export function uniqueHosts(entries: unknown[], { ignoreCase }: { ignoreCase: boolean }): EventHost[] {
  const seen = new Set<string>();
  const out: EventHost[] = [];
  for (const entry of entries) {
    if (!isRecord(entry)) continue;
    const name = text(entry.name);
    if (!name) continue;
    const key = ignoreCase ? name.toLowerCase() : name;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ name, match: toHostMatch(entry.match) });
  }
  return out;
}

/** The LabOS profile of a matched host. */
export function hostHref(match: EventHostMatch): string {
  return `${match.kind === 'member' ? '/members' : '/teams'}/${encodeURIComponent(match.uid)}`;
}

/** A matched host's picture: the member's photo or the team's logo, else the generated mark for its name. */
export function hostImage(host: { name: string; match: EventHostMatch }): string {
  return host.match.image || getDefaultAvatar(host.name);
}
