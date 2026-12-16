import { TOPICS_FILTER_PARAM_KEY } from '@/app/constants/filters';
import { useGetTopics } from '@/services/members/hooks/useGetTopics';
import { useMemberAnalytics } from '@/analytics/members.analytics';
import { FilterSection } from '@/components/common/filters/FilterSection';

import { FilterCheckboxListWithSearch } from '../../FilterCheckboxListWithSearch';

interface Props {
  shouldClearSearch: boolean;
}

export function TopicsSection(props: Props) {
  const { shouldClearSearch } = props;

  const analytics = useMemberAnalytics();

  return (
    <FilterSection title="Topics">
      <FilterCheckboxListWithSearch
        label="Search topics"
        paramKey={TOPICS_FILTER_PARAM_KEY}
        placeholder="E.g. AI, Staking, Product"
        useGetDataHook={useGetTopics}
        defaultItemsToShow={0}
        shouldClearSearch={shouldClearSearch}
        onChange={(_key, values) => analytics.onMembersTopicsFilterSelected({ page: 'Members', topics: values })}
        onSearch={(searchText) => analytics.onMembersTopicsFilterSearched({ page: 'Members', searchText })}
      />
    </FilterSection>
  );
}
