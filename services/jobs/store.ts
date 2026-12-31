import { createFilterStore, useFilterCount } from '@/services/filters';

import { REVIEW_PARAM } from './reviewParam';
import { SAVED_PARAM } from './savedParam';
import {
  PAY_CURRENCY_PARAM,
  PAY_FILTER_PARAMS,
  PAY_PERIOD_PARAM,
  TEAM_TYPE_PARAM,
  WINDOW_DAYS_PARAM,
} from './jobsParams';

const JOBS_FILTER_PARAMS: readonly string[] = [
  'q',
  'roleCategory',
  'seniority',
  'focus',
  'location',
  'workplaceType',
  'sort',
  SAVED_PARAM,
  REVIEW_PARAM,
  TEAM_TYPE_PARAM,
  WINDOW_DAYS_PARAM,
  ...PAY_FILTER_PARAMS,
];

export const useJobsFilterStore = createFilterStore({
  namespace: 'jobs',
  trackedParams: JOBS_FILTER_PARAMS,
});

/* The pay filter is three params and one filter: only payMin counts. */
const NOT_COUNTED: readonly string[] = ['sort', PAY_CURRENCY_PARAM, PAY_PERIOD_PARAM];

/* The store holds the whole address, so `job` and the utm params of a link are in it too (LAB-3838). */
const isCountedFilter = (key: string, value: string) =>
  JOBS_FILTER_PARAMS.includes(key) && !NOT_COUNTED.includes(key) && value.trim() !== '' && value !== 'false';

export function useJobsFilterCount() {
  return useFilterCount(useJobsFilterStore, { shouldCount: isCountedFilter });
}
