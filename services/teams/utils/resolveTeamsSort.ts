import { SORT_OPTIONS } from '@/utils/constants';

import { TEAMS_IMPACT_SORT } from '../constants';

/**
 * The teams list's sort for a page URL's `sort` param. None means Impact, and so does the old Default
 * (`Name,default`), so old links never reach the priority order, which only admins may see.
 */
export function resolveTeamsSort(urlSort?: string | null): string {
  if (!urlSort || urlSort === SORT_OPTIONS.DEFAULT) {
    return TEAMS_IMPACT_SORT;
  }
  return urlSort;
}
