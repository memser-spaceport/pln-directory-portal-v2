import { useFilterStore } from '@/services/members/store';
import { useGetInvestorTypes } from '@/services/members/hooks/useGetInvestorTypes';
import { GenericCheckboxList } from '@/components/common/filters/GenericCheckboxList';

export function InvestorTypeList() {
  return (
    <GenericCheckboxList
      paramKey="investorType"
      filterStore={useFilterStore}
      useGetDataHook={useGetInvestorTypes}
      defaultItemsToShow={2}
      hideSearch
      disableSorting
    />
  );
}
