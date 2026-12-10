import type { IJobRole, IJobTeamGroup, JobSubmissionViewStatus, RoleListing } from '@/types/jobs.types';
import type { IUserInfo } from '@/types/shared.types';
import { customFetch } from '@/utils/fetch-wrapper';
import { isJobAspirantMember } from '@/components/page/member-details/job-aspirant-profile';
import { isAdminUser } from '@/utils/user/isAdminUser';

const API = `${process.env.DIRECTORY_API_URL}/v1/job-openings`;

export const ROLE_SENIORITY_VALUES = [
  'Junior (L1-L2)',
  'Mid (L3)',
  'Senior (L4)',
  'Lead (L5)',
  'Principal+ (L6-L7)',
] as const;

export const ROLE_WORK_MODES = [
  { value: 'remote', label: 'Remote' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'in-office', label: 'In office' },
] as const;

export const LISTING_STATUS_LABEL: Record<JobSubmissionViewStatus, string> = {
  IN_REVIEW: 'In review',
  LIVE: 'Live',
  REJECTED: 'Rejected',
  INACTIVE: 'Inactive',
  CLOSED: 'Closed',
};

export interface JobSubmissionTeam {
  uid: string;
  name: string;
}

export interface JobSubmissionItem {
  uid: string;
  submissionUid: string | null;
  jobOpeningUid: string | null;
  teamUid: string;
  teamName: string;
  title: string;
  status: JobSubmissionViewStatus;
  roleCategory: string | null;
  seniority: string | null;
  workMode: string | null;
  location: string[];
  descriptionHtml: string | null;
  applyUrl?: string | null;
  /** Optional: the API sends no dates today (LAB-3593). A row shows no age without them. */
  postedDate?: string | null;
  detectionDate?: string | null;
  updatedAt?: string | null;
  isManual: boolean;
  canEdit: boolean;
  canDecide: boolean;
  canApprove: boolean;
  canResubmit: boolean;
  canSetInactive: boolean;
}

/** LAB-3603 R3–R4: only team, title, category and description are required. */
export interface JobSubmissionFields {
  roleTitle: string;
  roleCategory: string;
  seniority: (typeof ROLE_SENIORITY_VALUES)[number] | null;
  workMode: (typeof ROLE_WORK_MODES)[number]['value'] | null;
  location: string[];
  descriptionHtml: string;
  applyUrl?: string | null;
}

export interface JobSubmissionTeamsResponse {
  teams: JobSubmissionTeam[];
  /** LAB-3603 R2: the caller's primary team when the caller can submit for it. An older API sends nothing. */
  primaryTeamUid: string | null;
}

/** LAB-3603 R2: the primary team, only when it is one of the teams the picker lists. */
export const defaultSubmissionTeamUid = (
  teams: JobSubmissionTeam[],
  primaryTeamUid: string | null | undefined,
): string | null => (primaryTeamUid && teams.some((team) => team.uid === primaryTeamUid) ? primaryTeamUid : null);

export const isDirectoryAdmin = (user?: IUserInfo | null): boolean =>
  Boolean(user?.roles?.includes('DIRECTORYADMIN')) || isAdminUser(user);

export const canSubmitRole = (
  user: IUserInfo | null | undefined,
  teams: JobSubmissionTeam[],
  teamUid?: string,
): boolean => {
  if (!user) return false;
  if (isDirectoryAdmin(user)) return true;
  if (user.rbac?.status !== 'APPROVED') return false;
  if (isJobAspirantMember(user)) return false;
  if (teamUid) return teams.some((team) => team.uid === teamUid);
  return teams.length > 0;
};

/**
 * LAB-3603 R8, R12: who gets the In review controls for a team.
 *
 * Membership comes from the viewer's member profile, not from `submission-teams`, so the control does not
 * depend on the submit check. An approved Job Aspirant on the team reads the rows but cannot submit. This is
 * an affordance only: the private list API decides which rows the viewer gets.
 */
export const canSeeTeamReview = (
  user: IUserInfo | null | undefined,
  memberTeamUids: ReadonlySet<string>,
  teamUid: string,
): boolean => {
  if (!user || !teamUid) return false;
  if (isDirectoryAdmin(user)) return true;
  return user.rbac?.status === 'APPROVED' && memberTeamUids.has(teamUid);
};

/** Approved members and Directory Admins see the empty sentence. A Job Aspirant who is approved does too. */
export const canSeeTeamSubmissions = (
  user: IUserInfo | null | undefined,
  teams: JobSubmissionTeam[],
  teamUid: string,
): boolean => {
  if (!user || !teamUid) return false;
  if (isDirectoryAdmin(user)) return true;
  return user.rbac?.status === 'APPROVED' && teams.some((team) => team.uid === teamUid);
};

const readError = async (response: Response): Promise<string> => {
  try {
    const body = await response.json();
    if (typeof body?.message === 'string') return body.message;
    if (Array.isArray(body?.message)) return body.message.join(' ');
  } catch {
    /* The body was not JSON. */
  }
  return 'The request failed.';
};

const send = async <T>(path: string, init: RequestInit): Promise<T> => {
  const response = await customFetch(
    `${API}${path}`,
    { ...init, headers: { 'Content-Type': 'application/json', ...(init.headers ?? {}) } },
    true,
  );
  if (!response) throw new Error('The request failed.');
  if (!response.ok) throw new Error(await readError(response));
  return response.json() as Promise<T>;
};

/* `no-store`: a list read after a status change must never come from the HTTP cache (LAB-3593). */
export const fetchSubmissionTeams = async (): Promise<JobSubmissionTeamsResponse> => {
  const body = await send<Partial<JobSubmissionTeamsResponse>>('/submission-teams', {
    method: 'GET',
    cache: 'no-store',
  });
  return {
    teams: Array.isArray(body?.teams) ? body.teams : [],
    primaryTeamUid: typeof body?.primaryTeamUid === 'string' ? body.primaryTeamUid : null,
  };
};

export interface JobSubmissionListFilter {
  status?: 'IN_REVIEW';
  teamUid?: string;
}

const PAGE_LIMIT = 100;
/** A stop for a list that never ends. 50 pages of 100 rows is far above any team's or the board's queue. */
const MAX_PAGES = 50;

/** Same filter as the API, applied again here: an API without LAB-3603 drops unknown params and sends every row. */
export const matchesSubmissionFilter = (item: JobSubmissionItem, filter: JobSubmissionListFilter = {}): boolean =>
  (!filter.status || item.status === filter.status) && (!filter.teamUid || item.teamUid === filter.teamUid);

export interface JobSubmissionList {
  items: JobSubmissionItem[];
  /** `false` when the read stopped at `MAX_PAGES` and the API still had rows. Counts are then a floor. */
  complete: boolean;
}

/**
 * Every page of the private list, up to `MAX_PAGES` (LAB-3603). One page held at most 100 rows, so counts and
 * the In review views lost rows past it. A row that shows up on two pages, after a write moved it, counts once.
 */
export const fetchSubmissionList = async (filter: JobSubmissionListFilter = {}): Promise<JobSubmissionList> => {
  const seen = new Map<string, JobSubmissionItem>();
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_LIMIT) });
    if (filter.status) params.set('status', filter.status);
    if (filter.teamUid) params.set('teamUid', filter.teamUid);
    const body = await send<{ items?: JobSubmissionItem[]; total?: number }>(`/submissions?${params}`, {
      method: 'GET',
      cache: 'no-store',
    });
    const items = Array.isArray(body?.items) ? body.items : [];
    for (const item of items) {
      if (item?.uid && matchesSubmissionFilter(item, filter) && !seen.has(item.uid)) seen.set(item.uid, item);
    }
    const total = typeof body?.total === 'number' ? body.total : 0;
    if (items.length < PAGE_LIMIT || page * PAGE_LIMIT >= total) return { items: [...seen.values()], complete: true };
  }
  return { items: [...seen.values()], complete: false };
};

export const fetchSubmissions = async (filter: JobSubmissionListFilter = {}): Promise<JobSubmissionItem[]> =>
  (await fetchSubmissionList(filter)).items;

/**
 * LAB-3603 R7: the API total of the review queue, from one page. `null` when the API did not apply the filter.
 * The lab-2427 API strips unknown query keys (`status`, `teamUid`), so a page with any other status means the
 * total counts every row and is not a review count.
 */
export const fetchSubmissionReviewTotal = async (): Promise<number | null> => {
  const params = new URLSearchParams({ page: '1', limit: String(PAGE_LIMIT), status: 'IN_REVIEW' });
  const body = await send<{ items?: JobSubmissionItem[]; total?: number }>(`/submissions?${params}`, {
    method: 'GET',
    cache: 'no-store',
  });
  const items = Array.isArray(body?.items) ? body.items : [];
  if (typeof body?.total !== 'number' || items.some((item) => item?.status !== 'IN_REVIEW')) return null;
  return body.total;
};

/**
 * Puts the item a write returned into the cached private list (LAB-3593).
 *
 * The write answers with the status the API now holds, so the row can show it
 * before the list read returns. Same `jobOpeningUid` or `uid` replaces the old
 * item; a new item goes first, as the API sorts by the last change.
 */
export const upsertSubmission = (
  items: JobSubmissionItem[] | undefined,
  next: JobSubmissionItem,
): JobSubmissionItem[] => {
  const list = Array.isArray(items) ? items : [];
  const same = (item: JobSubmissionItem) =>
    item.uid === next.uid || Boolean(next.jobOpeningUid && item.jobOpeningUid === next.jobOpeningUid);
  if (!list.some(same)) return [next, ...list];
  return list.map((item) => (same(item) ? next : item));
};

export const createSubmission = (teamUid: string, fields: JobSubmissionFields) =>
  send<JobSubmissionItem>('/submissions', { method: 'POST', body: JSON.stringify({ teamUid, ...fields }) });

export const patchSubmission = (
  uid: string,
  body: JobSubmissionFields | { status: 'APPROVED' | 'REJECTED' | 'OPEN' },
) =>
  send<JobSubmissionItem>(`/submissions/${encodeURIComponent(uid)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });

export const setJobInactive = (uid: string, inactive: boolean) =>
  send<JobSubmissionItem>(`/${encodeURIComponent(uid)}/inactive`, {
    method: 'PATCH',
    body: JSON.stringify({ inactive }),
  });

const listingOf = (item: JobSubmissionItem): RoleListing => ({
  status: item.status,
  submissionUid: item.submissionUid,
  jobOpeningUid: item.jobOpeningUid,
  canEdit: item.canEdit,
  canDecide: item.canDecide,
  canApprove: item.canApprove,
  canResubmit: item.canResubmit,
  canSetInactive: item.canSetInactive,
});

export const roleFromSubmission = (item: JobSubmissionItem): IJobRole => ({
  uid: item.jobOpeningUid ?? item.uid,
  roleTitle: item.title,
  roleCategory: item.roleCategory,
  seniority: item.seniority,
  location: item.location,
  workMode: item.workMode,
  applyUrl: item.applyUrl ?? null,
  descriptionHtml: item.descriptionHtml,
  /* LAB-3593: real dates or none. A placeholder date printed "26y ago" on the row. */
  lastUpdated: item.updatedAt ?? '',
  postedDate: item.postedDate ?? null,
  detectionDate: item.detectionDate ?? null,
  isManual: item.isManual,
  managedBy: item.isManual ? 'MANUAL' : 'ENRICHMENT',
  listing: listingOf(item),
});

const emptyTeam = (item: JobSubmissionItem): IJobTeamGroup => ({
  team: {
    uid: item.teamUid,
    name: item.teamName,
    logoUrl: null,
    focusAreas: [],
    subFocusAreas: [],
    inAppApplyAvailable: true,
  },
  totalRoles: 0,
  roles: [],
});

/**
 * Adds the viewer's non-live rows to the location counts.
 * A live row is already in the public count.
 */
export const addPrivateLocationCounts = (
  facets: { value: string; count: number }[] | undefined,
  items: JobSubmissionItem[],
): { value: string; count: number }[] | undefined => {
  if (!facets || !Array.isArray(items) || items.length === 0) return facets;
  const extra = new Map<string, number>();
  for (const item of items) {
    if (item.status === 'LIVE') continue;
    const seen = new Set<string>();
    for (const loc of item.location ?? []) {
      const value = loc.trim();
      if (!value || seen.has(value)) continue;
      seen.add(value);
      extra.set(value, (extra.get(value) ?? 0) + 1);
    }
  }
  if (extra.size === 0) return facets;
  const counts = new Map(facets.map((facet) => [facet.value, facet.count]));
  for (const [value, count] of extra) counts.set(value, (counts.get(value) ?? 0) + count);
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
};

/** Adds private rows without changing a group's public `totalRoles`. */
export const mergePrivateRoles = (
  groups: IJobTeamGroup[],
  items: JobSubmissionItem[],
  locations: string[] = [],
): IJobTeamGroup[] => {
  if (!Array.isArray(items) || items.length === 0) return groups;
  const selected = new Set(locations.filter(Boolean));
  const visible =
    selected.size === 0
      ? items
      : items.filter((item) => item.status === 'LIVE' || item.location.some((value) => selected.has(value)));
  if (visible.length === 0) return groups;
  const next = groups.map((group) => ({ ...group, roles: group.roles.map((role) => ({ ...role })) }));
  const byTeam = new Map(next.map((group) => [group.team.uid, group]));

  for (const item of visible) {
    const listing = listingOf(item);
    if (item.status === 'LIVE' && item.jobOpeningUid) {
      const group = byTeam.get(item.teamUid);
      const role = group?.roles.find((row) => row.uid === item.jobOpeningUid);
      if (role) role.listing = listing;
      continue;
    }
    let group = byTeam.get(item.teamUid);
    if (!group) {
      group = emptyTeam(item);
      next.push(group);
      byTeam.set(item.teamUid, group);
    }
    const uid = item.jobOpeningUid ?? item.uid;
    const existing = group.roles.find((row) => row.uid === uid);
    if (existing) {
      existing.listing = listing;
      continue;
    }
    group.roles.push(roleFromSubmission(item));
  }
  return next;
};
