'use client';

import { createFilterGetter } from '@/services/teams/utils/createFilterGetter';
import { FiltersSidePanel } from '@/components/common/filters/FiltersSidePanel';
import { FilterSection } from '@/components/common/filters/FilterSection';
import { GenericCheckboxList } from '@/components/common/filters/GenericCheckboxList';
import { SearchInput } from '@/components/common/filters/SearchInput';
import {
  buildWorkplaceTypeFacetItems,
  seniorityDisplayLabel,
  sortSeniorityValues,
  workplaceTypeDisplayLabel,
} from '@/utils/jobs.utils';

import { facetToFilterItems } from '@/components/page/jobs/JobsFilterBody/utils/facetToFilterItems';

import { useMockJobsFilterStore } from './mockJobsFilterStore';
import { JobBoardSavedFilter, SAVED_PARAM } from './JobBoardSavedFilter';
import {
  MOCK_ROLE_CATEGORY_FACETS,
  MOCK_SENIORITY_FACETS,
  MOCK_WORKMODE_FACETS,
  MOCK_LOCATION_FACETS,
  MOCK_JOB_GROUPS,
} from './mocks';

/** The URL key the Focus Area facet writes. Team-level: a role belongs to every
 *  focus area its team lists. */
export const FOCUS_PARAM = 'focus';

/** Focus areas with the number of roles under them, most roles first. */
const MOCK_FOCUS_AREA_FACETS = (() => {
  const counts = new Map<string, number>();
  for (const group of MOCK_JOB_GROUPS) {
    for (const area of group.team.focusAreas ?? []) counts.set(area, (counts.get(area) ?? 0) + group.roles.length);
  }
  return Array.from(counts, ([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count);
})();

// Params that count toward the "applied filters" badge (mirrors production's tracked set, minus sort/q).
const COUNTED_PARAMS = [FOCUS_PARAM, 'roleCategory', 'seniority', 'workplaceType', 'location', SAVED_PARAM];

interface Props {
  onClose?: () => void;
  /** Production's rule: the Saved filter exists only with an account to keep saves in. */
  isLoggedIn?: boolean;
}

/**
 * COPY-SIMPLIFY of production `JobsFilterBody` + `FiltersContent`. Reuses the real
 * filter components (FiltersSidePanel, FilterSection, GenericCheckboxList, SearchInput)
 * verbatim, wired to a mock filter store + mock facets via `createFilterGetter`.
 * Focus Area sits second, right under Search (standup 2026-12-14: production puts
 * it below Seniority, where Anuj could not find it). It is a flat checklist over
 * the mock teams' focus areas rather than production's tree, which needs the live
 * taxonomy; the selection shows as a chip above the results like every facet.
 */
export function JobBoardFilterView({ onClose, isLoggedIn = false }: Props) {
  const { params, setParam, clearParams } = useMockJobsFilterStore();

  const appliedFiltersCount = COUNTED_PARAMS.filter((k) => params.get(k)).length;
  const qFromUrl = params.get('q') ?? '';

  const getRoleCategories = createFilterGetter(facetToFilterItems(MOCK_ROLE_CATEGORY_FACETS));
  const getSeniorities = createFilterGetter(facetToFilterItems(sortSeniorityValues(MOCK_SENIORITY_FACETS)), {
    formatLabel: (item) => seniorityDisplayLabel(item.value),
  });
  const getWorkplaceTypes = createFilterGetter(facetToFilterItems(buildWorkplaceTypeFacetItems(MOCK_WORKMODE_FACETS)), {
    formatLabel: (item) => workplaceTypeDisplayLabel(item.value),
  });
  const getLocations = createFilterGetter(facetToFilterItems(MOCK_LOCATION_FACETS));
  const getFocusAreas = createFilterGetter(facetToFilterItems(MOCK_FOCUS_AREA_FACETS));

  return (
    <FiltersSidePanel onClose={onClose} clearParams={clearParams} appliedFiltersCount={appliedFiltersCount} hideFooter>
      <FilterSection title="Search for a Job">
        <SearchInput
          value={qFromUrl}
          onChange={(value: string) => setParam('q', value.trim() || undefined)}
          placeholder="Search a team or role"
        />
      </FilterSection>

      <FilterSection title="Focus Area">
        <GenericCheckboxList
          paramKey={FOCUS_PARAM}
          placeholder="Search focus areas..."
          filterStore={useMockJobsFilterStore}
          useGetDataHook={getFocusAreas}
          hideSearch
        />
      </FilterSection>

      {isLoggedIn && (
        <FilterSection title="My Activity">
          <JobBoardSavedFilter />
        </FilterSection>
      )}

      <FilterSection title="Role Category">
        <GenericCheckboxList
          paramKey="roleCategory"
          placeholder="Search role categories..."
          filterStore={useMockJobsFilterStore}
          useGetDataHook={getRoleCategories}
          hideSearch
        />
      </FilterSection>

      <FilterSection title="Seniority">
        <GenericCheckboxList
          paramKey="seniority"
          placeholder="Search seniority..."
          filterStore={useMockJobsFilterStore}
          useGetDataHook={getSeniorities}
          hideSearch
          disableSorting
        />
      </FilterSection>

      <FilterSection title="Workplace type">
        <GenericCheckboxList
          hideSearch
          paramKey="workplaceType"
          placeholder="Search workplace types..."
          filterStore={useMockJobsFilterStore}
          useGetDataHook={getWorkplaceTypes}
          disableSorting
        />
      </FilterSection>

      <FilterSection title="Location">
        <GenericCheckboxList
          paramKey="location"
          placeholder="Search locations..."
          filterStore={useMockJobsFilterStore}
          useGetDataHook={getLocations}
          defaultItemsToShow={5}
          searchResultsToShow={10}
        />
      </FilterSection>
    </FiltersSidePanel>
  );
}
