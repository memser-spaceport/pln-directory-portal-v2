import { getHeader } from '@/utils/common.utils';

/** One member who viewed the team page in the window, as `GET v1/teams/:uid/viewers` returns them. */
export interface TeamViewer {
  memberUid: string;
  name: string;
  imageUrl: string | null;
  roleTitle: string | null;
  teamName: string | null;
  isInvestor: boolean;
  views: number;
  /** ISO date of the last view. The list is sorted by it, newest first. */
  lastViewedAt: string;
}

export type TeamViewerRole = 'investor' | 'founder' | 'engineer' | 'designer' | 'product' | 'operations' | 'other';

export type TeamMissingField = 'focusAreas' | 'events' | 'deals';

export interface TeamViewersResponse {
  team: { uid: string; name: string; logoUrl: string | null };
  /** Days the list covers (14 since LAB-3534). The page words its window from this. */
  windowDays: number;
  /** Distinct viewers in the window: the members in `viewers` plus `outsideNetwork.count`. */
  total: number;
  roleMix: { role: TeamViewerRole; count: number }[];
  /** The role mix as the email words it, e.g. "1 investor · 1 founder · 1 engineer"; '' when `total` is 0. */
  roleMixLabel: string;
  /** Signed-in members only, latest view first. */
  viewers: TeamViewer[];
  /** Signed-out visitors in the window (LAB-3556). Never named. */
  outsideNetwork: OutsideNetworkViewers;
  /** Team profile fields that are empty, in display order. */
  missing: TeamMissingField[];
}

/** Distinct signed-out visitors in the window (LAB-3555 members, LAB-3556 teams), counted by visitor id. */
export interface OutsideNetworkViewers {
  count: number;
  /** Their latest visit; null when `count` is 0. */
  lastViewedAt: string | null;
}

const NO_OUTSIDE_VIEWERS: OutsideNetworkViewers = { count: 0, lastViewedAt: null };

/** The API's `outsideNetwork`, or no visitors when it is missing or not the contract (an API from before it). */
export function readOutsideNetwork(value: unknown): OutsideNetworkViewers {
  if (!value || typeof value !== 'object') return NO_OUTSIDE_VIEWERS;
  const { count, lastViewedAt } = value as Partial<OutsideNetworkViewers>;
  if (typeof count !== 'number' || !Number.isInteger(count) || count <= 0) return NO_OUTSIDE_VIEWERS;
  return { count, lastViewedAt: typeof lastViewedAt === 'string' ? lastViewedAt : null };
}

export type TeamViewersResult =
  | { kind: 'ok'; data: TeamViewersResponse }
  | { kind: 'forbidden' }
  | { kind: 'not-found' }
  | { kind: 'error' };

/**
 * Who viewed a team's profile in the last `windowDays` days (LAB-3504; 14 since LAB-3534). The API answers
 * 200 to the team's current members and directory admins (LAB-3534), 403 to anyone else, and 404 for
 * an unknown team or while its own switch is off.
 *
 * Server-side, with the visitor's token: the page renders the list only for a
 * visitor the API allowed. Never throws; any other failure is `error`.
 */
export async function getTeamViewers(teamUid: string, authToken: string | undefined): Promise<TeamViewersResult> {
  try {
    const response = await fetch(`${process.env.DIRECTORY_API_URL}/v1/teams/${encodeURIComponent(teamUid)}/viewers`, {
      method: 'GET',
      headers: getHeader(authToken),
      cache: 'no-store',
    });
    if (response.status === 403) return { kind: 'forbidden' };
    if (response.status === 404) return { kind: 'not-found' };
    if (!response.ok) return { kind: 'error' };
    const data = (await response.json()) as TeamViewersResponse;
    if (!data || !Array.isArray(data.viewers)) return { kind: 'error' };
    return { kind: 'ok', data: { ...data, outsideNetwork: readOutsideNetwork(data.outsideNetwork) } };
  } catch {
    return { kind: 'error' };
  }
}
