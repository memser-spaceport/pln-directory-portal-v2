/** LAB-3798: the CV filter event sends only its spec properties, and no member fields. PostHog is a mock. */
import { renderHook } from '@testing-library/react';

import { useJobsAnalytics } from '@/analytics/jobs.analytics';
import { cvFilterState, cvOptionChange } from '@/services/jobs/candidate-pool.logic';
import { useCurrentUserStore } from '@/services/auth/store';

const capture = jest.fn();
jest.mock('posthog-js/react', () => ({ usePostHog: () => ({ capture }) }));

describe('job-candidates-pool-cv-filter-changed', () => {
  it('sends the exact name and properties, and drops other fields and member fields', () => {
    useCurrentUserStore.setState({ currentUser: { uid: 'u1', email: 'ada@example.com' } as never, isHydrated: true });
    const { onJobCandidatesPoolCvFilterChanged } = renderHook(() => useJobsAnalytics()).result.current;
    onJobCandidatesPoolCvFilterChanged({
      action: 'cleared',
      cv_option: 'all',
      cv_filter_state: 'none',
      result_count: 3,
      q: 'rust',
    } as never);
    expect(capture.mock.calls).toEqual([
      [
        'job-candidates-pool-cv-filter-changed',
        { action: 'cleared', cv_option: 'all', cv_filter_state: 'none', result_count: 3 },
      ],
    ]);
  });
});

describe('the CV filter values', () => {
  it.each<[string[], string]>([
    [[], 'none'],
    [['yes'], 'yes'],
    [['no'], 'no'],
    [['no', 'yes'], 'both'],
    [['maybe'], 'none'],
  ])('%j is %s', (values, state) => {
    expect(cvFilterState(values)).toBe(state);
  });

  it('reads one press as the option it set or took off', () => {
    expect(cvOptionChange([], ['yes'])).toEqual({ action: 'applied', cv_option: 'yes' });
    expect(cvOptionChange(['yes'], ['yes', 'no'])).toEqual({ action: 'applied', cv_option: 'no' });
    expect(cvOptionChange(['yes', 'no'], ['no'])).toEqual({ action: 'cleared', cv_option: 'yes' });
    expect(cvOptionChange(['yes'], ['yes'])).toBeNull();
    expect(cvOptionChange([], ['maybe'])).toBeNull();
  });
});
