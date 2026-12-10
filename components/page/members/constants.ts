import { SORT_OPTIONS } from '@/utils/constants';
import { MEMBERS_IMPACT_SORT } from '@/services/members/constants';
import { OFFICE_HOURS_FILTER_PARAM_KEY, TOPICS_FILTER_PARAM_KEY } from '@/app/constants/filters';

/**
 * The set members actually syncs, which is NOT the store's declared
 * `trackedParams`: five of these (`stage`, `industry`, `activity`, `program`,
 * `investorType`) are missing from that list, and members filters server-side off
 * `searchParams`, so defaulting to the store would silently switch those filters
 * off.
 */
export const MEMBERS_TRACKED_PARAMS = [
  TOPICS_FILTER_PARAM_KEY,
  'roles',
  OFFICE_HOURS_FILTER_PARAM_KEY,
  'sort',
  'search',
  'isInvestor',
  'investmentFocus',
  'minTypicalCheckSize',
  'maxTypicalCheckSize',
  'stage',
  'industry',
  'activity',
  'program',
  'investorType',
  'isPortCoFounder',
  'isRecent',
] as const;

/** Tracked params that order the list rather than filter it. */
export const MEMBERS_NON_FILTER_PARAMS: readonly string[] = ['sort'];

export const MEMBERS_SORT_OPTIONS = [
  { value: MEMBERS_IMPACT_SORT, label: 'Impact' },
  { value: SORT_OPTIONS.ASCENDING, label: 'A-Z (Ascending)' },
  { value: SORT_OPTIONS.DESCENDING, label: 'Z-A (Descending)' },
];
