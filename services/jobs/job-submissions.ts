import type { IJobRole, IJobTeamGroup, JobSubmissionViewStatus, RoleListing } from '@/types/jobs.types';
import type { IUserInfo } from '@/types/shared.types';
import { customFetch } from '@/utils/fetch-wrapper';
import { isJobAspirantMember } from '@/components/page/member-details/job-aspirant-profile';
import { isAdminUser } from '@/utils/user/isAdminUser';
import { workplaceTypesToWorkModes } from '@/utils/jobs-api-query';

import { pickJobsParams } from './jobsParams';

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
  /** `false` when the read stopped at its page cap and the API still had rows. Counts are then a floor. */
  complete: boolean;
  /**
   * The API `total`, only when it is reliable: the API sent a number, and every row on every page matched the
   * filter. The lab-2427 API strips `status` and `teamUid`, so its total counts every row; that gives `null`.
   */
  total: number | null;
}

/**
 * The private list (LAB-3603). `status` and `teamUid` go to the API, which filters before the page and the
 * total (#3913). The same filter applies again here, for an API that strips them. A row that shows up on two
 * pages, after a write moved it, counts once. `maxPages: 1` is the lab-2427 read of the first 100 rows.
 */
export const fetchSubmissionList = async (
  filter: JobSubmissionListFilter = {},
  { maxPages = MAX_PAGES }: { maxPages?: number } = {},
): Promise<JobSubmissionList> => {
  const seen = new Map<string, JobSubmissionItem>();
  let filterApplied = true;
  let reported: number | null = null;
  for (let page = 1; page <= maxPages; page += 1) {
    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_LIMIT) });
    if (filter.status) params.set('status', filter.status);
    if (filter.teamUid) params.set('teamUid', filter.teamUid);
    const body = await send<{ items?: JobSubmissionItem[]; total?: number }>(`/submissions?${params}`, {
      method: 'GET',
      cache: 'no-store',
    });
    const items = Array.isArray(body?.items) ? body.items : [];
    for (const item of items) {
      if (!item?.uid) continue;
      if (!matchesSubmissionFilter(item, filter)) {
        filterApplied = false;
        continue;
      }
      if (!seen.has(item.uid)) seen.set(item.uid, item);
    }
    reported = typeof body?.total === 'number' ? body.total : null;
    const total = reported ?? 0;
    if (items.length < PAGE_LIMIT || page * PAGE_LIMIT >= total) {
      return { items: [...seen.values()], complete: true, total: filterApplied ? reported : null };
    }
  }
  return { items: [...seen.values()], complete: false, total: filterApplied ? reported : null };
};

export const fetchSubmissions = async (filter: JobSubmissionListFilter = {}): Promise<JobSubmissionItem[]> =>
  (await fetchSubmissionList(filter)).items;

/** The count to show for a filtered list: the reliable API total, else the rows read. */
export const submissionListCount = (list: JobSubmissionList | undefined): number | undefined => {
  if (!list || !Array.isArray(list.items)) return undefined;
  return typeof list.total === 'number' ? list.total : list.items.length;
};

/**
 * LAB-3603 QA follow-up: the board's search and filters, applied to the Directory Admin In review rows.
 *
 * The submissions API filters only by `status` and `teamUid`, so the board applies the rest here. Each rule
 * copies the public list (`buildWhere` in the API's `job-openings-query.service.ts`): `q` matches the role title
 * or the team name with no case; Role Category, seniority and location keep a row with one of the selected
 * values; workplace type maps to work modes as the public request does. A row with no value for an active
 * filter does not match. Team focus, team type, posted date and pay are not on a submission row, so they do not
 * apply here.
 */
export const filterReviewQueue = (items: JobSubmissionItem[], searchParams: URLSearchParams): JobSubmissionItem[] => {
  if (!Array.isArray(items)) return [];
  const picked = pickJobsParams(searchParams);
  const q = picked.get('q')?.toLowerCase() ?? '';
  const roleCategories = new Set(picked.getAll('roleCategory'));
  const seniorities = new Set(picked.getAll('seniority'));
  const locations = new Set(picked.getAll('location'));
  const workModes = new Set(workplaceTypesToWorkModes(picked.getAll('workplaceType')));
  const has = (selected: Set<string>, value: string | null | undefined) =>
    selected.size === 0 || (Boolean(value) && selected.has(value as string));
  return items.filter(
    (item) =>
      (!q || (item.title ?? '').toLowerCase().includes(q) || (item.teamName ?? '').toLowerCase().includes(q)) &&
      has(roleCategories, item.roleCategory) &&
      has(seniorities, item.seniority) &&
      has(workModes, item.workMode) &&
      (locations.size === 0 || (item.location ?? []).some((value) => locations.has(value))),
  );
};

/**
 * LAB-3603 QA follow-up: the Role Category options for the Directory Admin In review queue, counted from its rows.
 *
 * The public facets list only categories that live roles have, so a category with only pending rows had no
 * option. Like a public facet, the count applies every other filter but not Role Category itself. A selected
 * category with no rows stays in the list with 0, so the admin can clear it.
 */
export const reviewQueueRoleCategoryFacet = (
  items: JobSubmissionItem[],
  searchParams: URLSearchParams,
): { value: string; count: number }[] => {
  const others = new URLSearchParams(searchParams);
  others.delete('roleCategory');
  const counts = new Map<string, number>();
  for (const item of filterReviewQueue(items, others)) {
    if (item.roleCategory) counts.set(item.roleCategory, (counts.get(item.roleCategory) ?? 0) + 1);
  }
  for (const value of pickJobsParams(searchParams).getAll('roleCategory')) {
    if (!counts.has(value)) counts.set(value, 0);
  }
  return [...counts].map(([value, count]) => ({ value, count }));
};

/** Two private lists as one, each row once by `uid`. The first list wins. */
export const unionSubmissions = (...lists: JobSubmissionItem[][]): JobSubmissionItem[] => {
  const seen = new Map<string, JobSubmissionItem>();
  for (const list of lists) for (const item of list) if (item?.uid && !seen.has(item.uid)) seen.set(item.uid, item);
  return [...seen.values()];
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

/** Ties a row of the public list to its submission, with the description: that list has none, and Edit starts from it. */
const attachSubmission = (role: IJobRole, item: JobSubmissionItem) => {
  role.listing = listingOf(item);
  role.descriptionHtml = item.descriptionHtml;
  delete role.descriptionOmitted;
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
    if (item.status === 'LIVE' && item.jobOpeningUid) {
      const group = byTeam.get(item.teamUid);
      const role = group?.roles.find((row) => row.uid === item.jobOpeningUid);
      if (role) attachSubmission(role, item);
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
      attachSubmission(existing, item);
      continue;
    }
    group.roles.push(roleFromSubmission(item));
  }
  return next;
};
