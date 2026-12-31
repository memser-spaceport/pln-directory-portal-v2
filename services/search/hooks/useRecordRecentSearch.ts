import { useCallback, useEffect, useRef } from 'react';

import { HEADER_SEARCH_DELAY_MS, MIN_ASK_LENGTH, RECENT_SEARCH_DELAY_MS } from '@/services/search/constants';
import { saveRecentSearch } from '@/services/search/hooks/useRecentSearch';

/**
 * Records a settled search term under Recent, for the legacy header search.
 *
 * DELETE WITH: the legacy header search (`LegacyApplicationSearch`). The dialog
 * does this inline, on its own debounced term — it does not use this hook.
 *
 * The legacy UI used to get this for free: `useFullApplicationSearch` called
 * `saveRecentSearch` inside its fetcher. That call was removed when the two
 * searches started sharing the hook, and rightly so — saving from inside a
 * query is what filled the three-item list with the prefix ladder of a single
 * query (`f`, `fi`, `fil`, `file`), the bug #3015 fixed. So the legacy UI now
 * asks for it explicitly instead of inheriting it from a shared fetcher.
 *
 * `term` is the text the search runs for, `HEADER_SEARCH_DELAY_MS` after the last
 * key. That is too soon to remember it: people stop that long inside a word. So
 * the term is saved once nobody has typed for `RECENT_SEARCH_DELAY_MS`. Call the
 * returned function on every key; without it the wait would run on while the
 * person types the rest of the word, as `term` only changes at their next stop.
 *
 * A term is recorded whether or not the request behind it succeeded. That
 * differs from what `main` did — its call sat in the fetcher's ok-branch — and
 * matches the dialog: a search you ran and read is a search, and whether the
 * backend managed to answer it is a different question.
 */
export function useRecordRecentSearch(term: string) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const saveAfter = useCallback(
    (delay: number) => {
      const settled = term.trim();
      clearTimeout(timer.current);

      if (settled.length >= MIN_ASK_LENGTH) {
        timer.current = setTimeout(() => saveRecentSearch(settled), delay);
      }
    },
    [term],
  );

  useEffect(() => {
    saveAfter(RECENT_SEARCH_DELAY_MS - HEADER_SEARCH_DELAY_MS);
  }, [saveAfter]);

  return useCallback(() => saveAfter(RECENT_SEARCH_DELAY_MS), [saveAfter]);
}
