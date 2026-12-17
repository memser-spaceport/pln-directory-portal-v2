'use client';

import { useState } from 'react';

import { useJobsAnalytics } from '@/analytics/jobs.analytics';
import { FilterSelect } from '@/components/common/filters/FilterSelect';
import type { Option } from '@/components/form/FormSelect/types';
import { useInfiniteJobsList } from '@/services/jobs/hooks/useJobsQueries';
import { type PayFilter as PayFilterValue, readPayFilter, withPayFilter } from '@/services/jobs/jobsParams';
import { useJobsFilterStore } from '@/services/jobs/store';
import { filterStateFromURL, payPeriodFilterLabel } from '@/utils/jobs.utils';

import s from './PayFilter.module.scss';

interface PayFilterProps {
  /** Currencies of roles with public pay, most common first. The first is the default. */
  currencies: string[];
  /** Pay periods of roles with public pay, most common first. The first is the default. */
  periods: string[];
}

const withCurrent = (values: string[], current: string) =>
  current && !values.includes(current) ? [current, ...values] : values;

const samePay = (a: PayFilterValue | null, b: PayFilterValue | null) =>
  a?.payMin === b?.payMin && a?.payCurrency === b?.payCurrency && a?.payPeriod === b?.payPeriod;

/**
 * Minimum pay: an amount with a currency and a period. The three URL params are set together when an
 * amount is entered and removed together when it is cleared, because the API refuses a partial set.
 */
export function PayFilter({ currencies, periods }: PayFilterProps) {
  const { params, setAllParams } = useJobsFilterStore();
  const { totalRoles } = useInfiniteJobsList();
  const analytics = useJobsAnalytics();

  const active = readPayFilter(params);

  /* The URL wins, so Clear All, back and forward, and a shared link all show here. A typed amount is a draft
     until it is applied; a currency or period picked with no amount waits for one. The facets' first values
     are the defaults. */
  const [amountDraft, setAmountDraft] = useState<string | null>(null);
  const [currencyChoice, setCurrencyChoice] = useState<string | null>(null);
  const [periodChoice, setPeriodChoice] = useState<string | null>(null);
  const amount = amountDraft ?? active?.payMin ?? '';
  const currency = active?.payCurrency ?? currencyChoice ?? currencies[0] ?? '';
  const period = active?.payPeriod ?? periodChoice ?? periods[0] ?? '';

  const apply = (next: { amount: string; currency: string; period: string }) => {
    const pay =
      next.amount && next.currency && next.period
        ? { payMin: next.amount, payCurrency: next.currency, payPeriod: next.period }
        : null;
    setAmountDraft(null);
    if (samePay(pay, active)) return;

    const nextParams = withPayFilter(params, pay);
    setAllParams(nextParams);
    analytics.onJobsFiltersApplied({
      filter_type: 'pay',
      filter_value: pay,
      result_count: totalRoles,
      filter_state: filterStateFromURL(nextParams),
    });
  };

  const currencyOptions: Option[] = withCurrent(currencies, currency).map((c) => ({ label: c, value: c }));
  const periodOptions: Option[] = withCurrent(periods, period).map((p) => ({
    label: payPeriodFilterLabel(p),
    value: p,
  }));

  return (
    <div className={s.root}>
      <input
        className={s.amount}
        type="text"
        inputMode="numeric"
        aria-label="Minimum pay"
        placeholder="Minimum, e.g. 150000"
        value={amount}
        onChange={(e) => setAmountDraft(e.target.value.replace(/\D/g, ''))}
        onBlur={() => apply({ amount, currency, period })}
        onKeyDown={(e) => {
          if (e.key === 'Enter') apply({ amount, currency, period });
        }}
      />
      <div className={s.selects}>
        <FilterSelect
          aria-label="Pay currency"
          options={currencyOptions}
          value={currencyOptions.find((o) => o.value === currency) ?? null}
          onChange={(o) => {
            const next = o?.value ?? currency;
            setCurrencyChoice(next);
            apply({ amount, currency: next, period });
          }}
        />
        <FilterSelect
          aria-label="Pay period"
          options={periodOptions}
          value={periodOptions.find((o) => o.value === period) ?? null}
          onChange={(o) => {
            const next = o?.value ?? period;
            setPeriodChoice(next);
            apply({ amount, currency, period: next });
          }}
        />
      </div>
    </div>
  );
}
