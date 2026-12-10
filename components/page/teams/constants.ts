import { SORT_OPTIONS } from '@/utils/constants';
import { TEAMS_IMPACT_SORT } from '@/services/teams/constants';

export const TEAMS_SORT_OPTIONS = [
  { value: TEAMS_IMPACT_SORT, label: 'Impact' },
  { value: SORT_OPTIONS.ASCENDING, label: 'A-Z (Ascending)' },
  { value: SORT_OPTIONS.DESCENDING, label: 'Z-A (Descending)' },
];
