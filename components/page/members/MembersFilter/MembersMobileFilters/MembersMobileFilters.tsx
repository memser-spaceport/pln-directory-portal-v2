import React from 'react';

import { useFilterStore } from '@/services/members/store';
import { MEMBERS_IMPACT_SORT } from '@/services/members/constants';
import { useIsClient } from '@/hooks/useIsClient';
import { MEMBERS_SORT_OPTIONS } from '@/components/page/members/constants';
import { MembersFilter } from '@/components/page/members/MembersFilter';
import { useGetMembersFilterCount } from '@/components/page/members/hooks/useGetMembersFilterCount';
import { MobileFilterWrapper } from '@/components/common/filters/MobileFilterWrapper';
import { useMemberAnalytics } from '@/analytics/members.analytics';
import { IAnalyticsUserInfo } from '@/types/shared.types';

interface MembersMobileFiltersProps {
  filterValues?: any;
  userInfo?: any;
  isUserLoggedIn?: boolean;
  searchParams?: any;
}

/**
 * MembersMobileFilters - Mobile filter controls for Members page
 *
 * Uses shared MobileFilterWrapper component for consistent mobile UX
 */
export const MembersMobileFilters = ({
  filterValues,
  userInfo,
  isUserLoggedIn,
  searchParams: propsSearchParams,
}: MembersMobileFiltersProps) => {
  const isClient = useIsClient();
  const { params, setParam } = useFilterStore();
  const currentSort = params.get('sort') || MEMBERS_IMPACT_SORT;
  const filterCount = useGetMembersFilterCount();
  const analytics = useMemberAnalytics();

  const handleSortChange = (sortOption: string) => {
    setParam('sort', sortOption === MEMBERS_IMPACT_SORT ? undefined : sortOption);
  };

  const handleFilterClose = () => {
    analytics.onFilterCloseClicked(userInfo as IAnalyticsUserInfo);
  };

  /* Not in the server HTML (LAB-2888): the store it reads is filled from the URL in the browser. The list below
     it is server-rendered; this bar appears right after hydration with the URL's filters already in it. */
  if (!isClient) return null;

  return (
    <MobileFilterWrapper
      filterCount={filterCount}
      currentSort={currentSort}
      sortOptions={MEMBERS_SORT_OPTIONS}
      sortByLabel="Sort by:"
      onSortChange={handleSortChange}
      onFilterClose={handleFilterClose}
      renderFilter={(onClose) => (
        <MembersFilter
          filterValues={filterValues}
          userInfo={userInfo}
          isUserLoggedIn={isUserLoggedIn}
          searchParams={propsSearchParams}
          onClose={onClose}
        />
      )}
    />
  );
};
