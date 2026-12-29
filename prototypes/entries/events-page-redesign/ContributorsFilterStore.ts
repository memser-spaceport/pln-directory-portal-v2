'use client';

import { useSyncExternalStore } from 'react';

import type { FilterState } from '@/services/filters/types';

/**
 * The Event contributors page's filter store (2026-12-14). Same mock as `eventsFilterStore` (a
 * production-shaped `FilterState` on a module-level external store, so the directory's rail
 * components work unchanged), with its own state: a role picked here must not filter the events
 * list when you go back. Multi values use eventsFilterStore's `encodeMulti` / `decodeMulti`.
 */

/** Params the rail's applied-filters badge counts. */
export const CONTRIBUTOR_PARAMS = ['search', 'role', 'focus', 'region'] as const;

export const countContributorFilters = (params: URLSearchParams) =>
  CONTRIBUTOR_PARAMS.filter((k) => params.get(k)).length;

let _params = new URLSearchParams();
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const getSnapshot = () => _params;

function setParam(key: string, value?: string) {
  const next = new URLSearchParams(_params.toString());
  if (value === undefined || value === '') next.delete(key);
  else next.set(key, value);
  _params = next;
  emit();
}

function clearParams() {
  _params = new URLSearchParams();
  emit();
}

function setAllParams(p: URLSearchParams) {
  _params = new URLSearchParams(p.toString());
  emit();
}

/** Compatible with `() => FilterState` and the `store(selector)` form. */
export function useContributorsFilterStore<T = FilterState>(selector?: (s: FilterState) => T): T {
  const params = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const state: FilterState = { params, setParam, clearParams, setAllParams, _clearImmediate: false };
  return selector ? selector(state) : (state as unknown as T);
}
