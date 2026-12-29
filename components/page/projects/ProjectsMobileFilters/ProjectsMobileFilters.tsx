import { MobileFilterBar } from '@/components/common/filters/MobileFilterWrapper';
import { EVENTS } from '@/utils/constants';

import { PROJECT_SORT_OPTIONS } from '../constants';

interface Props {
  filterCount: number;
  sort: string;
  onSortChange: (value: string) => void;
}

/** The phone's Filters and sort bar. The filter sheet is in the page's filters slot, so an event opens it. */
export function ProjectsMobileFilters({ filterCount, sort, onSortChange }: Props) {
  return (
    <MobileFilterBar
      filterCount={filterCount}
      onFiltersClick={() => document.dispatchEvent(new CustomEvent(EVENTS.SHOW_PROJECTS_FILTER, { detail: true }))}
      currentSort={sort}
      sortOptions={PROJECT_SORT_OPTIONS}
      sortByLabel="Sort by:"
      onSortChange={onSortChange}
    />
  );
}
