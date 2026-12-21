'use client';

import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';

import type { IUserInfo } from '@/types/shared.types';
import type { IJobTeamGroup } from '@/types/jobs.types';
import { useJobsAnalytics, type JobSurface } from '@/analytics/jobs.analytics';
import {
  APPLY_SIGN_IN_PARAM,
  APPLY_SIGN_UP_PARAM,
  PENDING_APPLY_PARAM,
  PENDING_INTEREST_PARAM,
  stripApplySignInMarkersFromUrl,
  stripApplySignInParamFromUrl,
  stripResumeParamsFromUrl,
} from '@/services/jobs/job-apply-resume';
import { authEvents, readInvalidEmailPayload } from '@/components/core/login/utils/authEvents';
import { jobOpeningPath } from '@/services/jobs/job-detail-link';
import { rememberReferral } from '@/services/members/referral';
import { useToggleJobInterest } from '@/services/jobs/hooks/useJobInterests';
import { JobApplyFlowController } from '@/components/page/jobs/JobApplyFlowController/JobApplyFlowController';
import type { RowApplyProps } from '@/components/page/jobs/TeamGroupCard/component/ReferRoleRow/ReferRoleRow';

import { useJobBoardViewer, type JobBoardViewerResult } from './useJobBoardViewer';
import { useJobApplyFlow, type JobDetailTarget } from './useJobApplyFlow';
import { useJobDetailDeepLink } from './useJobDetailDeepLink';

export interface JobApplySurfaceArgs {
  /**
   * The feature flag, resolved by the host. Off ⇒ zero requests, zero storage
   * touches, and `applyProps` absent, so rows render byte-identical to
   * production today. The flag itself is imported by hosts only — never by this
   * hook and never by a leaf.
   */
  enabled: boolean;
  source: JobSurface;
  isLoggedIn: boolean;
  userInfo: IUserInfo | undefined;
  /** Everything a pending `applyTo` uid can be resolved against. */
  groups: IJobTeamGroup[];
  /** True while `groups` is still arriving. Server-rendered surfaces pass `false`. */
  isLoading: boolean;
  /**
   * Keep `?job=` in sync with the reading step. The board wants this so a
   * description someone opened stays in the address bar while they browse.
   * Share/copy links point at `/jobs/openings/[uid]`. Surfaces whose share
   * links already point elsewhere pass `false`.
   */
  deepLink: boolean;
}

export interface JobApplySurface {
  viewer: JobBoardViewerResult;
  flow: ReturnType<typeof useJobApplyFlow>;
  /** Hand to every `ReferRoleRow`. `undefined` is the off switch. */
  applyProps: RowApplyProps | undefined;
  /**
   * Render once per surface, and render it **outside** whatever gate hides the
   * role list. A list that empties mid-application must not take the drawer
   * with it — on the board that is a filter change, on a team profile it is the
   * `router.refresh()` a profile save triggers from inside the drawer itself.
   */
  controller: ReactNode;
}

/**
 * Everything a surface needs to offer the in-app job flow: who is looking, the
 * flow state machine, the props its rows want, and the drawer stack.
 *
 * This exists because the row was always shared and the wiring never was. The
 * team profile rendered the board's own `ReferRoleRow` for weeks while showing
 * a different product, purely because it never passed `apply` — a drift that
 * two copies of this wiring would simply reproduce. One implementation, adopted
 * by the board, so the second surface cannot silently fall behind it.
 */
export function useJobApplySurface({
  enabled,
  source,
  isLoggedIn,
  userInfo,
  groups,
  isLoading,
  deepLink,
}: JobApplySurfaceArgs): JobApplySurface {
  const searchParams = useSearchParams();
  const analytics = useJobsAnalytics();

  useEffect(() => {
    if (source !== 'job-board') return;
    const ref = searchParams.get('ref');
    if (ref) rememberReferral(ref, 'job_share');
  }, [searchParams, source]);

  const viewer = useJobBoardViewer({ isLoggedIn, userInfo, enabled });
  const applyFlow = useJobApplyFlow({
    viewer: viewer.viewer,
    verdict: viewer.verdict,
    refreshVerdict: viewer.refreshVerdict,
    source,
  });
  /* Disabled, this is a passthrough — it returns `applyFlow` untouched rather
     than a wrapper that writes the param anyway. */
  const flow = useJobDetailDeepLink({
    enabled: enabled && deepLink,
    isLoggedIn,
    groups,
    isLoading,
    flow: applyFlow,
  });

  const applyProps: RowApplyProps | undefined = useMemo(
    () =>
      enabled && viewer.viewer !== 'rejected'
        ? {
            onApply: flow.onApply,
            memberUid: viewer.memberUid,
            /* Reading the job is step 1 of the flow, so every row that gets an
               apply slot gets `onViewJob` with it. It is the *wrapped* callback
               wherever the deep link is on. */
            onViewJob: flow.onViewJob,
          }
        : undefined,
    [enabled, viewer.viewer, viewer.memberUid, flow.onApply, flow.onViewJob],
  );

  /* Coming back from the Privy round trip: pick the application back up where
     it was interrupted. The role uid travels in the URL (see
     `job-apply-resume`) because the login path clears localStorage on its way
     through and sessionStorage did not reliably survive it.

     Gated on the viewer having actually settled — resuming against a
     half-derived state would open the drawer at someone with nothing to fill
     in — and on the list having loaded, since the uid has to be re-resolved
     against what the surface is showing now. */
  const applyResumeHandled = useRef(false);
  useEffect(() => {
    if (!enabled) return;
    if (applyResumeHandled.current) return;

    const roleUid = searchParams.get(PENDING_APPLY_PARAM);
    if (!roleUid) return;
    if (!isLoggedIn || viewer.viewer === 'resolving') return;
    if (isLoading) return;

    // Claimed before anything async runs, so a StrictMode double-invoke or a
    // re-render mid-resume can't run the flow twice. The parameter goes with
    // it: a one-time instruction must not replay on reload.
    applyResumeHandled.current = true;
    stripResumeParamsFromUrl();

    /* The team travels with it: reading is step 1 of the flow, so a resumed run
       has to be able to render the review step it may step back to. */
    let resumed: JobDetailTarget | null = null;
    for (const group of groups) {
      const role = group.roles.find((r) => r.uid === roleUid);
      if (role) {
        resumed = { role, teamId: group.team.uid, teamName: group.team.name, team: group.team };
        break;
      }
    }

    if (resumed) {
      flow.onResumeAfterSignUp(resumed);
    } else {
      /* The role closed, or the filters no longer show it. The profile is
         still the thing standing between them and applying, so the drawer
         opens without naming a role rather than resuming nothing at all. */
      flow.onUpdateProfile();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, isLoggedIn, viewer.viewer, isLoading, groups]);

  /* The other half of the round trip: someone pressed "I'm interested" with no
     account, and this is them coming back with one.

     Two things make this different from the application resume above, and both
     are on purpose.

     It records rather than merely reopens. The press was a completed intent, so
     the signal lands without a second press — and it lands VISIBLY, on the
     confirmed banner with Undo beside it, which is what makes a write triggered
     by a URL parameter honest rather than silent.

     It does not need the role to be resolvable. Only the uid is required to
     record, so a role that has since been filtered out of the list still gets
     the signal; resolving is what decides whether the drawer can also be
     reopened on it, not whether the intent survives.

     `toggleInterest` rather than the service function directly, so the write
     goes through the same optimistic patch and the same cache invalidation as a
     press, and the banner is correct the moment the drawer opens. */
  const toggleInterest = useToggleJobInterest(viewer.memberUid);
  const interestResumeHandled = useRef(false);
  useEffect(() => {
    if (!enabled) return;
    if (interestResumeHandled.current) return;

    const roleUid = searchParams.get(PENDING_INTEREST_PARAM);
    if (!roleUid) return;
    if (!isLoggedIn || viewer.viewer === 'resolving' || !viewer.memberUid) return;
    if (isLoading) return;

    interestResumeHandled.current = true;
    stripResumeParamsFromUrl();

    let resumed: JobDetailTarget | null = null;
    for (const group of groups) {
      const role = group.roles.find((r) => r.uid === roleUid);
      if (role) {
        resumed = { role, teamId: group.team.uid, teamName: group.team.name, team: group.team };
        break;
      }
    }

    /* No note on the round trip: the press that went to Privy was the bare
       button, and nothing typed survives a redirect. */
    toggleInterest.mutate({ roleUid, nextInterested: true });
    analytics.onJobInterestMarked({
      job_id: roleUid,
      team_id: resumed?.teamId ?? null,
      viewer_state: viewer.viewer,
      source,
      resumed: true,
      has_note: false,
    });

    /* Only if the application resume did not already claim the drawer. Our own
       doors never set both parameters — `pushLogin` writes one and clears the
       other — but a hand-edited URL can, and two openers racing for one drawer
       is a worse outcome than the interest simply being recorded quietly. */
    if (resumed && !applyResumeHandled.current) {
      flow.onViewJob(resumed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, isLoggedIn, viewer.viewer, viewer.memberUid, isLoading, groups]);

  // AuthBox can restore the old query once. Remove the marker again until the next sign-in.
  const markerHandled = useRef(false);
  const signInDismissed = useRef(false);
  useEffect(() => {
    if (!enabled || markerHandled.current) return;
    const uid = searchParams.get(APPLY_SIGN_UP_PARAM);
    if (
      isLoggedIn ? !uid && !searchParams.has(APPLY_SIGN_IN_PARAM) : !uid || viewer.viewer !== 'logged-out' || isLoading
    )
      return;
    markerHandled.current = true;
    stripApplySignInMarkersFromUrl();
    if (isLoggedIn || source !== 'job-board' || window.location.pathname !== jobOpeningPath(uid ?? '')) return;
    const group = groups.find((g) => g.roles.some((r) => r.uid === uid));
    const role = group?.roles.find((r) => r.uid === uid);
    if (group && role)
      flow.onResumeGuestSignUp({ role, teamId: group.team.uid, teamName: group.team.name, team: group.team });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, isLoggedIn, viewer.viewer, isLoading, groups]);
  useEffect(() => {
    if (!enabled) return;
    const dismiss = () => {
      signInDismissed.current = true;
      stripApplySignInMarkersFromUrl();
    };
    const offs = [
      authEvents.on('auth:login-error', dismiss),
      authEvents.on('auth:invalid-email', (p) => readInvalidEmailPayload(p).code !== 'email_not_found' && dismiss()),
    ];
    return () => offs.forEach((off) => off());
  }, [enabled]);
  // A member never needs the marker. A navigation that started before the strip can put it back, so strip it again.
  useEffect(() => {
    if (enabled && isLoggedIn && searchParams.has(APPLY_SIGN_IN_PARAM)) stripApplySignInParamFromUrl();
  }, [enabled, isLoggedIn, searchParams]);
  useEffect(() => {
    if (!signInDismissed.current) return;
    if (window.location.hash === '#login') signInDismissed.current = false;
    else if (searchParams.has(APPLY_SIGN_IN_PARAM)) stripApplySignInMarkersFromUrl();
  }, [searchParams]);

  const controller = enabled ? (
    <JobApplyFlowController flow={flow} viewer={viewer} isLoggedIn={isLoggedIn} userInfo={userInfo} source={source} />
  ) : null;

  return { viewer, flow, applyProps, controller };
}
