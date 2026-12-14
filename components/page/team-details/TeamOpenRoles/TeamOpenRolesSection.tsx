'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';

import type { IJobTeamGroup } from '@/types/jobs.types';
import type { IUserInfo } from '@/types/shared.types';
import { SHOW_JOB_BOARD_APPLY, SHOW_TEAM_APPLICANTS } from '@/services/jobs/constants';
import { useApplicantCounts } from '@/services/jobs/hooks/useTeamApplicants';
import { useJobApplySurface } from '@/components/page/jobs/hooks/useJobApplySurface';
import { canReadApplicants } from '@/components/page/team-details/TeamApplicants/canReadApplicants';
import { isTeamLeaderOrAdmin } from '@/components/page/team-details/utils/isTeamLeaderOrAdmin';
import { unionViewerInfo } from '@/components/page/team-details/utils/viewerPermissions';
import { useCurrentUserStore } from '@/services/auth/store';

import { SubmitRoleModal } from '@/components/page/jobs/SubmitRoleModal/SubmitRoleModal';
import { canSeeTeamReview, mergePrivateRoles, unionSubmissions } from '@/services/jobs/job-submissions';
import { IN_REVIEW_VALUE, TEAM_JOBS_TAB_PARAM } from '@/services/jobs/reviewParam';
import { useMemberTeamUids } from '@/components/page/jobs/hooks/useMemberTeamUids';
import { useCanSubmitRole, useJobSubmissions, useReviewSubmissions } from '@/services/jobs/hooks/useJobSubmissions';
import { useSubmitJobLink } from '@/services/jobs/hooks/useSubmitJobLink';

import { RoleApplicantsLine } from './components/RoleApplicantsLine';
import { TeamOpenRoles } from './TeamOpenRoles';

interface TeamOpenRolesSectionProps {
  /** `null` when this team isn't hiring — the section stays absent, the host does not. */
  group: IJobTeamGroup | null;
  teamUid?: string;
  teamName?: string;
  isLoggedIn: boolean;
  userInfo: IUserInfo | undefined;
}

/**
 * Host for the team profile's open roles: owns the apply flow, renders the list.
 *
 * **It mounts whether or not the team has roles, and that is the whole point.**
 * The list is gated three times over — the page's `openRoles &&`, the selector's
 * team-uid check, the section's own empty guard — and step 2 of the apply drawer
 * composes the real member-profile sections, every one of which calls
 * `router.refresh()` on save. On `/teams/[id]` that re-runs the page's server
 * fetch, jobs call included. So a member editing their profile *inside the
 * drawer* can flip the gate that renders the drawer. Owning the flow above the
 * gate is what keeps a cover letter from vanishing on a successful save.
 *
 * The same placement is what lets a sign-up round trip land: the resume effect
 * has to be able to strip `?applyTo=` even when the role it named is gone.
 *
 * The board reaches the same hook from `JobsContent`; it is one pipeline with two
 * hosts, so the two surfaces cannot drift the way they did before.
 */
/**
 * The ⋯ menu is built and held back.
 *
 * `RoleOwnerMenu` collapses Refer, Share and View job into one control on a
 * lead's own rows, and it works — it is just not what this change is for, and
 * turning it on would redraw every role row on every team profile for leads and
 * admins alongside a feature about applicants.
 *
 * A constant rather than deleted code: the menu, its styles and its tests stay,
 * so turning it on is this line and nothing else. Grep `SHOW_ROLE_OWNER_MENU`.
 */
const SHOW_ROLE_OWNER_MENU = false;

/* `?jobs=in-review` is read once on the client. The server snapshot is `false`, so the server HTML is the same
   for every viewer, and the page never changes the param, so there is nothing to subscribe to. */
const subscribeToNothing = () => () => {};
const readInReviewRequest = () =>
  new URLSearchParams(window.location.search).get(TEAM_JOBS_TAB_PARAM) === IN_REVIEW_VALUE;

export function TeamOpenRolesSection({ group, teamUid, teamName, isLoggedIn, userInfo }: TeamOpenRolesSectionProps) {
  const resolvedUid = teamUid || group?.team.uid || '';
  const resolvedName = teamName || group?.team.name || 'This team';
  const submissionQuery = useJobSubmissions(isLoggedIn);
  const { canSubmit, canSeeSubmissions } = useCanSubmitRole(userInfo, isLoggedIn, resolvedUid);
  const { openSubmit } = useSubmitJobLink({
    isLoggedIn,
    user: userInfo,
    fixedTeam: resolvedUid ? { uid: resolvedUid, name: resolvedName } : null,
  });
  const hasSubmissions = (submissionQuery.data ?? []).some(
    (item) => item.teamUid === resolvedUid && item.submissionUid,
  );
  /**
   * The applicants count line, for a lead of this team (or an admin).
   *
   * The same rule the applicants page redirects on, asked here so the line and
   * the page it opens can never disagree — a line offering a page the viewer
   * gets bounced off is the specific way two copies of this would drift.
   *
   * It gates the QUERY, not just the render. Every applicants read is
   * authenticated, and `customFetch` answers a missing session by logging out
   * and reloading — so an ungated one on a team profile, which is a public
   * page, would be a reload loop for every signed-out visitor.
   *
   * The whole team goes in rather than `teamUid`: the rule excludes Protocol
   * Labs, and it reads the name as well as the uid to do that.
   */
  /**
   * The cookie AND the store, because they disagree and each is right about
   * something.
   *
   * `userInfo` arrives from the server-rendered cookie, which carries
   * `leadingTeams` but — today, for everyone — no permissions at all: the sync
   * that fills it reads an endpoint that omits `rbac`. The store is hydrated
   * from the API and has them, which is why Focus Areas offers a directory admin
   * its Edit control on this very page while this section refused them.
   *
   * See `unionViewerInfo`. Both gates below ask the same merged viewer, so the
   * count line and the ⋯ menu cannot disagree about who this is.
   */
  const { currentUser } = useCurrentUserStore();
  const viewer = useMemo(() => unionViewerInfo(userInfo, currentUser), [userInfo, currentUser]);

  const canReadApplicantCounts = canReadApplicants({
    flagOn: SHOW_TEAM_APPLICANTS,
    isLoggedIn,
    userInfo: viewer,
    team: group?.team,
  });

  /* LAB-3603 R8: who sees Open Jobs and In review. Membership is the member profile's, not the submit
     check's, so an approved Job Aspirant on the team reads its queue. The private list API still decides
     which rows come back; this only decides whether to show the control. Signed out, nothing is asked. */
  const memberTeamUids = useMemberTeamUids(isLoggedIn ? viewer?.uid : undefined);
  const canReview = isLoggedIn && canSeeTeamReview(viewer, memberTeamUids, resolvedUid);
  /* `?jobs=in-review`, the Telegram Asks link target. Read on the client only, so the server HTML stays the same
     for everyone and the param does nothing for a viewer without access. */
  const requestedInReview = useSyncExternalStore(subscribeToNothing, readInReviewRequest, () => false);
  /* LAB-3603 R8: the team's In review rows, filtered by the API with `status=IN_REVIEW` and `teamUid` before the
     page. Asked only for a viewer with the controls. Open Jobs and the other statuses keep the shared list. */
  const reviewQuery = useReviewSubmissions(isLoggedIn, { teamUid: resolvedUid, enabled: canReview });
  const merged = useMemo(() => {
    const base = group ? [group] : [];
    return mergePrivateRoles(
      base,
      unionSubmissions(submissionQuery.data ?? [], reviewQuery.data ?? []).filter(
        (item) => item.teamUid === resolvedUid,
      ),
    );
  }, [group, submissionQuery.data, reviewQuery.data, resolvedUid]);
  const visibleGroup = merged[0] ?? null;
  const groups = useMemo(() => (visibleGroup ? [visibleGroup] : []), [visibleGroup]);
  const review = useMemo(
    () =>
      canReview
        ? {
            requestedInReview,
            status: reviewQuery.isError
              ? ('error' as const)
              : reviewQuery.isSuccess
                ? ('ready' as const)
                : ('loading' as const),
          }
        : undefined,
    [canReview, requestedInReview, reviewQuery.isError, reviewQuery.isSuccess],
  );

  const ownsListings = SHOW_ROLE_OWNER_MENU && isTeamLeaderOrAdmin(viewer, resolvedUid);

  const { data: counts } = useApplicantCounts({
    teamUid: resolvedUid,
    viewerUid: viewer?.uid,
    enabled: canReadApplicantCounts,
  });

  /* `useCallback`, because `TeamOpenRoles` is memoized so that typing a cover
     letter in the apply drawer — whose state lives in this host — does not
     re-render every visible row. An inline function would hand it a new prop on
     every keystroke and undo exactly that. */
  const renderRoleFooter = useCallback(
    (roleUid: string) =>
      canReadApplicantCounts ? (
        <RoleApplicantsLine
          teamId={resolvedUid}
          roleUid={roleUid}
          count={counts?.find((count) => count.roleUid === roleUid)}
        />
      ) : null,
    [canReadApplicantCounts, resolvedUid, counts],
  );

  const surface = useJobApplySurface({
    /* The flag, and nothing else. Narrowing this to "teams that have roles" was
       tried and reverted: it makes the flow switch off at exactly the moment
       `group` goes null, which is the moment this host was hoisted above the
       gate to survive — and it strands a returning sign-up on a team whose last
       role closed, leaving `?applyTo=` in the address bar forever. It also
       bought little. `useJobBoardViewer` issues nothing at all while logged out,
       and for a member it is one `[GET_MEMBER, uid]` query the rest of the app
       already shares. */
    enabled: SHOW_JOB_BOARD_APPLY,
    source: 'team-profile',
    isLoggedIn,
    userInfo,
    groups,
    // Server-rendered: the roles arrive with the page, so there is nothing to wait for.
    isLoading: false,
    /* No `?job=` here. Share links already point at `/jobs/openings/[uid]`.
       Writing the param onto `/teams/[id]` would make the URL someone sees
       and the URL they can send disagree. */
    deepLink: false,
  });

  return (
    <>
      {(visibleGroup || canSubmit || canSeeSubmissions || canReview) && (
        <TeamOpenRoles
          group={
            visibleGroup ?? {
              team: {
                uid: resolvedUid,
                name: resolvedName,
                logoUrl: null,
                focusAreas: [],
                subFocusAreas: [],
              },
              totalRoles: 0,
              roles: [],
            }
          }
          userInfo={userInfo}
          apply={surface.applyProps}
          renderRoleFooter={canReadApplicantCounts ? renderRoleFooter : undefined}
          ownsListings={ownsListings}
          showSubmit={canSubmit}
          onSubmit={openSubmit}
          emptySubmissions={canSeeSubmissions && !hasSubmissions}
          review={review}
        />
      )}
      {surface.controller}
      <SubmitRoleModal />
    </>
  );
}
