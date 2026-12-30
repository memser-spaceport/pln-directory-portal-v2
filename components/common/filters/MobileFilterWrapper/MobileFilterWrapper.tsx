import { ReactNode, useState } from 'react';

import { MobileFilterBar, type SortOption } from './MobileFilterBar';
import { MobileFilterSheet } from './MobileFilterSheet';

export interface MobileFilterWrapperProps {
  /**
   * Current filter count to display
   */
  filterCount: number;

  /**
   * Current sort value
   */
  currentSort: string;

  /**
   * Available sort options
   */
  sortOptions: readonly SortOption[];

  /**
   * Handler for sort change
   */
  onSortChange: (sortValue: string) => void;

  /**
   * Render function for filter content
   */
  renderFilter: (onClose: () => void) => ReactNode;

  /**
   * Handler to clear all filters
   */
  onClearFilters?: () => void;

  /**
   * Optional label shown before the sort control (e.g. "Sort by:")
   */
  sortByLabel?: string;

  /**
   * Extra class for that label, e.g. to hide it where a page's sort names are too long for a phone
   */
  sortByLabelClassName?: string;

  /**
   * Optional callback when filter panel is closed via X button or swipe
   */
  onFilterClose?: () => void;
}

/**
 * MobileFilterWrapper - Shared mobile filter and sort controls
 *
 * Provides consistent mobile UI across Members and Teams pages:
 * - Filter button with count badge
 * - Sort dropdown menu
 * - Bottom sheet dialog for filters
 * - Swipe-to-close functionality
 *
 * @example
 * ```tsx
 * <MobileFilterWrapper
 *   filterCount={5}
 *   currentSort="name,asc"
 *   sortOptions={[
 *     { value: 'name,asc', label: 'A-Z (Ascending)' },
 *     { value: 'name,desc', label: 'Z-A (Descending)' }
 *   ]}
 *   onSortChange={(sort) => setParam('sort', sort)}
 *   renderFilter={(onClose) => (
 *     <MyFilter onClose={onClose} />
 *   )}
 * />
 * ```
 */
export function MobileFilterWrapper({
  filterCount,
  currentSort,
  sortOptions,
  onSortChange,
  renderFilter,
  onClearFilters,
  sortByLabel,
  sortByLabelClassName,
  onFilterClose,
}: MobileFilterWrapperProps) {
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);

  const handleFilterClick = () => {
    setIsFilterDrawerOpen(true);
  };

  const handleCloseFilterDrawer = () => {
    setIsFilterDrawerOpen(false);
  };

  return (
    <>
      <MobileFilterBar
        filterCount={filterCount}
        onFiltersClick={handleFilterClick}
        currentSort={currentSort}
        sortOptions={sortOptions}
        onSortChange={onSortChange}
        sortByLabel={sortByLabel}
        sortByLabelClassName={sortByLabelClassName}
      />

      <MobileFilterSheet
        open={isFilterDrawerOpen}
        onOpenChange={setIsFilterDrawerOpen}
        onDismiss={onFilterClose}
        onClearFilters={onClearFilters}
      >
        {renderFilter(handleCloseFilterDrawer)}
      </MobileFilterSheet>
    </>
  );
}
