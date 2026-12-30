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
import { INVESTOR_TYPE_LABELS, RESEARCH_FOCUS_AREAS_PARAM } from '../constants';

/**
 * The filters that narrow the members list, in the order the page shows them: collection, search, then the rail.
 * Left out: sort, and the tracked params `/v1/members-search` ignores (`stage`, `industry`, `activity`, `program`).
 */
export function getActiveMemberFilters(params: URLSearchParams): ActiveFilter[] {
  // The list asks for office hours with any topic, and for investors with any investor type (`toMembersListQuery`).
  // Beside those, taking the switch out would change nothing, so it is no filter of its own.
  const isOfficeHoursOwn = !isFilterSet(params, TOPICS_FILTER_PARAM_KEY);
  const isInvestorOwn = !isFilterSet(params, 'investorType');

  return [
    ...collectionFilter({ params, param: 'collection', labels: COLLECTION_FILTER_LABELS }),
    ...(isFilterSet(params, 'isRecent') ? [paramFilter('isRecent', PILL_LABELS.recent)] : []),
    // Set by a link from a Teams collection; nothing on the page shows it.
    ...collectionFilter({ params, param: 'teamCollection', labels: TEAM_COLLECTION_LABELS, prefix: 'Teams' }),
    ...searchFilter(params, 'search'),
    ...(isOfficeHoursOwn && isFilterSet(params, OFFICE_HOURS_FILTER_PARAM_KEY)
      ? [paramFilter(OFFICE_HOURS_FILTER_PARAM_KEY, 'Office hours')]
      : []),
    ...listFilters({ params, param: TOPICS_FILTER_PARAM_KEY }),
    ...listFilters({ params, param: 'roles' }),
    ...(isFilterSet(params, 'isPortCoFounder') ? [paramFilter('isPortCoFounder', 'PortCo founders')] : []),
    ...(isInvestorOwn && isFilterSet(params, 'isInvestor') ? [paramFilter('isInvestor', 'All investors')] : []),
    ...listFilters({ params, param: 'investorType', getLabel: (value) => INVESTOR_TYPE_LABELS[value] ?? value }),
    ...checkSizeFilter(params),
    ...listFilters({ params, param: 'investmentFocus', format: 'raw', getLabel: (value) => `Invests in ${value}` }),
    ...listFilters({ params, param: RESEARCH_FOCUS_AREAS_PARAM }),
  ];
}
