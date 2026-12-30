import { useMemo } from 'react';
import { useRouter } from 'next/navigation';

import { useProjectAnalytics } from '@/analytics/project.analytics';
import { type ActiveFilter, removeActiveFilter } from '@/services/filters/activeFilters';
import { getRequestedSearch, requestListUrl, useRequestedSearchParams } from '@/services/filters/listUrlRequest';
import type { IUserInfo } from '@/types/shared.types';
import { getAnalyticsUserInfo, triggerLoader } from '@/utils/common.utils';
import { PAGE_ROUTES } from '@/utils/constants';

import { PROJECT_FILTER_PARAMS } from '../constants';
import { getActiveProjectFilters } from '../utils/getActiveProjectFilters';

type ListSearchParams = Record<string, string | string[] | undefined>;

interface Input {
  /** The URL params the server rendered the page for. */
  searchParams: ListSearchParams;
  /** The team of `team` in those params, to name its filter. */
  team?: { uid: string; name: string };
  userInfo?: IUserInfo;
}

/**
 * The filters that narrow the projects list: the chips, the badges and every Clear read this one list. They are those
 * of the URL just asked for, before its list arrives. Each change is one push.
 */
export function useActiveProjectFilters(input: Input) {
  const { searchParams, team, userInfo } = input;

  const router = useRouter();
  const analytics = useProjectAnalytics();
  const requestedParams = useRequestedSearchParams(PAGE_ROUTES.PROJECTS, searchParams);
  const teamName = requestedParams.team === team?.uid ? team?.name : undefined;
  const filters = useMemo(
    () => getActiveProjectFilters(toUrlParams(requestedParams), { teamName }),
    [requestedParams, teamName],
  );

  const change = (toNext: (params: URLSearchParams) => URLSearchParams): boolean => {
    // From the last pushed URL, not this render's: two quick presses must both hold.
    const current = new URLSearchParams(getRequestedSearch(PAGE_ROUTES.PROJECTS) ?? toUrlParams(searchParams));
    const search = toNext(current).toString();
    if (search === current.toString()) return false;

    triggerLoader(true);
    router.push(search ? `${PAGE_ROUTES.PROJECTS}?${search}` : PAGE_ROUTES.PROJECTS);
    requestListUrl(PAGE_ROUTES.PROJECTS, search);
    return true;
  };

  return {
    filters,
    remove: (filter: ActiveFilter) => {
      if (change((params) => removeActiveFilter(params, filter))) {
        analytics.onProjectFilterApplied(getAnalyticsUserInfo(userInfo), { removedFilter: filter.id });
      }
    },
    /** Keeps the sort and the view. */
    clear: () => {
      const isCleared = change((params) => {
        const next = new URLSearchParams(params);
        PROJECT_FILTER_PARAMS.forEach((param) => next.delete(param));
        return next;
      });
      if (isCleared) analytics.onProjectFilterCleared(getAnalyticsUserInfo(userInfo));
    },
  };
}

function toUrlParams(searchParams: ListSearchParams): URLSearchParams {
  const params = new URLSearchParams();
  Object.entries(searchParams).forEach(([key, value]) => {
    if (value !== undefined) params.set(key, String(value));
  });

  return params;
}
