'use client';
import React, { useState } from 'react';

import { IAnalyticsUserInfo, IUserInfo } from '@/types/shared.types';
import { useFilterStore } from '@/services/members/store';
import { useMemberAnalytics } from '@/analytics/members.analytics';
import { FiltersSidePanel } from '@/components/common/filters/FiltersSidePanel';

import { MEMBERS_FILTER_SECTIONS } from '../constants';
import { useActiveMemberFilters } from '../hooks/useActiveMemberFilters';
import { getMembersFilterScope } from '../utils/getMembersFilterScope';
import { FilterScopeNote } from './components/FilterScopeNote';
import { MembersFilterSectionView } from './components/MembersFilterSectionView';

export interface IMembersFilter {
  filterValues: any | undefined;
  userInfo: IUserInfo;
  isUserLoggedIn: boolean | undefined;
  searchParams: any;
  onClose?: () => void;
}

export const MembersFilter = (props: IMembersFilter) => {
  const { userInfo, onClose } = props;

  const { params } = useFilterStore();
  const { filters, clear } = useActiveMemberFilters();
  const [shouldClearTopicsSearch, setShouldClearTopicsSearch] = useState(false);
  const analytics = useMemberAnalytics();
  const scope = getMembersFilterScope(params);

  const handleClearParams = () => {
    analytics.onClearAllClicked('Members', params.toString(), userInfo as IAnalyticsUserInfo);
    clear();
  };

  const handleClose = () => {
    analytics.onShowFilterResultClicked(userInfo as IAnalyticsUserInfo);
    onClose?.();
  };

  return (
    <FiltersSidePanel onClose={handleClose} clearParams={handleClearParams} appliedFiltersCount={filters.length}>
      <FilterScopeNote scope={scope} />
      {MEMBERS_FILTER_SECTIONS[scope].map((section) => (
        <MembersFilterSectionView
          key={section}
          section={section}
          userInfo={userInfo}
          shouldClearTopicsSearch={shouldClearTopicsSearch}
          onClearTopicsSearch={setShouldClearTopicsSearch}
        />
      ))}
    </FiltersSidePanel>
  );
};
