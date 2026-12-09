import { MEMBERS_NON_FILTER_PARAMS, MEMBERS_TRACKED_PARAMS } from '../constants';

/** Filters applied to the members list; a toggle written as 'false' is off. Other URL params (utm_*, dialog) don't count. */
export function countMembersFilters(params: URLSearchParams): number {
  return MEMBERS_TRACKED_PARAMS.filter((key) => {
    const value = params.get(key)?.trim();
    return !MEMBERS_NON_FILTER_PARAMS.includes(key) && !!value && value !== 'false';
  }).length;
}
