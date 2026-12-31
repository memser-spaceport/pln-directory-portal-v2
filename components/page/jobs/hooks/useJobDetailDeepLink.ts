'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'next/navigation';

import type { JobDetailTarget, useJobApplyFlow } from '@/components/page/jobs/hooks/useJobApplyFlow';
import { syncBoardTabTitle, watchBoardTabTitle } from '@/services/jobs/boardTabTitle';
import { fetchSubmissions, mergePrivateRoles } from '@/services/jobs/job-submissions';
import { fetchJobByUid } from '@/services/jobs/jobs.service';
import { useJobsAnalytics } from '@/analytics/jobs.analytics';
import {
  JOB_DETAIL_PARAM,
  JOB_SHARE_UTM_SOURCE,
  findJobInGroups,
  writeJobDetailParam,
} from '@/services/jobs/job-detail-link';
import type { IJobTeamGroup } from '@/types/jobs.types';

/**
 * The role a link names, when the board has not loaded it. A job in review is in no public read, so a signed-in
 * viewer's own review rows are checked next (LAB-3698); the API returns only the rows that viewer may see.
 */
async function findLinkedJob(jobUid: string, isLoggedIn: boolean) {
  const group = await fetchJobByUid(jobUid);
  const live = group ? findJobInGroups([group], jobUid) : null;
  if (live || !isLoggedIn) return live;
  return findJobInGroups(mergePrivateRoles([], await fetchSubmissions({ status: 'IN_REVIEW' })), jobUid);
}

function clearJobDetailParam() {
  writeJobDetailParam(null);
  syncBoardTabTitle();
}

/**
 * Keeps `?job=<uid>` in sync with the detail drawer, and opens that drawer
 * when the page is loaded (or shared) with the param already set.
 *
 * URL writes go through `replaceState` so the board does not refetch. The
 * param is present only while the *reading step* is up: stepping on to the
 * profile or the letter drops it, as does sign-up — matching the flow's "close
 * returns to the board" model rather than bouncing back into the description.
 *
 * Reading used to be a drawer of its own (`step: 'detail'`). It is step 1 of
 * `JobApplyFlowDrawer` now, so "is the description showing" is
 * `step === 'flow' && at === 'review'` rather than a step of its own, and the
 * flow's single `close` replaces `closeDetail`.
 *
 * **`enabled: false` is a true passthrough.** It used to gate only the
 * open-from-URL effect while the wrapped callbacks wrote `?job=` regardless —
 * which meant a surface that wanted the flow *without* the param (the team
 * profile, whose share links point at `/jobs`) would have stamped one on its own
 * URL anyway. Disabled, this hook now returns the flow untouched.
 */
export function useJobDetailDeepLink({
  enabled,
  isLoggedIn,
  groups,
  isLoading,
  flow,
}: {
  enabled: boolean;
  isLoggedIn: boolean;
  groups: IJobTeamGroup[];
  isLoading: boolean;
  flow: ReturnType<typeof useJobApplyFlow>;
}): ReturnType<typeof useJobApplyFlow> {
  const searchParams = useSearchParams();
  const openedFromUrl = useRef(false);
  const analytics = useJobsAnalytics();
  const { onViewJob: openDetail, close: closeFlow } = flow;

  /* A layout effect: it stops before the next page writes its own title. */
  useLayoutEffect(() => (enabled ? watchBoardTabTitle() : undefined), [enabled]);

  const onViewJob = useCallback(
    (target: JobDetailTarget) => {
      if (enabled) writeJobDetailParam(target.role.uid);
      openDetail(target);
    },
    [enabled, openDetail],
  );

  const close = useCallback(
    (opts?: { completed?: boolean }) => {
      if (enabled) clearJobDetailParam();
      closeFlow(opts);
    },
    [enabled, closeFlow],
  );

  /* The param tracks the *reading step*, not the flow.
     `detail` used to be a step of its own; it is `flow` at `at: 'review'` now,
     and the three places the flow can stand are one state rather than three. So
     the rule the original wrote — present while the description is up, dropped
     the moment Apply / sign-up / the profile takes over — becomes: present on
     review, cleared on every other step. */
  const step = flow.state.step;
  const at = flow.state.step === 'flow' ? flow.state.at : null;
  useEffect(() => {
    if (!enabled) return;
    if (step === 'idle' || (step === 'flow' && at === 'review')) return;
    clearJobDetailParam();
  }, [enabled, step, at]);

  useEffect(() => {
    if (!enabled) return;
    if (openedFromUrl.current) return;

    const jobUid = searchParams.get(JOB_DETAIL_PARAM);
    if (!jobUid) return;
    if (isLoading) return;

    const fromList = findJobInGroups(groups, jobUid);
    openedFromUrl.current = true;

    /* Before the role is resolved, so a link to a role that has since closed
       still counts as a click on the link someone sent. */
    if (searchParams.get('utm_source') === JOB_SHARE_UTM_SOURCE) {
      analytics.onJobReferShareLinkOpened({
        job_id: jobUid,
        utm_source: JOB_SHARE_UTM_SOURCE,
        utm_medium: searchParams.get('utm_medium'),
      });
    }

    if (fromList) {
      openDetail({
        role: fromList.role,
        teamId: fromList.team.uid,
        teamName: fromList.team.name,
        team: fromList.team,
      });
      return;
    }

    (async () => {
      try {
        const found = await findLinkedJob(jobUid, isLoggedIn);
        if (found) {
          openDetail({
            role: found.role,
            teamId: found.team.uid,
            teamName: found.team.name,
            team: found.team,
          });
        } else {
          clearJobDetailParam();
        }
      } catch {
        clearJobDetailParam();
      }
    })();
    // Claimed before the fetch, so a later groups change must not re-open.
  }, [enabled, isLoggedIn, isLoading, groups, searchParams, openDetail, analytics]);

  return useMemo(() => (enabled ? { ...flow, onViewJob, close } : flow), [enabled, flow, onViewJob, close]);
}
