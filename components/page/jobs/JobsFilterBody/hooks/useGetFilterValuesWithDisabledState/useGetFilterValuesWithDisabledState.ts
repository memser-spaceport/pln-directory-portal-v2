import { useMemo } from 'react';
import { useJobsBaseFilters, useJobsFilters } from '@/services/jobs/hooks/useJobsQueries';

import { mergeFacetsWithDisabled, mergeFocusTreeWithDisabled } from './utils/mergeFacetsWithDisabled';

export function useGetFilterValuesWithDisabledState() {
  const filtersQuery = useJobsFilters();
  const baseFiltersQuery = useJobsBaseFilters();

  const roleCategory = useMemo(
    () => mergeFacetsWithDisabled(baseFiltersQuery.data?.roleCategory, filtersQuery.data?.roleCategory),
    [baseFiltersQuery.data?.roleCategory, filtersQuery.data?.roleCategory],
  );

  const seniority = useMemo(
    () => mergeFacetsWithDisabled(baseFiltersQuery.data?.seniority, filtersQuery.data?.seniority),
    [baseFiltersQuery.data?.seniority, filtersQuery.data?.seniority],
  );

  const location = useMemo(() => {
    const locations = mergeFacetsWithDisabled(baseFiltersQuery.data?.location, filtersQuery.data?.location) || [];

    locations.sort((a, b) => b.count - a.count);

    return locations;
  }, [baseFiltersQuery.data?.location, filtersQuery.data?.location]);

  const workMode = useMemo(
    () => mergeFacetsWithDisabled(baseFiltersQuery.data?.workMode, filtersQuery.data?.workMode),
    [baseFiltersQuery.data?.workMode, filtersQuery.data?.workMode],
  );

  const focus = useMemo(
    () => mergeFocusTreeWithDisabled(baseFiltersQuery.data?.focus, filtersQuery.data?.focus),
    [baseFiltersQuery.data?.focus, filtersQuery.data?.focus],
  );

  const teamType = useMemo(
    () => mergeFacetsWithDisabled(baseFiltersQuery.data?.teamType, filtersQuery.data?.teamType),
    [baseFiltersQuery.data?.teamType, filtersQuery.data?.teamType],
  );

  /* Options for the pay filter, from the search-only facets so they don't vanish as other filters narrow. */
  const payCurrencies = useMemo(
    () => (baseFiltersQuery.data?.payCurrency ?? filtersQuery.data?.payCurrency ?? []).map((f) => f.value),
    [baseFiltersQuery.data?.payCurrency, filtersQuery.data?.payCurrency],
  );
  const payPeriods = useMemo(
    () => (baseFiltersQuery.data?.payPeriod ?? filtersQuery.data?.payPeriod ?? []).map((f) => f.value),
    [baseFiltersQuery.data?.payPeriod, filtersQuery.data?.payPeriod],
  );

  return {
    teamType,
    payCurrencies,
    payPeriods,
    focus,
    workMode,
    location,
    seniority,
    roleCategory,
  };
}
