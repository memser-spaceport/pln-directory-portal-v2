import { OFFICE_HOURS_FILTER_PARAM_KEY, TOPICS_FILTER_PARAM_KEY } from '@/app/constants/filters';
import { TEAM_COLLECTION_LABELS } from '@/components/page/teams/TeamsQuickFilters/constants';
import {
  type ActiveFilter,
  checkSizeFilter,
  collectionFilter,
  isFilterSet,
  listFilters,
  paramFilter,
  searchFilter,
} from '@/services/filters/activeFilters';

import { COLLECTION_FILTER_LABELS, PILL_LABELS } from '../MembersQuickFilters/constants';
import { RESEARCH_FOCUS_AREAS_PARAM } from '../constants';

interface Options {
  /** Investor type names by value, as the API sends them. Until they load, the value shows. */
  investorTypeLabels?: Record<string, string>;
}

/**
 * The filters that narrow the members list, in the order the page shows them: collection, search, then the rail.
 * Left out: sort, and the tracked params `/v1/members-search` ignores (`stage`, `industry`, `activity`, `program`).
 *
 * Pass the filter store's params or the URL's. The server page adds `hasOfficeHours` to its own copy when topics are
 * set, and that would show an "Office hours" filter nobody chose.
 */
export function getActiveMemberFilters(params: URLSearchParams, options: Options = {}): ActiveFilter[] {
  const { investorTypeLabels = {} } = options;

  return [
    ...collectionFilter({ params, param: 'collection', labels: COLLECTION_FILTER_LABELS }),
    ...(isFilterSet(params, 'isRecent') ? [paramFilter('isRecent', PILL_LABELS.recent)] : []),
    // Set by a link from a Teams collection; nothing on the page shows it.
    ...collectionFilter({ params, param: 'teamCollection', labels: TEAM_COLLECTION_LABELS, prefix: 'Teams' }),
    ...searchFilter(params, 'search'),
    ...(isFilterSet(params, OFFICE_HOURS_FILTER_PARAM_KEY)
      ? [paramFilter(OFFICE_HOURS_FILTER_PARAM_KEY, 'Office hours')]
      : []),
    ...listFilters({ params, param: TOPICS_FILTER_PARAM_KEY }),
    ...listFilters({ params, param: 'roles' }),
    ...(isFilterSet(params, 'isPortCoFounder') ? [paramFilter('isPortCoFounder', 'PortCo founders')] : []),
    ...(isFilterSet(params, 'isInvestor') ? [paramFilter('isInvestor', 'All investors')] : []),
    ...listFilters({ params, param: 'investorType', getLabel: (value) => investorTypeLabels[value] ?? value }),
    ...checkSizeFilter(params),
    ...listFilters({ params, param: 'investmentFocus', format: 'raw' }),
    ...listFilters({ params, param: RESEARCH_FOCUS_AREAS_PARAM }),
  ];
}
