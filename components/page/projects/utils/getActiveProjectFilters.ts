import { PILL_LABELS as MEMBER_COLLECTION_LABELS } from '@/components/page/members/MembersQuickFilters/constants';
import { PILL_LABELS as TEAM_COLLECTION_LABELS } from '@/components/page/teams/TeamsQuickFilters/constants';
import {
  type ActiveFilter,
  collectionFilter,
  isFilterSet,
  listFilters,
  paramFilter,
  searchFilter,
} from '@/services/filters/activeFilters';
import { INACTIVE_PROJECTS_QUERY } from '@/utils/projects.utils';

interface Options {
  /** The name of the team in `team`, which is a uid. */
  teamName?: string;
}

/**
 * The filters that narrow the projects list, in the order the page shows them: collection, search, then the rail.
 * Left out: sort and view.
 */
export function getActiveProjectFilters(params: URLSearchParams, options: Options = {}): ActiveFilter[] {
  return [
    // Set by links from the Teams and Members collections; nothing on the page shows them.
    ...collectionFilter({ params, param: 'teamCollection', labels: TEAM_COLLECTION_LABELS, prefix: 'Teams' }),
    ...collectionFilter({ params, param: 'memberCollection', labels: MEMBER_COLLECTION_LABELS, prefix: 'Members' }),
    ...searchFilter(params, 'searchBy'),
    ...(isFilterSet(params, 'isRecent') ? [paramFilter('isRecent', 'New projects')] : []),
    ...(params.get('status') === INACTIVE_PROJECTS_QUERY ? [paramFilter('status', 'Inactive projects')] : []),
    ...listFilters({ params, param: 'focusAreas', format: 'raw' }),
    ...(isFilterSet(params, 'funding') ? [paramFilter('funding', 'Raising funds')] : []),
    // Never the uid: until the name is known the filter says only what it is.
    ...(isFilterSet(params, 'team') ? [paramFilter('team', `Maintained by ${options.teamName || 'one team'}`)] : []),
    ...listFilters({ params, param: 'tags', format: 'comma' }),
  ];
}
