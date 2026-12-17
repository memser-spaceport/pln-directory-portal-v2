import type { CandidatePoolItem } from '@/schema/candidate-pool';
import { decodeFilterValues } from '@/services/filters/decodeFilterValues';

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

export const POOL_FILTER_PARAMS = ['q', 'role', 'skill', 'status', 'country'] as const;

export const POOL_SORT_OPTIONS = [
  { value: 'complete', label: 'Most complete profile' },
  { value: 'newest', label: 'Newest' },
] as const;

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
    countries: decode(params, 'country'),
    sort: params.get('sort') === 'newest' ? 'newest' : 'complete',
  };
}

export function poolFilterCount(params: URLSearchParams): number {
  return POOL_FILTER_PARAMS.filter((key) => params.get(key)).length;
}

function byComplete(a: CandidatePoolItem, b: CandidatePoolItem): number {
  return b.completenessScore - a.completenessScore || b.joinedAt.localeCompare(a.joinedAt) || b.uid.localeCompare(a.uid);
}

function byNewest(a: CandidatePoolItem, b: CandidatePoolItem): number {
  return b.joinedAt.localeCompare(a.joinedAt) || b.uid.localeCompare(a.uid);
}

export function filterPool(candidates: CandidatePoolItem[], query: PoolQuery): CandidatePoolItem[] {
  const term = query.q.toLowerCase();
  const matched = candidates.filter((item) => {
    const haystack = candidateHaystack(item);
    if (term && !haystack.includes(term)) return false;
    if (query.statuses.length && (!item.jobSearchStatus || !query.statuses.includes(item.jobSearchStatus))) return false;
    if (query.countries.length && (!item.country || !query.countries.includes(item.country))) return false;
    if (query.skills.length && !query.skills.some((skill) => item.skills.includes(skill))) return false;
    if (query.roles.length && !query.roles.some((role) => matchesRoleKeywords(haystack, roleKeywords(role)))) return false;
    return true;
  });
  return [...matched].sort(query.sort === 'newest' ? byNewest : byComplete);
}
