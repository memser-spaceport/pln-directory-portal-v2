import { useGetRoles } from '@/services/members/hooks/useGetRoles';
import { useMemberAnalytics } from '@/analytics/members.analytics';
import { IAnalyticsUserInfo, IUserInfo } from '@/types/shared.types';
import { FilterSection } from '@/components/common/filters/FilterSection';

import { FilterCheckboxListWithSearch } from '../../FilterCheckboxListWithSearch';

interface Props {
  userInfo: IUserInfo;
}

export function RolesSection(props: Props) {
  const { userInfo } = props;

  const analytics = useMemberAnalytics();

  // Only selecting all is tracked, not deselecting.
  const handleSelectAll = (wasChecked: boolean) => {
    if (!wasChecked) {
      analytics.onMemberRoleFilterSelectAllClicked(userInfo as IAnalyticsUserInfo);
    }
  };

  return (
    <FilterSection title="Roles">
      <FilterCheckboxListWithSearch
        label="Search roles"
        paramKey="roles"
        placeholder="E.g. Founder, VP Marketing..."
        useGetDataHook={useGetRoles}
        defaultItemsToShow={4}
        onChange={(_key, values) => analytics.onMembersRolesFilterSelected({ page: 'Members', roles: values })}
        onSearch={(searchText) => analytics.onMembersRolesFilterSearched({ page: 'Members', searchText })}
        onSelectAll={handleSelectAll}
      />
    </FilterSection>
  );
}
