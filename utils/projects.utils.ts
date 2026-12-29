import { getFilterCount, getQuery, getSortFromQuery, stringifyQueryValues } from './common.utils';

/** The `status` value of the `/projects` URL that shows the inactive projects. */
export const INACTIVE_PROJECTS_QUERY = 'inactive';

/** The status the projects page lists for its URL: active projects, unless the URL asks for the inactive ones. */
export const getProjectStatusFromQuery = (queryParams: any): 'ACTIVE' | 'INACTIVE' =>
  queryParams?.status === INACTIVE_PROJECTS_QUERY ? 'INACTIVE' : 'ACTIVE';

/** Filters applied on the projects page. `getQuery` is shared with pages that have a `status` of their own. */
export const getProjectFilterCount = (queryParams: any) =>
  getFilterCount(getQuery(queryParams)) + (getProjectStatusFromQuery(queryParams) === 'INACTIVE' ? 1 : 0);

export const getProjectsFiltersFromQuery = (queryParams: any) => {
  const { sort, funding, team, searchBy, focusAreas, isRecent, tags, memberCollection, teamCollection } = queryParams;
  const sortFromQuery = getSortFromQuery(sort?.toString());
  const sortField = sortFromQuery.field.toLowerCase();

  return {
    status: getProjectStatusFromQuery(queryParams),
    ...(funding ? { lookingForFunding: funding } : {}),
    ...(team ? { maintainingTeamUid: team } : {}),
    ...(searchBy ? { name__icontains: stringifyQueryValues(searchBy).trim() } : {}),
    ...(focusAreas ? { focusAreas: stringifyQueryValues(focusAreas) } : {}),
    ...(isRecent ? { isRecent: true } : {}),
    ...(tags ? { tags: stringifyQueryValues(tags) } : {}),
    ...(memberCollection ? { memberCollection: stringifyQueryValues(memberCollection) } : {}),
    ...(teamCollection ? { teamCollection: stringifyQueryValues(teamCollection) } : {}),
    orderBy: sort ? `${sortFromQuery.direction === 'desc' ? '-' : ''}${sortField}` : 'score,name',
  };
};

export function getProjectSelectOptions(options: any) {
  return { ...options, pagination: true };
}

export const SORT_OPTIONS = {
  ASCENDING: 'Name,asc',
  DESCENDING: 'Name,desc',
  DEFAULT: 'Score,asc',
};

export const PROJECT_SORT_ICONS = [
  {
    name: 'Name,asc',
    label: 'Ascending',
    selectedIcon: '/icons/ascending-selected.svg',
    deselectIcon: '/icons/ascending-black.svg',
    normalIcon: '/icons/ascending-gray.svg',
  },
  {
    name: 'Name,desc',
    label: 'Descending',
    selectedIcon: '/icons/descending-selected.svg',
    deselectIcon: '/icons/descending-black.svg',
    normalIcon: '/icons/ascending-gray.svg',
  },
  {
    name: 'Score,asc',
    label: 'Default',
    deselectIcon: '/icons/star-outline-black.svg',
    selectedIcon: '/icons/star-outline-white.svg',
    normalIcon: '/icons/star-outline-gray.svg',
  },
];
