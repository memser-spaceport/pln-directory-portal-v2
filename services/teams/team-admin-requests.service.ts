import { customFetch } from '@/utils/fetch-wrapper';

/** LAB-3817: a member asks for the Team Admin role on their team, and a reviewer decides (backend LAB-3815). */
export type TeamAdminRequestStatus = 'OPEN' | 'APPROVED' | 'DECLINED' | 'CLOSED';

export type TeamAdminRequestRefusal = 'NOT_ON_TEAM' | 'NOT_APPROVED' | 'ALREADY_EDITS' | 'ALREADY_ASKED' | 'TOO_SOON';

export interface MyTeamAdminRequest {
  canRequest: boolean;
  reason: TeamAdminRequestRefusal | null;
  /** Only with `TOO_SOON`. */
  nextRequestAt: string | null;
  /** `TEAM_LEADS` means the people of the team: its leads and its Team Admins. */
  reviewedBy: 'TEAM_LEADS' | 'DIRECTORY_ADMINS';
  /** Leads first. Empty when Directory Admins review: the team has no lead and no Team Admin. A backend that sends no
      `role` has only leads here. */
  reviewers: { uid: string; name: string | null; role?: 'lead' | 'admin' }[];
}

export interface TeamAdminRequest {
  uid: string;
  status: TeamAdminRequestStatus;
  decidedBy: { uid: string; name: string | null } | null;
  member: {
    uid: string;
    name: string | null;
    imageUrl: string | null;
    role: string | null;
    /** Null for everyone who was on a team before the backend kept it. */
    joinedAt: string | null;
  };
}

export type TeamAdminRequestDecision = 'approve' | 'decline';

export class TeamAdminRequestError extends Error {
  constructor(
    readonly status: number | undefined,
    readonly reason?: string,
    message?: string,
  ) {
    super(message ?? 'The request failed');
    this.name = 'TeamAdminRequestError';
  }
}

async function call<T>(teamUid: string, path = '', body?: object): Promise<T> {
  const response: Response | undefined = await customFetch(
    `${process.env.DIRECTORY_API_URL}/v1/teams/${encodeURIComponent(teamUid)}/admin-requests${path}`,
    {
      method: body ? 'POST' : 'GET',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      ...(body && { body: JSON.stringify(body) }),
    },
    true,
  );
  if (!response?.ok) {
    const error = await response?.json().catch(() => null);
    throw new TeamAdminRequestError(response?.status, error?.reason, error?.message);
  }
  return response.json();
}

/** A person who may not read it, and a backend without the endpoint, both mean "nothing here", not a failure. */
const orNull = (error: unknown) => {
  if (error instanceof TeamAdminRequestError && (error.status === 403 || error.status === 404)) return null;
  throw error;
};

export const getMyTeamAdminRequest = (teamUid: string): Promise<MyTeamAdminRequest | null> =>
  call<MyTeamAdminRequest>(teamUid, '/mine').catch(orNull);

export const sendTeamAdminRequest = (teamUid: string) => call<MyTeamAdminRequest>(teamUid, '', {});

export const getOpenTeamAdminRequests = (teamUid: string): Promise<TeamAdminRequest[] | null> =>
  call<{ items: TeamAdminRequest[] }>(teamUid)
    .then(({ items }) => items)
    .catch(orNull);

export type TeamAdminRequestLookup =
  | { kind: 'found'; request: TeamAdminRequest }
  | { kind: 'forbidden' }
  | { kind: 'not-found' };

/** The uid comes from the address, so it can be anything: `mine` and `.` would ask another endpoint. */
const isRequestUid = (value: string) => /^[\w-]+$/.test(value) && value !== 'mine';

export const getTeamAdminRequest = async (teamUid: string, requestUid: string): Promise<TeamAdminRequestLookup> => {
  if (!isRequestUid(requestUid)) return { kind: 'not-found' };
  return call<TeamAdminRequest>(teamUid, `/${requestUid}`).then(
    (request) => (request?.uid && request.member ? { kind: 'found', request } : { kind: 'not-found' }),
    (error) => {
      if (error?.status === 403) return { kind: 'forbidden' };
      if (error?.status === 404) return { kind: 'not-found' };
      throw error;
    },
  );
};

export const decideTeamAdminRequest = (teamUid: string, requestUid: string, decision: TeamAdminRequestDecision) =>
  call<TeamAdminRequest>(teamUid, `/${encodeURIComponent(requestUid)}/decision`, { decision });
