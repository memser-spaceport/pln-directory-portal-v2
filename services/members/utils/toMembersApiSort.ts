import { SORT_OPTIONS } from '@/utils/constants';

import { MEMBERS_DEFAULT_API_SORT } from '../constants';

/** The page URL's `Field,dir` sort as `/v1/members-search` takes it (`field:dir`); none or Default: priority. */
export function toMembersApiSort(urlSort?: string | null): string {
  if (!urlSort || urlSort === SORT_OPTIONS.DEFAULT) {
    return MEMBERS_DEFAULT_API_SORT;
  }

  return urlSort
    .split(',')
    .map((part) => part.toLowerCase())
    .join(':');
}
