import { useMemo } from 'react';
import type { IJobAlert, IJobAlertFilterState, IJobAlertsListResponse } from '@/types/job-alerts.types';
import {
  filterStateToHashKey,
  filterStateToURLSearchParams,
  jobAlertFilterStateFromURL,
} from '@/utils/job-alerts.utils';
import { useJobAlerts } from './useJobAlerts';

interface JobAlertMatch {
  userAlert: IJobAlert | null;
  filtersMatchAlert: boolean;
}

/**
 * The filters as the board's address holds them. Remote is one value there and two work modes in an alert, so an alert
 * with only one of the two never equals what is read back from the address it opens.
 */
const addressKey = (state: IJobAlertFilterState) =>
  filterStateToHashKey(jobAlertFilterStateFromURL(filterStateToURLSearchParams(state)));

export function useJobAlertMatch(
  filterState: IJobAlertFilterState,
  isLoggedIn: boolean,
  serverAlerts?: IJobAlertsListResponse,
): JobAlertMatch {
  const { data } = useJobAlerts(isLoggedIn, serverAlerts);
  const userAlert = data?.items?.[0] ?? null;
  return useMemo(() => {
    if (!userAlert) return { userAlert: null, filtersMatchAlert: false };
    const filtersMatchAlert = addressKey(userAlert.filterState) === addressKey(filterState);
    return { userAlert, filtersMatchAlert };
  }, [userAlert, filterState]);
}
