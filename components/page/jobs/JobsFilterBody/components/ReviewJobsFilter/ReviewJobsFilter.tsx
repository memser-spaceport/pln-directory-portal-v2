'use client';

import { CheckboxListItemRepresentation } from '@/components/common/filters/GenericCheckboxList/components/CheckboxListItemRepresentation/CheckboxListItemRepresentation';
import { IN_REVIEW_VALUE, REVIEW_PARAM } from '@/services/jobs/reviewParam';
import { useJobsFilterStore } from '@/services/jobs/store';

interface ReviewJobsFilterProps {
  /** In review rows across all teams, from the private list. `undefined` while it loads. */
  count: number | undefined;
}

/**
 * LAB-3603 R7: the Directory Admin queue across teams. It is separate from Saved: it reads the private
 * list, not the public board, and the public jobs API never gets the param.
 */
export function ReviewJobsFilter({ count }: ReviewJobsFilterProps) {
  const { params, setParam } = useJobsFilterStore();
  const checked = params.get(REVIEW_PARAM) === IN_REVIEW_VALUE;

  return (
    <CheckboxListItemRepresentation
      label="In review"
      count={count}
      checked={checked}
      onClick={() => setParam(REVIEW_PARAM, checked ? undefined : IN_REVIEW_VALUE)}
    />
  );
}
