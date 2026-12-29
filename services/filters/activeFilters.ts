import { URL_QUERY_VALUE_SEPARATOR } from '@/utils/constants';

import { decodeFilterValues } from './decodeFilterValues';
import { encodeFilterValues } from './encodeFilterValues';

/** How a param joins its values: `escaped` and `raw` with "|" (only `escaped` escapes one inside a value), or commas. */
export type FilterListFormat = 'escaped' | 'raw' | 'comma';

/** One filter that narrows a list. A page describes its own from the URL params (LAB-3819). */
export interface ActiveFilter {
  id: string;
  label: string;
  /** What removing it takes out of the params: whole params, or one value of a list param. */
  removes: { params: string[] } | { param: string; value: string; format: FilterListFormat };
}

/** Params "Clear all" resets on top of the filters. Empty: sort, view and the Following tab stay. */
const ALSO_CLEARED_PARAMS: string[] = [];

/** The params without this filter, in one step, so the list is asked for once. */
export function removeActiveFilter(params: URLSearchParams, filter: ActiveFilter): URLSearchParams {
  const next = new URLSearchParams(params);
  const { removes } = filter;

  if ('params' in removes) {
    removes.params.forEach((param) => next.delete(param));
    return next;
  }

  const { param, value, format } = removes;
  const rest = splitFilterValues(next.get(param), format).filter((item) => item !== value);
  if (rest.length) {
    next.set(param, joinFilterValues(rest, format));
  } else {
    next.delete(param);
  }

  return next;
}

/** The params without any of these filters. Whatever is not a filter stays. */
export function clearActiveFilters(params: URLSearchParams, filters: ActiveFilter[]): URLSearchParams {
  const next = filters.reduce(removeActiveFilter, new URLSearchParams(params));
  ALSO_CLEARED_PARAMS.forEach((param) => next.delete(param));

  return next;
}

/** The number for "Filters (n)": one per value, so it equals the number of chips. */
export function countActiveFilters(filters: ActiveFilter[]): number {
  return filters.length;
}

/** Whether a param is set: a toggle written as 'false' is off. */
export function isFilterSet(params: URLSearchParams, param: string): boolean {
  const value = params.get(param)?.trim();

  return !!value && value !== 'false';
}

/** One filter for a param that is on or off, or holds one value. `params` lists all it takes out, when more than itself. */
export function paramFilter(param: string, label: string, params: string[] = [param]): ActiveFilter {
  return { id: param, label, removes: { params } };
}

interface ListFiltersInput {
  params: URLSearchParams;
  param: string;
  format?: FilterListFormat;
  /** The only values the API applies, when it ignores others. */
  known?: string[];
  getLabel?: (value: string) => string;
}

/** One filter for each value of a list param. */
export function listFilters(input: ListFiltersInput): ActiveFilter[] {
  const { params, param, format = 'escaped', known, getLabel = (value) => value } = input;
  const values = [...new Set(splitFilterValues(params.get(param), format))];

  return values
    .filter((value) => !known || known.includes(value))
    .map((value) => ({
      id: `${param}:${value}`,
      label: getLabel(value),
      removes: { param, value, format },
    }));
}

/** The search text, in quotes. */
export function searchFilter(params: URLSearchParams, param: string): ActiveFilter[] {
  const text = params.get(param)?.trim();

  return text ? [paramFilter(param, `“${text}”`)] : [];
}

interface CollectionFilterInput {
  params: URLSearchParams;
  param: string;
  /** The names of the values the API knows. It ignores any other value, so that one is no filter. */
  labels: Record<string, string>;
  /** Names the page the collection comes from, when it is another page's. */
  prefix?: string;
}

/** A named collection. */
export function collectionFilter(input: CollectionFilterInput): ActiveFilter[] {
  const { params, param, labels, prefix } = input;
  const value = params.get(param)?.trim();
  if (!value || !Object.prototype.hasOwnProperty.call(labels, value)) return [];

  return [paramFilter(param, prefix ? `${prefix}: ${labels[value]}` : labels[value])];
}

const compactDollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** Typical check size: one filter for both ends of the range. */
export function checkSizeFilter(params: URLSearchParams): ActiveFilter[] {
  const range = ['minTypicalCheckSize', 'maxTypicalCheckSize'];
  const [min, max] = range.map((param) => toDollars(params.get(param)));
  if (!min && !max) return [];

  const label = min && max ? `${min} to ${max}` : min ? `from ${min}` : `up to ${max}`;

  return [{ id: 'typicalCheckSize', label: `Check size ${label}`, removes: { params: range } }];
}

/** Empty for an end the API ignores: zero, or not a number. */
function toDollars(raw: string | null): string {
  const amount = Number(raw);

  return amount > 0 ? compactDollars.format(amount) : '';
}

function splitFilterValues(raw: string | null, format: FilterListFormat): string[] {
  if (format === 'escaped') return decodeFilterValues(raw);
  const separator = format === 'comma' ? ',' : URL_QUERY_VALUE_SEPARATOR;

  return (raw ?? '')
    .split(separator)
    .map((value) => value.trim())
    .filter(Boolean);
}

function joinFilterValues(values: string[], format: FilterListFormat): string {
  if (format === 'escaped') return encodeFilterValues(values);

  return values.join(format === 'comma' ? ',' : URL_QUERY_VALUE_SEPARATOR);
}
