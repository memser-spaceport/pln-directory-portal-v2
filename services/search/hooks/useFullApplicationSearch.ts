import { useQuery } from '@tanstack/react-query';
import { SearchQueryKeys } from '@/services/search/constants';
import { SearchResult } from '@/services/search/types';
import { getCookiesFromClient } from '@/utils/third-party.helper';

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

export function useFullApplicationSearch(searchTerm: string) {
  return useQuery({
    queryKey: [SearchQueryKeys.GET_FULL_APPLICATION_SEARCH_RESULTS, searchTerm],
    // The signal stops the download for a text that the person has already typed past.
    queryFn: ({ signal }) => fetcher(searchTerm, signal),
    enabled: Boolean(searchTerm),
  });
}
