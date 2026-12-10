import { MEMBERS_IMPACT_SORT } from '../constants';

/** The page URL's `Field,dir` sort as `/v1/members-search` takes it (`field:dir`); none means Impact. */
export function toMembersApiSort(urlSort?: string | null): string {
  return (urlSort || MEMBERS_IMPACT_SORT)
    .split(',')
    .map((part) => part.toLowerCase())
    .join(':');
}
