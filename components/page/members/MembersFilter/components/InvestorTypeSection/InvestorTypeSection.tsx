import { FilterSection } from '@/components/common/filters/FilterSection';

import { InvestorTypeList } from '../InvestorTypeList';

export function InvestorTypeSection() {
  return (
    <FilterSection title="Investor type">
      <InvestorTypeList />
    </FilterSection>
  );
}
