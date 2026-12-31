import { useQuery } from '@tanstack/react-query';
import { listJobAlerts } from '@/services/job-alerts/job-alerts.service';
import { JobAlertsQueryKey } from '@/services/job-alerts/constants';
import type { IJobAlertsListResponse } from '@/types/job-alerts.types';

/**
 * @param serverAlerts The member's alerts as the server read them, shown until the browser has its own. Placeholder,
 *   never `initialData`: that is written to the query cache, and on the server every request shares one.
 */
export function useJobAlerts(enabled = true, serverAlerts?: IJobAlertsListResponse) {
  return useQuery({
    queryKey: [JobAlertsQueryKey.List],
    queryFn: () => listJobAlerts(),
    enabled,
    staleTime: 30_000,
    placeholderData: serverAlerts,
  });
}
