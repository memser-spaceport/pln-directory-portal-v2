import { getSortFromQuery, stringifyQueryValues } from './common.utils';

/** The `status` value of the `/projects` URL that shows the inactive projects. */
export const INACTIVE_PROJECTS_QUERY = 'inactive';

/** The status the projects page lists for its URL: active projects, unless the URL asks for the inactive ones. */
export const getProjectStatusFromQuery = (queryParams: any): 'ACTIVE' | 'INACTIVE' =>
  queryParams?.status === INACTIVE_PROJECTS_QUERY ? 'INACTIVE' : 'ACTIVE';

/** Whether a toggle of the `/projects` URL is on: one written as 'false' is off. */
export const isProjectToggleOn = (value: string | undefined): boolean => !!value && value !== 'false';

export const getProjectsFiltersFromQuery = (queryParams: any) => {
  const { sort, funding, team, searchBy, focusAreas, isRecent, tags, memberCollection, teamCollection } = queryParams;
  const sortFromQuery = getSortFromQuery(sort?.toString());
  const sortField = sortFromQuery.field.toLowerCase();

  return {
    status: getProjectStatusFromQuery(queryParams),
    ...(isProjectToggleOn(funding) ? { lookingForFunding: funding } : {}),
    ...(team ? { maintainingTeamUid: team } : {}),
    ...(searchBy ? { name__icontains: stringifyQueryValues(searchBy).trim() } : {}),
    ...(focusAreas ? { focusAreas: stringifyQueryValues(focusAreas) } : {}),
    ...(isProjectToggleOn(isRecent) ? { isRecent: true } : {}),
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
