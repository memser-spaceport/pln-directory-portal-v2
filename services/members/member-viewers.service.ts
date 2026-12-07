import type { TeamViewer, TeamViewerRole } from '@/services/teams/team-viewers.service';
import { getHeader } from '@/utils/common.utils';

/** One member who viewed the profile in the window. The same shape as an F1 team viewer (contract `TeamViewer`). */
export type MemberViewer = TeamViewer;

export type MemberMissingField = 'bio' | 'skills' | 'officeHours';

/** `GET v1/members/:uid/viewers` (LAB-3547, contract `MemberViewersResponse`). */
export interface MemberViewersResponse {
  member: { uid: string; name: string };
  /** Days the list covers (30). The page words its window from this. */
  windowDays: number;
  /** Distinct viewers in the window: the members in `viewers` plus `outsideNetwork.count`. */
  total: number;
  roleMix: { role: TeamViewerRole; count: number }[];
  /** The role mix as the M1 email words it, e.g. "2 founders · 1 investor"; '' when `total` is 0. */
  roleMixLabel: string;
  /** Signed-in members only, latest view first. */
  viewers: MemberViewer[];
  /** Signed-out visitors in the window (LAB-3555). Never named. */
  outsideNetwork: OutsideNetworkViewers;
  /** Profile fields that are empty, in display order. */
  missing: MemberMissingField[];
}

/** Distinct signed-out visitors in the window (LAB-3555), counted by visitor id. */
export interface OutsideNetworkViewers {
  count: number;
  /** Their latest visit; null when `count` is 0. */
  lastViewedAt: string | null;
}

const NO_OUTSIDE_VIEWERS: OutsideNetworkViewers = { count: 0, lastViewedAt: null };

/** The API's `outsideNetwork`, or no visitors when it is missing or not the contract (an API from before LAB-3555). */
function readOutsideNetwork(value: unknown): OutsideNetworkViewers {
  if (!value || typeof value !== 'object') return NO_OUTSIDE_VIEWERS;
  const { count, lastViewedAt } = value as Partial<OutsideNetworkViewers>;
  if (typeof count !== 'number' || !Number.isInteger(count) || count <= 0) return NO_OUTSIDE_VIEWERS;
  return { count, lastViewedAt: typeof lastViewedAt === 'string' ? lastViewedAt : null };
}

export type MemberViewersResult =
  | { kind: 'ok'; data: MemberViewersResponse }
  | { kind: 'forbidden' }
  | { kind: 'not-found' }
  | { kind: 'error' };

/**
 * Who viewed a member's profile in the last `windowDays` days (LAB-3547). The API answers 200 only to that member,
 * 403 to anyone else (directory admins too), and 404 for an unknown member or while its own switch is off.
 *
 * Server-side, with the visitor's token: the page renders the list only for the member the API allowed. Never throws;
 * any other failure is `error`.
 */
export async function getMemberViewers(memberUid: string, authToken: string | undefined): Promise<MemberViewersResult> {
  try {
    const response = await fetch(
      `${process.env.DIRECTORY_API_URL}/v1/members/${encodeURIComponent(memberUid)}/viewers`,
      {
        method: 'GET',
        headers: getHeader(authToken),
        cache: 'no-store',
      },
    );
    if (response.status === 403) return { kind: 'forbidden' };
    if (response.status === 404) return { kind: 'not-found' };
    if (!response.ok) return { kind: 'error' };
    const data = (await response.json()) as MemberViewersResponse;
    if (!data || !data.member || !Array.isArray(data.viewers)) return { kind: 'error' };
    return { kind: 'ok', data: { ...data, outsideNetwork: readOutsideNetwork(data.outsideNetwork) } };
  } catch {
    return { kind: 'error' };
  }
}
