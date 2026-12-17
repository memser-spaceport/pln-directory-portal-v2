import { useFilterStore } from '@/services/members/store';
import { FilterTagInput } from '@/components/form/FilterTagInput';

export function InvestmentFocusField() {
  return <FilterTagInput selectLabel="Investment Focus" paramKey="investmentFocus" filterStore={useFilterStore} />;
}
