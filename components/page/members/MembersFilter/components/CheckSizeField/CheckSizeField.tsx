import { useFilterStore } from '@/services/members/store';

import { CHECK_SIZE_RANGE } from './constants';
import { FilterCheckSizeInput } from '../../FilterCheckSizeInput';

export function CheckSizeField() {
  return (
    <FilterCheckSizeInput
      label="Typical Check Size"
      minParamName="minTypicalCheckSize"
      maxParamName="maxTypicalCheckSize"
      filterStore={useFilterStore}
      allowedRange={CHECK_SIZE_RANGE}
    />
  );
}
