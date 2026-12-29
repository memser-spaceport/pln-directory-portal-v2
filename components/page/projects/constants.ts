import { SORT_OPTIONS } from '@/utils/projects.utils';

export const PROJECT_SORT_OPTIONS = [
  { value: SORT_OPTIONS.DEFAULT, label: 'Default' },
  { value: SORT_OPTIONS.ASCENDING, label: 'A-Z (Ascending)' },
  { value: SORT_OPTIONS.DESCENDING, label: 'Z-A (Descending)' },
];

/** Every param that filters the projects list. Clear takes them all; the sort and the view stay. */
export const PROJECT_FILTER_PARAMS = [
  'teamCollection',
  'memberCollection',
  'searchBy',
  'isRecent',
  'status',
  'focusAreas',
  'funding',
  'team',
  'tags',
];
