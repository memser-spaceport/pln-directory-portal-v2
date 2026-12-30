import type { StoreApi } from 'zustand';

import { type ActiveFilter, clearActiveFilters, removeActiveFilter } from './activeFilters';
import type { FilterState } from './types';

interface Input {
  store: Pick<StoreApi<FilterState>, 'getState'>;
  filters: ActiveFilter[];
  /** Every param that filters. Clear takes the ones that change nothing now, too: one could start to. */
  filterParams: string[];
  /** The page's own rules for params that go together. */
  normalize?: (params: URLSearchParams) => URLSearchParams;
  onChange: (params: URLSearchParams) => void;
}

/** Removing one filter and clearing all, for a page whose filters live in a filter store. The URL is written at once. */
export function createFilterActions(input: Input) {
  const { store, filters, filterParams, normalize = (params) => params, onChange } = input;

  // From the store's params, not this render's: two quick presses must both hold.
  const change = (toNext: (params: URLSearchParams) => URLSearchParams) => {
    const { params, setAllParams } = store.getState();
    const next = normalize(toNext(params));
    setAllParams(next, { isImmediate: true });
    onChange(next);
  };

  return {
    remove: (filter: ActiveFilter) => change((params) => removeActiveFilter(params, filter)),
    /** Keeps what does not filter: the sort, the view, the Following tab. */
    clear: () =>
      change((params) => {
        const next = clearActiveFilters(params, filters);
        filterParams.forEach((param) => next.delete(param));
        return next;
      }),
  };
}
