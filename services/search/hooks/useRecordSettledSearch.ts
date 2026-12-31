import { useCallback, useEffect, useRef } from 'react';

import { HEADER_SEARCH_DELAY_MS, MIN_ASK_LENGTH, SETTLED_SEARCH_DELAY_MS } from '@/services/search/constants';
import { saveRecentSearch } from '@/services/search/hooks/useRecentSearch';
import { useTrackSettledSearch } from '@/services/search/hooks/useTrackSettledSearch';

/**
 * Records a settled search term, under Recent and in analytics, for the legacy header search.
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
 * key. That is too soon to record it: people stop that long inside a word. So
 * the term is recorded once nobody has typed for `SETTLED_SEARCH_DELAY_MS`. Call
 * `hold` on every key; without it the wait would run on while the person types the
 * rest of the word, as `term` only changes at their next stop. Call `recordNow` when
 * the person shows that the search is made: Enter, or a press on a result.
 *
 * A term is recorded whether or not the request behind it succeeded. That
 * differs from what `main` did — its call sat in the fetcher's ok-branch — and
 * matches the dialog: a search you ran and read is a search, and whether the
 * backend managed to answer it is a different question.
 */
export function useRecordSettledSearch(term: string) {
  const trackSettledSearch = useTrackSettledSearch();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Every text recorded since the field was cleared, so that each counts once: a press can come from an older text.
  const recorded = useRef(new Set<string>());

  const recordNow = useCallback(
    (text: string) => {
      // A press on a kept row records an older text; the newer one keeps its wait.
      if (text === term) clearTimeout(timer.current);
      if (!text || recorded.current.has(text)) return;

      recorded.current.add(text);
      const settled = text.trim();
      if (settled.length >= MIN_ASK_LENGTH) saveRecentSearch(settled);
      trackSettledSearch(text);
    },
    [term, trackSettledSearch],
  );

  const recordAfter = useCallback(
    (delay: number) => {
      clearTimeout(timer.current);
      if (term) timer.current = setTimeout(() => recordNow(term), delay);
    },
    [term, recordNow],
  );

  useEffect(() => {
    if (!term) recorded.current.clear();
    recordAfter(SETTLED_SEARCH_DELAY_MS - HEADER_SEARCH_DELAY_MS);
  }, [term, recordAfter]);

  const hold = useCallback(() => recordAfter(SETTLED_SEARCH_DELAY_MS), [recordAfter]);

  return { hold, recordNow };
}
