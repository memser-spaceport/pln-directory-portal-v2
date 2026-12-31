import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { SearchQueryKeys } from '@/services/search/constants';
import { SearchResult } from '@/services/search/types';
import { getCookiesFromClient } from '@/utils/third-party.helper';
import { isEmailQuery } from '@/services/search/hooks/useTrackSettledSearch';

/** `q` is URL-encoded, so "+" in an email address is not read as a space. */
export function getFullSearchUrl(searchTerm: string): string {
  return `${process.env.DIRECTORY_API_URL}/v1/global-search/all?q=${encodeURIComponent(searchTerm)}`;
}

async function fetcher(searchTerm: string, signal?: AbortSignal) {
  const { authToken } = getCookiesFromClient();
  const response = await fetch(getFullSearchUrl(searchTerm), {
    method: 'GET',
    signal,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  });

  /* A non-ok response used to fall out of here as `undefined`, which React
     Query records as a *success with no data* — so a 500 rendered as
     "No results for ..." and nothing anywhere said the search had failed. */
  if (!response.ok) {
    throw new Error(`Search failed with status ${response.status}`);
  }

  return (await response.json()) as SearchResult;
}

interface ShownResults {
  term: string;
  data: SearchResult;
}

const hasRows = (data: SearchResult) => Object.values(data).some((rows) => rows?.length > 0);

/**
 * The results for `searchTerm`. While they load, `data` stays the results of the text before it, so that the list does
 * not blink on every slow key; `shownTerm` says whose results they are. They go when the field is cleared, when the
 * request fails, around an email search, and when they had no rows ("No results" would be a claim about the new text).
 */
export function useFullApplicationSearch(searchTerm: string) {
  const { data, isLoading, isError, failureCount } = useQuery({
    queryKey: [SearchQueryKeys.GET_FULL_APPLICATION_SEARCH_RESULTS, searchTerm],
    // The signal stops the download for a text that the person has already typed past.
    queryFn: ({ signal }) => fetcher(searchTerm, signal),
    enabled: Boolean(searchTerm),
  });

  const [shown, setShown] = useState<ShownResults | null>(null);
  let next = shown;
  if (!searchTerm || isEmailQuery(searchTerm)) next = null;
  else if (data) next = data === shown?.data && searchTerm === shown.term ? shown : { term: searchTerm, data };
  else if (failureCount > 0) next = null;
  if (next !== shown) setShown(next);

  const kept = !data && next && hasRows(next.data) ? next : null;

  return {
    data: data ?? kept?.data,
    shownTerm: kept?.term ?? searchTerm,
    isLoading: isLoading && !kept,
    isError,
  };
}
