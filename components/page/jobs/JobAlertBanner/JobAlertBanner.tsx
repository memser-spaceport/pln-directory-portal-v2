'use client';

import { useEffect } from 'react';
import { toast } from '@/components/core/ToastContainer';
import { useJobsAnalytics } from '@/analytics/jobs.analytics';
import { useCreateJobAlert } from '@/services/job-alerts/hooks/useCreateJobAlert';
import { useUpdateJobAlert } from '@/services/job-alerts/hooks/useUpdateJobAlert';
import { useJobAlertMatch } from '@/services/job-alerts/hooks/useJobAlertMatch';
import { PENDING_SAVE_STORAGE_KEY } from '@/services/job-alerts/constants';
import type { IJobAlertFilterState, IJobAlertsListResponse } from '@/types/job-alerts.types';
import { hasActiveFilters } from '@/utils/job-alerts.utils';
import { Button } from '@/components/common/Button';
import { ArrowUpRightIcon } from '@/components/icons/ArrowUpRightIcon';
import { JobAlertShell } from '../JobAlertShell';
import s from './JobAlertBanner.module.scss';
import { useLoginRedirect } from '@/components/core/login/utils';

interface JobAlertBannerProps {
  filterState: IJobAlertFilterState;
  resultCount: number;
  isLoggedIn: boolean;
  /** The member's alerts as the server read them, until the browser has its own (LAB-3835). */
  serverAlerts?: IJobAlertsListResponse;
}

export function JobAlertBanner({ filterState, resultCount, isLoggedIn, serverAlerts }: JobAlertBannerProps) {
  const goToLogin = useLoginRedirect();
  const analytics = useJobsAnalytics();
  const createMutation = useCreateJobAlert();
  const updateMutation = useUpdateJobAlert();
  const { userAlert, filtersMatchAlert } = useJobAlertMatch(filterState, isLoggedIn, serverAlerts);
  const isActive = hasActiveFilters(filterState);

  useEffect(() => {
    if (!isActive) return;
    analytics.onJobAlertCtaViewed({
      cta_variant: 'banner',
      filter_state: filterState as unknown as Record<string, unknown>,
      result_count: resultCount,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, filterState]);

  if (!isActive) return null;
  if (userAlert && filtersMatchAlert) return null;

  if (userAlert && !filtersMatchAlert) {
    const handleUpdate = async () => {
      analytics.onJobAlertCtaClicked({
        cta_variant: 'banner',
        filter_state: filterState as unknown as Record<string, unknown>,
      });
      try {
        const updated = await updateMutation.mutateAsync({ uid: userAlert.uid, payload: { filterState } });
        analytics.onJobAlertUpdated({
          alert_id: updated.uid,
          filter_state: filterState as unknown as Record<string, unknown>,
        });
        toast.success('Job alert updated.');
      } catch (err) {
        toast.error((err as Error).message);
      }
    };

    return (
      <JobAlertShell>
        <div className={s.body}>
          <div className={s.copy}>
            <p className={s.title}>These filters differ from your job alert.</p>
            <p className={s.subtitle}>Update it to receive emails for the new filter combo.</p>
          </div>
        </div>
        <div className={s.actions}>
          <Button
            size="m"
            style="border"
            variant="primary"
            type="button"
            onClick={handleUpdate}
            disabled={updateMutation.isPending}
            className={s.alertBtn}
          >
            {updateMutation.isPending ? (
              'Updating…'
            ) : (
              <>
                <span>Update job alert</span>
                <ArrowUpRightIcon />
              </>
            )}
          </Button>
        </div>
      </JobAlertShell>
    );
  }

  const handleSet = async () => {
    analytics.onJobAlertCtaClicked({
      cta_variant: 'banner',
      filter_state: filterState as unknown as Record<string, unknown>,
    });

    if (!isLoggedIn) {
      try {
        window.sessionStorage.setItem(PENDING_SAVE_STORAGE_KEY, JSON.stringify(filterState));
      } catch {
        // sessionStorage unavailable — fall through
      }
      goToLogin();
      return;
    }

    const result = await createMutation.mutateAsync({ filterState });
    if (result.ok) {
      toast.success("Job alert set. We'll email you when new roles match.");
      analytics.onJobAlertSet({
        alert_id: result.alert.uid,
        filter_state: filterState as unknown as Record<string, unknown>,
        auth_required: false,
      });
    } else if ('conflict' in result && result.conflict) {
      analytics.onJobAlertConflict({ existing_alert_id: result.conflict.existingAlertUid });
      toast.error(result.conflict.message);
    } else if ('error' in result && result.error) {
      toast.error(result.error);
    }
  };

  return (
    <JobAlertShell>
      <div className={s.body}>
        <div className={s.copy}>
          <p className={s.title}>Get an email when new roles match these filters.</p>
          <p className={s.subtitle}>We&apos;ll send a weekly digest, only when there are new matches.</p>
        </div>
      </div>
      <div className={s.actions}>
        <Button size="m" type="button" onClick={handleSet} disabled={createMutation.isPending}>
          {createMutation.isPending ? 'Setting…' : 'Set job alert'}
        </Button>
      </div>
    </JobAlertShell>
  );
}
