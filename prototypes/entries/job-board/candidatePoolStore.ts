'use client';

import { useSyncExternalStore } from 'react';
import type { FilterState } from '@/services/filters/types';

/**
 * The Candidates tab's own filter store — `mockJobsFilterStore`, a second
 * instance. Two tabs, two rails: a separate store means Clear All on one
 * leaves the other as the person left it, and production's rail components
 * (`GenericCheckboxList`, `FiltersSidePanel`) take it unchanged.
 *
 * Keys: `q` (search), `status` and `country` (multi, `|`-joined, as the
 * checkbox list writes them), `sort`, and `open` (the candidate whose page is
 * showing).
 */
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

/** Clears the rail; the sort and the open page are not filters. */
function clearParams() {
  const next = new URLSearchParams();
  for (const key of ['sort', 'open']) {
    const v = _params.get(key);
    if (v) next.set(key, v);
  }
  _params = next;
  emit();
}

function setAllParams(p: URLSearchParams) {
  _params = new URLSearchParams(p.toString());
  emit();
}

export function useCandidatePoolStore<T = FilterState>(selector?: (s: FilterState) => T): T {
  const params = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const state: FilterState = { params, setParam, clearParams, setAllParams, _clearImmediate: false };
  return selector ? selector(state) : (state as unknown as T);
}
