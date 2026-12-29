import type { AllEventsItem } from '@/services/events/all-events.types';
import type { EventHostMatch } from '@/services/events/event-drawer.types';

/** How many past events the bar above the List unfolds (LAB-3576): the most recent that match. */
export const RECENT_PAST_INLINE = 10;
/** How many events a "You're going" / "You went" card lists before "All N on your profile". */
export const SIDE_EVENTS_SHOWN = 3;
/** How many hosts "Who hosts" lists. */
export const HOSTS_SHOWN = 4;
/**
 * "Who hosts" shows only when at least this many hosts have at least `HOSTS_MIN_EVENTS` events in the span: with
 * fewer, the card would be a list of one-off hosts. One place to tune it once LAB-3571 reports the real coverage.
 */
export const HOSTS_MIN_REPEAT = 2;
export const HOSTS_MIN_EVENTS = 2;

/**
 * A host for "Who hosts": its name, how many events it hosted or co-hosted in the span, its events-app logo if known,
 * and the directory member or team its name matches (LAB-3639).
 */
export interface HostSummary {
  name: string;
  count: number;
  logo: string | null;
  match: EventHostMatch | null;
}

/** The day one year before `todayIso` ("2030-12-08" → "2029-12-08"). */
function yearBefore(todayIso: string): string {
  return `${Number(todayIso.slice(0, 4)) - 1}${todayIso.slice(4)}`;
}

/**
 * "Who hosts" (LAB-3576): every host and co-host of the events that start from one year before today on, past and
 * upcoming, by how many of those events name it, then by name. Each event counts once per host. The logo is the one a
 * host carries as a main host; co-hosts come with none. Empty when fewer than `HOSTS_MIN_REPEAT` hosts have
 * `HOSTS_MIN_EVENTS` or more events, so the page shows no card.
 *
 * A host with a match is one member or team (LAB-3655): namesakes linked to two profiles are two rows, and one profile
 * under two names is one row, named as its first event names it. A host with no match counts toward the one profile
 * that has its name; with none, or with two or more (which one is unknown), it is a row of its own name.
 */
export function whoHosts(items: AllEventsItem[], todayIso: string): HostSummary[] {
  const from = yearBefore(todayIso);
  const seen = new Set<string>();
  // The live list and the past list can both hold an event that has just ended.
  const events = items.filter((item) => {
    if (seen.has(item.uid) || item.startDay < from) return false;
    seen.add(item.uid);
    return true;
  });
  const profileOf = (match: EventHostMatch) => `${match.kind}:${match.uid}`;
  // The profiles each name is matched to, so an unmatched name can count toward the one profile that has it.
  const profilesByName = new Map<string, Set<string>>();
  events.forEach((item) =>
    item.hosts.forEach(({ name, match }) => {
      if (match) profilesByName.set(name, (profilesByName.get(name) ?? new Set()).add(profileOf(match)));
    }),
  );
  const keyOf = ({ name, match }: { name: string; match: EventHostMatch | null }) => {
    if (match) return profileOf(match);
    const profiles = profilesByName.get(name);
    return profiles?.size === 1 ? [...profiles][0] : `name:${name}`;
  };
  const counts = new Map<string, HostSummary>();
  events.forEach((item) => {
    const counted = new Set<string>();
    item.hosts.forEach((entry, i) => {
      const key = keyOf(entry);
      const host = counts.get(key) ?? { name: entry.name, count: 0, logo: null, match: null };
      // One profile named twice in an event is still one event.
      if (!counted.has(key)) host.count += 1;
      counted.add(key);
      if (i === 0 && item.hostLogo && !host.logo) host.logo = item.hostLogo;
      if (entry.match && !host.match) host.match = entry.match;
      counts.set(key, host);
    });
  });
  const ranked = Array.from(counts.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  if (ranked.filter((host) => host.count >= HOSTS_MIN_EVENTS).length < HOSTS_MIN_REPEAT) return [];
  return ranked.slice(0, HOSTS_SHOWN);
}

/** "You're going": the live and upcoming events the member is going to, soonest first. Never filtered. */
export function goingEvents(liveItems: AllEventsItem[], goingUids: Set<string>): AllEventsItem[] {
  return liveItems.filter((item) => goingUids.has(item.uid)).sort((a, b) => a.startDate.localeCompare(b.startDate));
}

/** "You went": the past events the member went to, most recent first. Never filtered. */
export function wentEvents(pastItems: AllEventsItem[], wentUids: Set<string>): AllEventsItem[] {
  return pastItems.filter((item) => wentUids.has(item.uid)).sort((a, b) => b.startDate.localeCompare(a.startDate));
}

/** The bar above the List: what pressing it unfolds, given how many past events match in all. */
export function recentPastLabel(total: number): string {
  if (total > RECENT_PAST_INLINE) return `Show the ${RECENT_PAST_INLINE} most recent past events`;
  return total === 1 ? 'Show the past event' : `Show the ${total} past events`;
}

/** "Today · Dec 8": the rule where the past ends, from the page's own today. */
export function todayRuleLabel(todayIso: string): string {
  return new Date(`${todayIso}T12:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
