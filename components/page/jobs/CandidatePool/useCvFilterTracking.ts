'use client';

import { useJobsAnalytics } from '@/analytics/jobs.analytics';
import type { CandidatePoolItem } from '@/schema/candidate-pool';
import { decodeFilterValues } from '@/services/filters/decodeFilterValues';
import { cvFilterState, cvOptionChange, filterPool, readPoolQuery } from '@/services/jobs/candidate-pool.logic';
import { clearCandidatePoolFilters, useCandidatePoolFilterStore } from '@/services/jobs/candidatePoolStore';

const cvValues = (params: URLSearchParams) => decodeFilterValues(params.get('cv'));

/**
 * `job-candidates-pool-cv-filter-changed` (LAB-3798): one event for each press on a CV option, a CV chip or Clear all.
 * Call these only from those presses. A page load with `?cv=` in the address goes through the URL sync and sends
 * nothing. The state and the count are read from the store after the change, so they match the list that the person
 * sees next.
 */
export function useCvFilterTracking(candidates: CandidatePoolItem[]) {
  const { onJobCandidatesPoolCvFilterChanged } = useJobsAnalytics();

  const send = (action: 'applied' | 'cleared', cv_option: 'yes' | 'no' | 'all') => {
    const params = useCandidatePoolFilterStore.getState().params;
    onJobCandidatesPoolCvFilterChanged({
      action,
      cv_option,
      cv_filter_state: cvFilterState(cvValues(params)),
      result_count: filterPool(candidates, readPoolQuery(params)).length,
    });
  };

  /** After a press in the CV list or on a CV chip. `before` is the `cv` value before the press. */
  const onCvChanged = (before: string[]) => {
    const change = cvOptionChange(before, cvValues(useCandidatePoolFilterStore.getState().params));
    if (change) send(change.action, change.cv_option);
  };

  /** Clear all. It sends an event only when a CV option was set. */
  const clearAll = () => {
    const before = cvFilterState(cvValues(useCandidatePoolFilterStore.getState().params));
    clearCandidatePoolFilters();
    if (before !== 'none') send('cleared', 'all');
  };

  return { onCvChanged, clearAll };
}
