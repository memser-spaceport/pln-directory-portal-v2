'use client';

import { getAnalyticsUserInfo } from '@/utils/common.utils';
import { isAdminUser } from '@/utils/user/isAdminUser';
import { useTeamAnalytics } from '@/analytics/teams.analytics';
import { useTeamFilterStore } from '@/services/teams';
import { useCurrentUserStore } from '@/services/auth/store';
import { FilterSearchInput } from '@/components/common/filters/FilterSearchInput';

import { TEAMS_SEARCH_LABEL, TEAMS_SEARCH_PARAM, TEAMS_SEARCH_PLACEHOLDER } from './constants';

interface Props {
  className?: string;
}

/** The teams `searchBy` field by the page title, for directory admins. */
export function TeamsSearch(props: Props) {
  const { className } = props;

  const { currentUser } = useCurrentUserStore();
  const { onTeamSearch } = useTeamAnalytics();
  const canSearch = isAdminUser(currentUser);

  const handleSearch = (value: string) => onTeamSearch(value, getAnalyticsUserInfo(currentUser));

  if (!canSearch) {
    return null;
  }

  return (
    <div className={className}>
      <FilterSearchInput
        filterStore={useTeamFilterStore}
        paramKey={TEAMS_SEARCH_PARAM}
        placeholder={TEAMS_SEARCH_PLACEHOLDER}
        ariaLabel={TEAMS_SEARCH_LABEL}
        onSearch={handleSearch}
      />
    </div>
  );
}
