'use client';

import { useFilterStore } from '@/services/members/store';
import { isAdminUser } from '@/utils/user/isAdminUser';
import { useCurrentUserStore } from '@/services/auth/store';
import { FilterSearchInput } from '@/components/common/filters/FilterSearchInput';

import { MEMBERS_SEARCH_LABEL, MEMBERS_SEARCH_PLACEHOLDER } from './constants';

interface Props {
  className?: string;
}

/** The members `search` field by the page title, for directory admins. */
export function MembersSearch(props: Props) {
  const { className } = props;

  const { currentUser } = useCurrentUserStore();
  const canSearch = isAdminUser(currentUser);

  if (!canSearch) {
    return null;
  }

  return (
    <div className={className}>
      <FilterSearchInput
        filterStore={useFilterStore}
        placeholder={MEMBERS_SEARCH_PLACEHOLDER}
        ariaLabel={MEMBERS_SEARCH_LABEL}
      />
    </div>
  );
}
