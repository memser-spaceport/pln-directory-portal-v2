import { useCallback, useEffect, useRef } from 'react';

import { useUnifiedSearchAnalytics } from '@/analytics/unified-search.analytics';

/** Same rule as the API's email lookup: the trimmed text has an "@" and at least 3 characters. */
export function isEmailQuery(searchTerm: string): boolean {
  const trimmed = (searchTerm ?? '').trim();
  return trimmed.length >= 3 && trimmed.includes('@');
}

let lastEmailQueryTracked: string | null = null;

/**
 * Sends the search events for a text nobody has typed on for `SETTLED_SEARCH_DELAY_MS`. Not from the request:
 * that runs sooner, also for parts of words, and again on retries and refetches. The returned function is stable.
 */
export function useTrackSettledSearch() {
  const analytics = useUnifiedSearchAnalytics();
  const analyticsRef = useRef(analytics);
  useEffect(() => {
    analyticsRef.current = analytics;
  });

  return useCallback((searchTerm: string) => {
    if (!searchTerm) return;

    analyticsRef.current.onFullSearch(searchTerm);
    // The same email found again, for example after Back, is not a new email search.
    if (isEmailQuery(searchTerm) && lastEmailQueryTracked !== searchTerm) {
      lastEmailQueryTracked = searchTerm;
      analyticsRef.current.onEmailQuerySubmitted();
    }
  }, []);
}
