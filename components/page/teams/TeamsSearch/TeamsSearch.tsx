'use client';

import { useTeamFilterStore } from '@/services/teams';
import { useCurrentUserStore } from '@/services/auth/store';
import { FilterSearchInput } from '@/components/common/filters/FilterSearchInput';

import { TEAM_SEARCH_PERMISSION, TEAMS_SEARCH_LABEL, TEAMS_SEARCH_PARAM, TEAMS_SEARCH_PLACEHOLDER } from './constants';

interface Props {
  className?: string;
}

/** The teams `searchBy` field by the page title, for viewers with the team search permission. */
export function TeamsSearch(props: Props) {
  const { className } = props;

  const { currentUser } = useCurrentUserStore();
  const canSearch = currentUser?.rbac?.effectivePermissions.some((p) => p.code === TEAM_SEARCH_PERMISSION);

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
      />
    </div>
  );
}
