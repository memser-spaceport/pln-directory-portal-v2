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

/** Two host names are the same person's when they are equal trimmed and in any case (LAB-3655). */
export function sameHostName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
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
 *
 * With `byMatch` (the drawer, LAB-3655), a host with a match is kept once per member or team instead, so two people with
 * the same name both show and one profile named twice shows once. A host with no match is dropped when a matched host
 * has its name, wherever that one comes in the list, or when it repeats an earlier unmatched name.
 */
export function uniqueHosts(
  entries: unknown[],
  { ignoreCase, byMatch = false }: { ignoreCase: boolean; byMatch?: boolean },
): EventHost[] {
  const hosts = entries.flatMap((entry) => {
    if (!isRecord(entry)) return [];
    const name = text(entry.name);
    return name ? [{ name, key: ignoreCase ? name.toLowerCase() : name, match: toHostMatch(entry.match) }] : [];
  });
  // Names a matched host has, so an unmatched one goes whichever of the two comes first.
  const matchedNames = new Set(byMatch ? hosts.flatMap((host) => (host.match ? [host.key] : [])) : []);
  const names = new Set<string>();
  const profiles = new Set<string>();
  const out: EventHost[] = [];
  for (const { name, key, match } of hosts) {
    if (byMatch && match) {
      const profile = `${match.kind}:${match.uid}`;
      if (profiles.has(profile)) continue;
      profiles.add(profile);
    } else {
      if (names.has(key) || matchedNames.has(key)) continue;
      names.add(key);
    }
    out.push({ name, match });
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
