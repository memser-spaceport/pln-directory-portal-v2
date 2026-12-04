'use client';

import { useCallback } from 'react';

import { useJobsAnalytics } from '@/analytics/jobs.analytics';
import { FilterSelect } from '@/components/common/filters/FilterSelect';
import type { Option } from '@/components/form/FormSelect/types';
import { useInfiniteJobsList } from '@/services/jobs/hooks/useJobsQueries';
import { useJobsFilterStore } from '@/services/jobs/store';
import { filterStateFromURL } from '@/utils/jobs.utils';

/** The value of the "no filter" option. Choosing it removes the param. */
export const ANY_OPTION_VALUE = '';

interface SingleChoiceFilterProps {
  paramKey: string;
  /** `filter_type` on the filters-applied event. */
  filterType: string;
  ariaLabel: string;
  /** The first option should be the "no filter" one, with value `ANY_OPTION_VALUE`. */
  options: Option[];
}

/** One board param with one value at a time, chosen from a dropdown. */
export function SingleChoiceFilter({ paramKey, filterType, ariaLabel, options }: SingleChoiceFilterProps) {
  const { params, setParam } = useJobsFilterStore();
  const { totalRoles } = useInfiniteJobsList();
  const analytics = useJobsAnalytics();

  const current = params.get(paramKey) ?? ANY_OPTION_VALUE;
  const selected = options.find((o) => o.value === current) ?? options[0] ?? null;

  const onChange = useCallback(
    (option: Option | null) => {
      const value = option?.value || undefined;
      if ((value ?? ANY_OPTION_VALUE) === current) return;
      setParam(paramKey, value);

      const next = new URLSearchParams(params);
      if (value) next.set(paramKey, value);
      else next.delete(paramKey);
      analytics.onJobsFiltersApplied({
        filter_type: filterType,
        filter_value: value ?? null,
        result_count: totalRoles,
        filter_state: filterStateFromURL(next),
      });
    },
    [current, params, paramKey, filterType, setParam, analytics, totalRoles],
  );

  return <FilterSelect aria-label={ariaLabel} options={options} value={selected} onChange={onChange} />;
}
