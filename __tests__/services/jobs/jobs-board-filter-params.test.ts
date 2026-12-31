import { act, renderHook } from '@testing-library/react';

import { pickJobsParams, readPayFilter, withPayFilter } from '@/services/jobs/jobsParams';
import { useJobsFilterCount, useJobsFilterStore } from '@/services/jobs/store';
import { filterStateFromURL } from '@/utils/jobs.utils';

const pick = (qs: string) => pickJobsParams(new URLSearchParams(qs)).toString();

describe('board filter params (LAB-3413)', () => {
  it('passes team type, posted within and a full pay filter to the API', () => {
    expect(pick('teamType=portfolio&windowDays=30&payMin=150000&payCurrency=USD&payPeriod=year')).toBe(
      'teamType=portfolio&windowDays=30&payMin=150000&payCurrency=USD&payPeriod=year',
    );
    expect(pick('teamType=network')).toBe('teamType=network');
  });

  it('drops invalid values instead of sending a request the API refuses', () => {
    expect(pick('teamType=foo&windowDays=5')).toBe('');
    expect(pick('windowDays=abc')).toBe('');
    expect(pick('payMin=-1&payCurrency=USD&payPeriod=year')).toBe('');
    expect(pick('payMin=1.5&payCurrency=USD&payPeriod=year')).toBe('');
    expect(pick('payMin=100&payCurrency=usd&payPeriod=year')).toBe('');
    expect(pick('payMin=100&payCurrency=USD&payPeriod=week')).toBe('');
  });

  it('sends pay as all three params or none', () => {
    expect(pick('payMin=150000&payPeriod=year')).toBe('');
    expect(pick('payMin=150000&payCurrency=USD')).toBe('');
    expect(pick('payCurrency=USD&payPeriod=year')).toBe('');
    expect(pick('payMin=&payCurrency=USD&payPeriod=year')).toBe('');
  });

  it('reads a pay filter only when it is complete', () => {
    expect(readPayFilter(new URLSearchParams('payMin=0&payCurrency=EUR&payPeriod=month'))).toEqual({
      payMin: '0',
      payCurrency: 'EUR',
      payPeriod: 'month',
    });
    expect(readPayFilter(new URLSearchParams('payMin=100'))).toBeNull();
  });

  it('sets the three pay params together and removes them together, keeping other params', () => {
    const base = new URLSearchParams('teamType=portfolio&payMin=1');
    const set = withPayFilter(base, { payMin: '200000', payCurrency: 'USD', payPeriod: 'year' });
    expect(set.toString()).toBe('teamType=portfolio&payMin=200000&payCurrency=USD&payPeriod=year');
    expect(withPayFilter(set, null).toString()).toBe('teamType=portfolio');
  });

  it('counts pay as one filter on the applied-filters badge', () => {
    useJobsFilterStore.setState({
      params: new URLSearchParams(
        'teamType=network&windowDays=7&payMin=100&payCurrency=USD&payPeriod=year&sort=company_az',
      ),
    });
    const { result } = renderHook(() => useJobsFilterCount());
    expect(result.current).toBe(3);
  });

  it('LAB-3838: counts filters only, not the other params of a link', () => {
    useJobsFilterStore.setState({
      params: new URLSearchParams('job=role-1&utm_source=x&utm_medium=y&ref=C&payPeriod=year&sort=company_az'),
    });
    const { result, rerender } = renderHook(() => useJobsFilterCount());
    expect(result.current).toBe(0);

    act(() => useJobsFilterStore.getState().setParam('roleCategory', 'Engineering'));
    rerender();
    expect(result.current).toBe(1);
  });

  it('tracks the new params in the URL', () => {
    expect(useJobsFilterStore.trackedParams).toEqual(
      expect.arrayContaining(['teamType', 'windowDays', 'payMin', 'payCurrency', 'payPeriod']),
    );
  });

  it('includes the new filters in the analytics filter state', () => {
    expect(
      filterStateFromURL(
        new URLSearchParams('teamType=portfolio&windowDays=90&payMin=1&payCurrency=GBP&payPeriod=hour'),
      ),
    ).toEqual({ teamType: 'portfolio', windowDays: '90', payMin: '1', payCurrency: 'GBP', payPeriod: 'hour' });
  });
});
