'use client';

import isEmpty from 'lodash/isEmpty';
import { useCallback, useMemo } from 'react';
import { useJobsAnalytics } from '@/analytics/jobs.analytics';
import { FilterSection } from '@/components/common/filters/FilterSection';
import { SearchInput } from '@/components/common/filters/SearchInput';
import { GenericCheckboxList } from '@/components/common/filters/GenericCheckboxList';
import { FocusAreaFilter, getJobsFocusAreaCount, toJobsTreeFilterItems } from '@/components/core/FocusAreaFilter';
import { createFilterGetter } from '@/services/teams/utils/createFilterGetter';
import { useJobsFilterStore } from '@/services/jobs/store';
import { useInfiniteJobsList } from '@/services/jobs/hooks/useJobsQueries';
import { useJobSubmissions, useReviewSubmissions } from '@/services/jobs/hooks/useJobSubmissions';
import {
  addPrivateLocationCounts,
  isDirectoryAdmin,
  reviewQueueRoleCategoryFacet,
} from '@/services/jobs/job-submissions';
import { IN_REVIEW_VALUE, REVIEW_PARAM } from '@/services/jobs/reviewParam';
import { useCurrentUserStore } from '@/services/auth/store';
import {
  buildWorkplaceTypeFacetItems,
  filterStateFromURL,
  seniorityDisplayLabel,
  sortSeniorityValues,
  teamTypeDisplayLabel,
  workplaceTypeDisplayLabel,
} from '@/utils/jobs.utils';
import { URL_QUERY_VALUE_SEPARATOR } from '@/utils/constants';
import {
  JOB_TEAM_TYPES,
  POSTED_WITHIN_DAYS,
  TEAM_TYPE_PARAM,
  WINDOW_DAYS_PARAM,
  readPayFilter,
} from '@/services/jobs/jobsParams';

import { SavedJobsFilter } from './components/SavedJobsFilter/SavedJobsFilter';
import { ReviewJobsFilter } from './components/ReviewJobsFilter/ReviewJobsFilter';
import { ANY_OPTION_VALUE, SingleChoiceFilter } from './components/SingleChoiceFilter/SingleChoiceFilter';
import { PayFilter } from './components/PayFilter/PayFilter';
import { facetToFilterItems } from './utils/facetToFilterItems';

import { useGetFilterValuesWithDisabledState } from './hooks/useGetFilterValuesWithDisabledState';

const POSTED_WITHIN_HELP =
  "Uses the date the team posted the role, or the date we first found it if the team didn't give one.";

const POSTED_WITHIN_OPTIONS = [
  { label: 'Any time', value: ANY_OPTION_VALUE },
  ...POSTED_WITHIN_DAYS.map((days) => ({ label: `${days} days`, value: String(days) })),
];

interface JobsFilterBodyProps {
  isLoggedIn: boolean;
}

export function JobsFilterBody({ isLoggedIn }: JobsFilterBodyProps) {
  const { focus, workMode, location, seniority, roleCategory, teamType, payCurrencies, payPeriods } =
    useGetFilterValuesWithDisabledState();

  const { totalRoles } = useInfiniteJobsList();
  /* LAB-3603 R7: the store viewer, because the cookie viewer carries no permissions. */
  const currentUser = useCurrentUserStore((state) => state.currentUser);
  const submissions = useJobSubmissions(isLoggedIn);
  const locationCounts = useMemo(
    () => addPrivateLocationCounts(location, submissions.data ?? []),
    [location, submissions.data],
  );
  const showReviewFilter = isLoggedIn && isDirectoryAdmin(currentUser);
  /* The API total of the `status=IN_REVIEW` read, filtered before the page. The same read feeds the queue. */
  const reviewQuery = useReviewSubmissions(isLoggedIn, { enabled: showReviewFilter });
  const inReviewCount = reviewQuery.count;
  const { setParam, params } = useJobsFilterStore();
  const analytics = useJobsAnalytics();

  const qFromUrl = params.get('q') ?? '';

  const handleSearchChange = useCallback(
    (value: string) => {
      const next = value.trim();
      setParam('q', next || undefined);
      analytics.onJobsSearched({
        search_query: next,
        result_count: totalRoles,
        filter_state: filterStateFromURL(params),
      });
    },
    [setParam, analytics, totalRoles, params],
  );

  /* LAB-3603 QA follow-up: in the In review queue, the Role Category options come from the queue rows of the same
     read, so a category with only pending rows has an option. The other facets stay public. */
  const reviewQueue = showReviewFilter && params.get(REVIEW_PARAM) === IN_REVIEW_VALUE;
  const queueRoleCategory = useMemo(
    () =>
      reviewQueue && reviewQuery.isSuccess
        ? reviewQueueRoleCategoryFacet(
            (reviewQuery.data ?? []).filter((item) => item.status === 'IN_REVIEW'),
            params,
          )
        : undefined,
    [reviewQueue, reviewQuery.isSuccess, reviewQuery.data, params],
  );
  const getRoleCategories = createFilterGetter(facetToFilterItems(queueRoleCategory ?? roleCategory));
  const getSeniorities = createFilterGetter(
    facetToFilterItems(seniority ? sortSeniorityValues(seniority) : undefined),
    { formatLabel: (item) => seniorityDisplayLabel(item.value) },
  );
  const getLocations = createFilterGetter(facetToFilterItems(locationCounts));
  const getWorkplaceTypes = createFilterGetter(facetToFilterItems(buildWorkplaceTypeFacetItems(workMode)), {
    formatLabel: (item) => workplaceTypeDisplayLabel(item.value),
  });

  const teamTypeOptions = useMemo(() => {
    const counts = new Map((teamType ?? []).map((f) => [f.value, f.count]));
    return [
      { label: 'Any', value: ANY_OPTION_VALUE },
      ...JOB_TEAM_TYPES.map((type) => {
        const label = teamTypeDisplayLabel(type) ?? type;
        const count = counts.get(type);
        return { label: count === undefined ? label : `${label} (${count})`, value: type };
      }),
    ];
  }, [teamType]);

  const showPayFilter = payCurrencies.length > 0 || readPayFilter(params) !== null;

  const focusSelectedIds = useMemo(() => {
    const raw = params.get('focus');
    return new Set<string>(raw ? raw.split(URL_QUERY_VALUE_SEPARATOR).filter(Boolean) : []);
  }, [params]);

  const focusTreeItems = useMemo(() => (focus ? toJobsTreeFilterItems(focus) : []), [focus]);

  const handleFocusToggle = useCallback(
    (item: { id: string }) => {
      const current = params.get('focus');
      const values = current ? current.split(URL_QUERY_VALUE_SEPARATOR).filter(Boolean) : [];
      const idx = values.indexOf(item.id);
      if (idx >= 0) {
        values.splice(idx, 1);
      } else {
        values.push(item.id);
      }
      setParam('focus', values.length > 0 ? values.join(URL_QUERY_VALUE_SEPARATOR) : undefined);
      analytics.onJobsFiltersApplied({
        filter_type: 'focus',
        filter_value: item.id,
        result_count: totalRoles,
        filter_state: filterStateFromURL(params),
      });
    },
    [params, setParam, analytics, totalRoles],
  );

  return (
    <>
      <FilterSection title="Search for a Job">
        <SearchInput value={qFromUrl} onChange={handleSearchChange} placeholder="Search a team or role" />
      </FilterSection>

      {isLoggedIn && (
        <FilterSection title="My Activity">
          <SavedJobsFilter />
        </FilterSection>
      )}

      {showReviewFilter && (
        <FilterSection title="Review">
          <ReviewJobsFilter count={inReviewCount} />
        </FilterSection>
      )}

      <FilterSection title="Team type">
        <SingleChoiceFilter
          paramKey={TEAM_TYPE_PARAM}
          filterType="team_type"
          ariaLabel="Team type"
          options={teamTypeOptions}
        />
      </FilterSection>

      <FilterSection title="Role Category">
        <GenericCheckboxList
          paramKey="roleCategory"
          placeholder="Search role categories..."
          filterStore={useJobsFilterStore}
          useGetDataHook={getRoleCategories}
          hideSearch
        />
      </FilterSection>

      <FilterSection title="Seniority">
        <GenericCheckboxList
          paramKey="seniority"
          placeholder="Search seniority..."
          filterStore={useJobsFilterStore}
          useGetDataHook={getSeniorities}
          hideSearch
          disableSorting
        />
      </FilterSection>

      {!isEmpty(focusTreeItems) && (
        <FilterSection title="Focus Area">
          <FocusAreaFilter
            items={focusTreeItems}
            selectedIds={focusSelectedIds}
            onToggle={handleFocusToggle}
            getCount={getJobsFocusAreaCount}
          />
        </FilterSection>
      )}

      <FilterSection title="Workplace type">
        <GenericCheckboxList
          hideSearch
          paramKey="workplaceType"
          placeholder="Search workplace types..."
          filterStore={useJobsFilterStore}
          useGetDataHook={getWorkplaceTypes}
          disableSorting
        />
      </FilterSection>

      <FilterSection title="Posted within" description={POSTED_WITHIN_HELP}>
        <SingleChoiceFilter
          paramKey={WINDOW_DAYS_PARAM}
          filterType="posted_within"
          ariaLabel="Posted within"
          options={POSTED_WITHIN_OPTIONS}
        />
      </FilterSection>

      {showPayFilter && (
        <FilterSection title="Pay">
          <PayFilter currencies={payCurrencies} periods={payPeriods} />
        </FilterSection>
      )}

      <FilterSection title="Location">
        <GenericCheckboxList
          paramKey="location"
          placeholder="Search locations..."
          filterStore={useJobsFilterStore}
          useGetDataHook={getLocations}
          defaultItemsToShow={5}
          searchResultsToShow={10}
        />
      </FilterSection>
    </>
  );
}
