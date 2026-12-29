import type { CandidatePoolItem } from '@/schema/candidate-pool';
import { decodeFilterValues } from '@/services/filters/decodeFilterValues';
import { PAGE_ROUTES } from '@/utils/constants';

const GENERIC_ROLE_WORDS = new Set([
  'senior',
  'lead',
  'head',
  'manager',
  'engineer',
  'of',
  'and',
  'the',
  'for',
  'staff',
  'principal',
]);

export type CandidatePoolSort = 'complete' | 'newest';

export const POOL_FILTER_PARAMS = ['q', 'role', 'skill', 'status', 'cv', 'country'] as const;

export const POOL_CV_OPTIONS = [
  { value: 'yes', label: 'With CV' },
  { value: 'no', label: 'No CV' },
] as const;

export function cvFilterLabel(value: string): string {
  return POOL_CV_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

/** The CV option a person falls under. */
export function candidateCvValue(item: CandidatePoolItem): (typeof POOL_CV_OPTIONS)[number]['value'] {
  return item.hasCv ? 'yes' : 'no';
}

export type CvFilterState = 'yes' | 'no' | 'both' | 'none';

/** The CV options set in `cv`, as one value for analytics (LAB-3798). Unknown values in the address do not count. */
export function cvFilterState(values: string[]): CvFilterState {
  const yes = values.includes('yes');
  const no = values.includes('no');
  if (yes && no) return 'both';
  if (yes) return 'yes';
  if (no) return 'no';
  return 'none';
}

/**
 * What one press in the CV list did: the option it set or took off. `null` when the press did not change a known CV
 * option. The list sets or clears one option for each press.
 */
export function cvOptionChange(
  before: string[],
  after: string[],
): { action: 'applied' | 'cleared'; cv_option: 'yes' | 'no' } | null {
  for (const option of POOL_CV_OPTIONS) {
    const was = before.includes(option.value);
    const is = after.includes(option.value);
    if (!was && is) return { action: 'applied', cv_option: option.value };
    if (was && !is) return { action: 'cleared', cv_option: option.value };
  }
  return null;
}

export const POOL_SORT_OPTIONS = [
  { value: 'complete', label: 'Most complete profile' },
  { value: 'newest', label: 'Newest' },
] as const;

export const CANDIDATE_POOL_EMAIL_UTM_SOURCE = 'job_candidates_announcement_email';
export const CANDIDATE_POOL_EMAIL_UTM_MEDIUM = 'email';
export const CANDIDATE_POOL_MODAL_UTM_SOURCE = 'job_candidates_announcement_modal';
export const CANDIDATE_POOL_MODAL_UTM_MEDIUM = 'modal';
export const CANDIDATES_ANNOUNCEMENT_LINK = `${PAGE_ROUTES.JOB_CANDIDATES}?utm_source=${CANDIDATE_POOL_MODAL_UTM_SOURCE}&utm_medium=${CANDIDATE_POOL_MODAL_UTM_MEDIUM}`;
export const CANDIDATE_POOL_UTM_PARAMS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
] as const;

export type CandidatePoolArrivalSource = 'email' | 'modal' | 'organic';
export type CandidatePoolLandingOutcome = 'allowed' | 'sign_in_required' | 'access_denied';

export type CandidatePoolArrival = {
  source: CandidatePoolArrivalSource;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_term: string | null;
  utm_content: string | null;
};

type SearchParamsLike = { get(name: string): string | null };

function readUtmValue(params: SearchParamsLike, key: (typeof CANDIDATE_POOL_UTM_PARAMS)[number]): string | null {
  const value = params.get(key)?.trim();
  return value ? value : null;
}

export function readCandidatePoolArrival(params: SearchParamsLike): CandidatePoolArrival {
  const utm_source = readUtmValue(params, 'utm_source');
  const utm_medium = readUtmValue(params, 'utm_medium');
  const source: CandidatePoolArrivalSource =
    utm_source === CANDIDATE_POOL_EMAIL_UTM_SOURCE || utm_medium === CANDIDATE_POOL_EMAIL_UTM_MEDIUM
      ? 'email'
      : utm_source === CANDIDATE_POOL_MODAL_UTM_SOURCE || utm_medium === CANDIDATE_POOL_MODAL_UTM_MEDIUM
        ? 'modal'
        : 'organic';

  return {
    source,
    utm_source,
    utm_medium,
    utm_campaign: readUtmValue(params, 'utm_campaign'),
    utm_term: readUtmValue(params, 'utm_term'),
    utm_content: readUtmValue(params, 'utm_content'),
  };
}

export function stripCandidatePoolUtmParams() {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    let changed = false;
    for (const key of CANDIDATE_POOL_UTM_PARAMS) {
      if (!url.searchParams.has(key)) continue;
      url.searchParams.delete(key);
      changed = true;
    }
    if (!changed) return;
    const search = url.searchParams.toString();
    window.history.replaceState(null, '', `${url.pathname}${search ? `?${search}` : ''}${url.hash}`);
  } catch {
    // A URL we cannot rewrite is not worth failing the page over.
  }
}

/** True when the visitor came on a tagged link (the announcement email, the launch modal). */
export function hasUtmValues(arrival: CandidatePoolArrival): boolean {
  return CANDIDATE_POOL_UTM_PARAMS.some((key) => arrival[key] !== null);
}

/**
 * The address of one person's profile, over the same filters, search and sort, so that previous and next walk the same
 * list. Only the pool's own params are copied: the filter store also holds the UTM params of the landing URL, and
 * those would make the profile tab a second arrival from the email.
 */
export function candidateProfileHref(params: URLSearchParams, uid: string): string {
  const next = new URLSearchParams();
  for (const key of [...POOL_FILTER_PARAMS, 'sort']) {
    const value = params.get(key);
    if (value) next.set(key, value);
  }
  next.set('open', uid);
  return `${PAGE_ROUTES.JOB_CANDIDATES}?${next.toString()}`;
}

/** Words a role title is about. A filter, not a score. */
export function roleKeywords(title: string): string[] {
  return title
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 2 && !GENERIC_ROLE_WORDS.has(word));
}

export function matchesRoleKeywords(haystack: string, keywords: string[]): boolean {
  if (!keywords.length) return false;
  const text = haystack.toLowerCase();
  return keywords.some((keyword) => text.includes(keyword));
}

export function candidateHaystack(item: CandidatePoolItem): string {
  return [item.name, item.title, item.company, item.location, item.country, item.skills.join(' '), item.searchText]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

export interface PoolQuery {
  q: string;
  roles: string[];
  skills: string[];
  statuses: string[];
  cv: string[];
  countries: string[];
  sort: CandidatePoolSort;
}

function decode(params: URLSearchParams, key: string): string[] {
  return decodeFilterValues(params.get(key));
}

export function readPoolQuery(params: URLSearchParams): PoolQuery {
  return {
    q: (params.get('q') ?? '').trim(),
    roles: decode(params, 'role'),
    skills: decode(params, 'skill'),
    statuses: decode(params, 'status'),
    cv: decode(params, 'cv'),
    countries: decode(params, 'country'),
    sort: params.get('sort') === 'newest' ? 'newest' : 'complete',
  };
}

/** Each picked value counts, and the search text as one: as many as there are chips. */
export function poolFilterCount(params: URLSearchParams): number {
  const { q, roles, skills, statuses, cv, countries } = readPoolQuery(params);

  return (q ? 1 : 0) + [roles, skills, statuses, cv, countries].flat().length;
}

function byComplete(a: CandidatePoolItem, b: CandidatePoolItem): number {
  return (
    b.completenessScore - a.completenessScore || b.joinedAt.localeCompare(a.joinedAt) || b.uid.localeCompare(a.uid)
  );
}

function byNewest(a: CandidatePoolItem, b: CandidatePoolItem): number {
  return b.joinedAt.localeCompare(a.joinedAt) || b.uid.localeCompare(a.uid);
}

export function filterPool(candidates: CandidatePoolItem[], query: PoolQuery): CandidatePoolItem[] {
  const term = query.q.toLowerCase();
  const matched = candidates.filter((item) => {
    const haystack = candidateHaystack(item);
    if (term && !haystack.includes(term)) return false;
    if (query.statuses.length && (!item.jobSearchStatus || !query.statuses.includes(item.jobSearchStatus)))
      return false;
    if (query.cv.length && !query.cv.includes(candidateCvValue(item))) return false;
    if (query.countries.length && (!item.country || !query.countries.includes(item.country))) return false;
    if (query.skills.length && !query.skills.some((skill) => item.skills.includes(skill))) return false;
    if (query.roles.length && !query.roles.some((role) => matchesRoleKeywords(haystack, roleKeywords(role))))
      return false;
    return true;
  });
  return [...matched].sort(query.sort === 'newest' ? byNewest : byComplete);
}
