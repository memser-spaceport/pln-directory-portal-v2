import { useProjectAnalytics } from '@/analytics/project.analytics';
import useUpdateQueryParams from '@/hooks/useUpdateQueryParams';
import { useRequestedSearchParams } from '@/services/filters/listUrlRequest';
import type { IUserInfo } from '@/types/shared.types';
import { getAnalyticsUserInfo, triggerLoader } from '@/utils/common.utils';
import { PAGE_ROUTES } from '@/utils/constants';
import { SORT_OPTIONS } from '@/utils/projects.utils';

import { useProjectsViewType } from '../useProjectsListLoad';

interface Input {
  searchParams: Record<string, string>;
  userInfo?: IUserInfo;
}

/** The sort and the Grid/List choice, for the toolbar and for the phone's title row and Filters bar. */
export function useProjectsSortAndView({ searchParams: serverSearchParams, userInfo }: Input) {
  // The URL of the pick still loading, if any, so a sort or view picked meanwhile keeps that pick (LAB-3651).
  const searchParams = useRequestedSearchParams(PAGE_ROUTES.PROJECTS, serverSearchParams);
  const { updateQueryParams } = useUpdateQueryParams();
  const analytics = useProjectAnalytics();

  const sort = searchParams.sort ?? SORT_OPTIONS.DEFAULT;
  // The view just picked, before the server's render for it (LAB-3653), so the toggle and the list switch together.
  const view = useProjectsViewType(searchParams);

  return {
    sort,
    view,
    onSortChange: (value: string) => {
      if (value === sort) return;
      triggerLoader(true);
      analytics.onSorByClicked(getAnalyticsUserInfo(userInfo), value);
      updateQueryParams('sort', value === SORT_OPTIONS.DEFAULT ? '' : value, searchParams);
    },
    onViewChange: (value: string) => {
      if (value === view) return;
      triggerLoader(true);
      analytics.onViewTypeClicked(getAnalyticsUserInfo(userInfo), value);
      updateQueryParams('viewType', value, searchParams);
    },
  };
}
