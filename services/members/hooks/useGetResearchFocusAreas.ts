import qs from 'qs';
import { useQuery } from '@tanstack/react-query';

import { FilterOption } from '@/services/filters/commonTypes';
import { OFFICE_HOURS_FILTER_PARAM_KEY, TOPICS_FILTER_PARAM_KEY } from '@/app/constants/filters';
import { URL_QUERY_VALUE_SEPARATOR } from '@/utils/constants';
import { MEMBERS_SEARCH_QS_OPTIONS, MembersQueryKeys } from '@/services/members/constants';
import { customFetch } from '@/utils/fetch-wrapper';
import { hasSession } from '@/utils/third-party.helper';
import { useFilterStore } from '@/services/members/store';

/** The Research team focus areas that have researchers for this viewer under the rail's other filters. */
export function useGetResearchFocusAreas() {
  const { params } = useFilterStore();
  const query = toFacetQuery(params);

  return useQuery<FilterOption[]>({
    queryKey: [MembersQueryKeys.GET_RESEARCH_FOCUS_AREAS, query, hasSession()],
    queryFn: () => fetchResearchFocusAreas(query),
    staleTime: 1000 * 60 * 5,
  });
}

// The list adds `hasOfficeHours` whenever topics are set (members `@content` page), so the counts do too.
function toFacetQuery(params: URLSearchParams): string {
  const topics = params.get(TOPICS_FILTER_PARAM_KEY)?.split(URL_QUERY_VALUE_SEPARATOR);

  return qs.stringify(
    {
      search: params.get('search') || undefined,
      topics,
      [OFFICE_HOURS_FILTER_PARAM_KEY]: topics ? 'true' : undefined,
    },
    MEMBERS_SEARCH_QS_OPTIONS,
  );
}

// With no session it sends no token: `customFetch` with a token signs out a viewer without one.
async function fetchResearchFocusAreas(query: string): Promise<FilterOption[]> {
  const res = await customFetch(
    `${process.env.DIRECTORY_API_URL}/v1/members-search/research-focus-areas?${query}`,
    {},
    hasSession(),
  );

  if (!res?.ok) {
    throw new Error('Failed to fetch research focus areas');
  }

  const data: { items: { title: string; count: number }[] } = await res.json();

  return data.items.map((item) => ({ value: item.title, label: item.title, count: item.count }));
}
