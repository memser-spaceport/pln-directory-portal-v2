import { MEMBER_COLLECTION_LABELS } from '@/components/page/members/MembersQuickFilters/constants';
import { getActivePill } from '@/components/page/DirectoryCollections/utils/getActivePill';
import {
  type ActiveFilter,
  checkSizeFilter,
  collectionFilter,
  isFilterSet,
  listFilters,
  paramFilter,
  searchFilter,
} from '@/services/filters/activeFilters';
import { getPriorityLabel } from '@/utils/team.utils';

import { PILL_LABELS, PILL_OWNED_PARAMS, PILL_PARAMS, SET_PILL_PARAMS } from '../TeamsQuickFilters/constants';

const STATUS_LABELS: Record<string, string> = { INACTIVE: 'Inactive teams', ALL: 'Active and inactive teams' };

/** The priorities the API filters by. It ignores 99 and -1, which the rail sends for "not assigned". */
const APPLIED_PRIORITIES = ['1', '2', '3', '4', '5'];

/** What the rail's "Show all funds" switch takes with it when it goes off. */
const FUND_PARAMS = ['isFund', 'minTypicalCheckSize', 'maxTypicalCheckSize', 'investmentFocus'];

interface Options {
  /** The API reads `status` for a Directory Admin only. */
  isDirectoryAdmin: boolean;
}

/**
 * The filters that narrow the teams list, in the order the page shows them: collection, search, then the rail.
 * Left out: sort, page, the Following tab, and the tracked params `/v1/teams-search` ignores (`includeFriends`,
 * `officeHoursOnly`, `isHost`, `isSponsor`, `technology`, `asks`).
 */
export function getActiveTeamFilters(params: URLSearchParams, options: Options): ActiveFilter[] {
  const isResearch =
    getActivePill({
      params,
      pillParamsByKey: PILL_PARAMS,
      ownedParams: PILL_OWNED_PARAMS,
      setParams: SET_PILL_PARAMS,
    }) === 'research';
  const status = params.get('status')?.toUpperCase() ?? '';

  return [
    ...(isFilterSet(params, 'startups') ? [paramFilter('startups', PILL_LABELS.startups)] : []),
    ...(isFilterSet(params, 'isFund') ? [paramFilter('isFund', PILL_LABELS.funds, FUND_PARAMS)] : []),
    // The pill is two tags; as a chip it is one filter with the pill's name.
    ...(isResearch ? [{ ...paramFilter('tags', PILL_LABELS.research), id: 'research' }] : []),
    ...(isFilterSet(params, 'isRecent') ? [paramFilter('isRecent', PILL_LABELS.recent)] : []),
    // Set by a link from a Members collection; nothing on the page shows it.
    ...collectionFilter({ params, param: 'memberCollection', labels: MEMBER_COLLECTION_LABELS, prefix: 'Members' }),
    ...searchFilter(params, 'searchBy'),
    ...(options.isDirectoryAdmin && Object.keys(STATUS_LABELS).includes(status)
      ? [paramFilter('status', STATUS_LABELS[status])]
      : []),
    ...listFilters({ params, param: 'membershipSources' }),
    ...listFilters({ params, param: 'communityAffiliations' }),
    ...listFilters({ params, param: 'priorities', known: APPLIED_PRIORITIES, getLabel: getPriorityLabel }),
    ...listFilters({ params, param: 'focusAreas', format: 'raw' }),
    ...(isResearch ? [] : listFilters({ params, param: 'tags' })),
    ...listFilters({ params, param: 'fundingStage' }),
    ...checkSizeFilter(params),
    ...listFilters({ params, param: 'investmentFocus', format: 'raw' }),
  ];
}
