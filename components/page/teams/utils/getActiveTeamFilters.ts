import { MEMBER_COLLECTION_LABELS } from '@/components/page/members/MembersQuickFilters/constants';
import {
  type ActiveFilter,
  checkSizeFilter,
  collectionFilter,
  isFilterSet,
  listFilters,
  paramFilter,
  searchFilter,
} from '@/services/filters/activeFilters';
import { getPriorityLabel } from '@/utils/getPriorityLabel';

import { PILL_FILTER_IDS, PILL_LABELS } from '../TeamsQuickFilters/constants';
import { getPressedTeamPill } from './getPressedTeamPill';

const STATUS_LABELS: Record<string, string> = { INACTIVE: 'Inactive teams', ALL: 'Active and inactive teams' };

/** The rail writes 99 for "not assigned"; the list asks the API for it as NA, which a link can also hold. */
const UNASSIGNED_PRIORITIES = ['99', '-1', 'NA'];

/** The priorities the API filters by. It ignores any other. */
const APPLIED_PRIORITIES = ['1', '2', '3', '4', '5', ...UNASSIGNED_PRIORITIES];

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
  const isResearch = getPressedTeamPill(params) === 'research';
  // Set by a link from a Members collection; nothing on the page shows it.
  const memberCollection = collectionFilter({
    params,
    param: 'memberCollection',
    labels: MEMBER_COLLECTION_LABELS,
    prefix: 'Members',
  });
  // The API lists a member collection's teams in every status, and ignores the param then.
  const status = memberCollection.length ? '' : (params.get('status')?.toUpperCase() ?? '');

  return [
    ...(isFilterSet(params, 'startups') ? [paramFilter('startups', PILL_LABELS.startups)] : []),
    ...(isFilterSet(params, 'isFund') ? [paramFilter('isFund', PILL_LABELS.funds, FUND_PARAMS)] : []),
    // The pill is two tags; as a chip it is one filter with the pill's name.
    ...(isResearch ? [{ ...paramFilter('tags', PILL_LABELS.research), id: PILL_FILTER_IDS.research }] : []),
    ...(isFilterSet(params, 'isRecent') ? [paramFilter('isRecent', PILL_LABELS.recent)] : []),
    ...memberCollection,
    ...searchFilter(params, 'searchBy'),
    ...(options.isDirectoryAdmin && Object.keys(STATUS_LABELS).includes(status)
      ? [paramFilter('status', STATUS_LABELS[status])]
      : []),
    ...listFilters({ params, param: 'membershipSources' }),
    ...listFilters({ params, param: 'communityAffiliations' }),
    ...listFilters({ params, param: 'priorities', known: APPLIED_PRIORITIES, getLabel: toPriorityLabel }),
    ...listFilters({ params, param: 'focusAreas', format: 'raw' }),
    ...(isResearch ? [] : listFilters({ params, param: 'tags' })),
    ...listFilters({ params, param: 'fundingStage' }),
    ...checkSizeFilter(params),
    // Named apart from the tags: a team can be tagged "AI" and invest in it.
    ...listFilters({ params, param: 'investmentFocus', format: 'raw', getLabel: (value) => `Invests in ${value}` }),
  ];
}

function toPriorityLabel(value: string): string {
  return getPriorityLabel(UNASSIGNED_PRIORITIES.includes(value) ? '99' : value);
}
