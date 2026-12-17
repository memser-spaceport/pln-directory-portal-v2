import { URL_QUERY_VALUE_SEPARATOR } from '@/utils/constants';
import { FILTER_VALUE_SEPARATOR, FILTER_VALUE_SEPARATOR_ENCODED } from '@/constants/filters';

import { SAVED_PARAM } from './savedParam';

/* Not in the 'use client' hooks module, so the board's server page can pick the same params the browser does
   (LAB-2888): a server component can't call a function exported from a client module. */
const SINGLE_VALUE_KEYS = ['q', 'sort', SAVED_PARAM] as const;
const MULTI_VALUE_KEYS = ['roleCategory', 'seniority', 'focus', 'location', 'workplaceType'] as const;

export const TEAM_TYPE_PARAM = 'teamType';
export const JOB_TEAM_TYPES = ['portfolio', 'network'] as const;
export type JobTeamType = (typeof JOB_TEAM_TYPES)[number];

export const WINDOW_DAYS_PARAM = 'windowDays';
export const POSTED_WITHIN_DAYS = [7, 30, 90] as const;

/** The pay filter's three params. The API answers 400 to a partial set, so they are set and removed together. */
export const PAY_MIN_PARAM = 'payMin';
export const PAY_CURRENCY_PARAM = 'payCurrency';
export const PAY_PERIOD_PARAM = 'payPeriod';
export const PAY_FILTER_PARAMS = [PAY_MIN_PARAM, PAY_CURRENCY_PARAM, PAY_PERIOD_PARAM] as const;
export const PAY_PERIODS = ['year', 'month', 'hour'] as const;

export interface PayFilter {
  payMin: string;
  payCurrency: string;
  payPeriod: string;
}

const isTeamType = (v: string | null): v is JobTeamType => JOB_TEAM_TYPES.includes(v as JobTeamType);
const isWindowDays = (v: string | null) => POSTED_WITHIN_DAYS.some((d) => String(d) === v);

/** The pay filter in `params`, or null unless all three params are present and valid. */
export const readPayFilter = (params: URLSearchParams): PayFilter | null => {
  const payMin = params.get(PAY_MIN_PARAM) ?? '';
  const payCurrency = params.get(PAY_CURRENCY_PARAM) ?? '';
  const payPeriod = params.get(PAY_PERIOD_PARAM) ?? '';
  if (!/^\d+$/.test(payMin) || !/^[A-Z]{3}$/.test(payCurrency)) return null;
  if (!PAY_PERIODS.includes(payPeriod as (typeof PAY_PERIODS)[number])) return null;
  return { payMin, payCurrency, payPeriod };
};

/** A copy of `params` with the pay filter set to `pay`, or with all three params removed when `pay` is null. */
export const withPayFilter = (params: URLSearchParams, pay: PayFilter | null): URLSearchParams => {
  const next = new URLSearchParams(params);
  for (const key of PAY_FILTER_PARAMS) next.delete(key);
  if (pay) {
    next.set(PAY_MIN_PARAM, pay.payMin);
    next.set(PAY_CURRENCY_PARAM, pay.payCurrency);
    next.set(PAY_PERIOD_PARAM, pay.payPeriod);
  }
  return next;
};

export const pickJobsParams = (searchParams: URLSearchParams): URLSearchParams => {
  const picked = new URLSearchParams();
  for (const key of SINGLE_VALUE_KEYS) {
    const value = searchParams.get(key);
    if (value) picked.set(key, value);
  }
  for (const key of MULTI_VALUE_KEYS) {
    const parts: string[] = [];
    for (const raw of searchParams.getAll(key)) {
      if (raw) parts.push(...raw.split(URL_QUERY_VALUE_SEPARATOR).filter(Boolean));
    }
    for (const v of [...new Set(parts)]) {
      picked.append(key, v.replaceAll(FILTER_VALUE_SEPARATOR_ENCODED, FILTER_VALUE_SEPARATOR));
    }
  }
  /* Invalid or partial values are dropped, not passed on: the API answers them with 400,
     which would put the whole board on its error state for a hand-edited or stale link. */
  const teamType = searchParams.get(TEAM_TYPE_PARAM);
  if (isTeamType(teamType)) picked.set(TEAM_TYPE_PARAM, teamType);
  const windowDays = searchParams.get(WINDOW_DAYS_PARAM);
  if (isWindowDays(windowDays)) picked.set(WINDOW_DAYS_PARAM, windowDays as string);
  const pay = readPayFilter(searchParams);
  if (pay) {
    picked.set(PAY_MIN_PARAM, pay.payMin);
    picked.set(PAY_CURRENCY_PARAM, pay.payCurrency);
    picked.set(PAY_PERIOD_PARAM, pay.payPeriod);
  }
  return picked;
};
