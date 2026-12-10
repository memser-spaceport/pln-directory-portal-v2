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

export const useJobsFilterStore = createFilterStore({
  namespace: 'jobs',
  trackedParams: [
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
  ],
});

export function useJobsFilterCount() {
  return useFilterCount(useJobsFilterStore, {
    /* The pay filter is three params and one filter: only payMin counts. */
    excludeParams: ['sort', PAY_CURRENCY_PARAM, PAY_PERIOD_PARAM],
  });
}
