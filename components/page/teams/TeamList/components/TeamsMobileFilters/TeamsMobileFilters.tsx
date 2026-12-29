import React from 'react';

import { SORT_OPTIONS } from '@/utils/constants';
import { countActiveFilters } from '@/services/filters/activeFilters';
import { useTeamFilterStore } from '@/services/teams';
import { TeamsFilter } from '@/components/page/teams/TeamsFilter';
import { MobileFilterWrapper } from '@/components/common/filters/MobileFilterWrapper';
import { IUserInfo } from '@/types/shared.types';
import { ITeamFilterSelectedItems, ITeamsSearchParams } from '@/types/teams.types';
import { useTeamAnalytics } from '@/analytics/teams.analytics';

import { TEAMS_SORT_OPTIONS } from '../../../constants';
import { useActiveTeamFilters } from '../../../hooks/useActiveTeamFilters';

interface TeamsMobileFiltersProps {
  filterValues?: ITeamFilterSelectedItems;
  userInfo?: IUserInfo;
  searchParams: ITeamsSearchParams;
}

/**
 * TeamsMobileFilters - Mobile filter controls for Teams page
 *
 * Uses shared MobileFilterWrapper component for consistent mobile UX across pages.
 * Note: filterValues may be undefined for mobile usage - TeamsFilter will render
 * without tag filters in that case.
 */
export const TeamsMobileFilters = ({ filterValues, userInfo, searchParams }: TeamsMobileFiltersProps) => {
  const { params, setParam } = useTeamFilterStore();
  const currentSort = params.get('sort') || SORT_OPTIONS.DEFAULT;
  const { filters } = useActiveTeamFilters();
  const filterCount = countActiveFilters(filters);
  const analytics = useTeamAnalytics();

  const handleSortChange = (sortOption: string) => {
    setParam('sort', sortOption);
  };

  const handleFilterClose = () => {
    analytics.onTeamFilterCloseClicked();
  };

  return (
    <MobileFilterWrapper
      filterCount={filterCount}
      currentSort={currentSort}
      sortOptions={TEAMS_SORT_OPTIONS}
      sortByLabel="Sort by:"
      onSortChange={handleSortChange}
      onFilterClose={handleFilterClose}
      renderFilter={(onClose) => (
        <TeamsFilter filterValues={filterValues} userInfo={userInfo} searchParams={searchParams} onClose={onClose} />
      )}
    />
  );
};
