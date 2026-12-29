import { FilterSection } from '@/components/common/filters/FilterSection';
import { InvestorFilterToggle } from '@/components/core/InvestorFilterToggle';

import { FilterDivider } from '../../FilterDivider';
import { CheckSizeField } from '../CheckSizeField';
import { InvestorTypeList } from '../InvestorTypeList';
import { InvestmentFocusField } from '../InvestmentFocusField';

export function InvestorsSection() {
  return (
    <FilterSection title="Investors">
      <InvestorFilterToggle label="Show all Investors" paramKey="isInvestor" />
      <InvestorTypeList />
      <FilterDivider />
      <CheckSizeField />
      <FilterDivider />
      <InvestmentFocusField />
    </FilterSection>
  );
}
