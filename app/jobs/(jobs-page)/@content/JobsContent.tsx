'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import InfiniteScroll from 'react-infinite-scroll-component';
import type { IUserInfo } from '@/types/shared.types';
import type { IJobAlert, IJobAlertFilterState, IJobAlertsListResponse } from '@/types/job-alerts.types';
import type { IJobRole, IJobTeam, IJobTeamGroup, JobsSortKey } from '@/types/jobs.types';
import { useJobsAnalytics } from '@/analytics/jobs.analytics';
import { useInfiniteJobsList, type ServerJobsPage } from '@/services/jobs/hooks/useJobsQueries';
import { useMarkTeamInterest } from '@/services/jobs/hooks/useTeamInterest';
import { OpenRoleInterestModal } from '@/components/page/jobs/OpenRoleInterestModal/OpenRoleInterestModal';
import { isJobGoneError } from '@/services/jobs/job-interests.service';
import { useJobsParamsUpdater } from '@/services/jobs/hooks/useJobsParamsUpdater';
import { useMemberTeamUids } from '@/components/page/jobs/hooks/useMemberTeamUids';
import { useCreateJobAlert } from '@/services/job-alerts/hooks/useCreateJobAlert';
import { useJobAlertMatch } from '@/services/job-alerts/hooks/useJobAlertMatch';
import { PENDING_SAVE_STORAGE_KEY } from '@/services/job-alerts/constants';
import { filterStateFromURL, jobGroupKey } from '@/utils/jobs.utils';
import { jobAlertFilterStateFromURL, hasActiveFilters, filterStateToURLSearchParams } from '@/utils/job-alerts.utils';
import { SortDropdown } from '@/components/common/filters/SortDropdown/SortDropdown';
import { SubmitRoleModal } from '@/components/page/jobs/SubmitRoleModal/SubmitRoleModal';
import deals from '@/components/page/deals/DealsToolbar/DealsToolbar.module.scss';
import {
  canSeeTeamReview,
  filterReviewQueue,
  isDirectoryAdmin,
  mergePrivateRoles,
  roleFromSubmission,
  unionSubmissions,
} from '@/services/jobs/job-submissions';
import { IN_REVIEW_VALUE, REVIEW_PARAM } from '@/services/jobs/reviewParam';
import { useCurrentUserStore } from '@/services/auth/store';
import { unionViewerInfo } from '@/components/page/team-details/utils/viewerPermissions';
import { EmptyState } from '@/components/common/EmptyState';
import { useSubmitRoleStore } from '@/services/jobs/job-submission-store';
import { useCanSubmitRole, useJobSubmissions, useReviewSubmissions } from '@/services/jobs/hooks/useJobSubmissions';
import { useSubmitJobLink } from '@/services/jobs/hooks/useSubmitJobLink';
import type { ServerBoardViewer } from '@/services/jobs/server-board-viewer';
import { JOBS_SORT_OPTIONS, SHOW_JOB_BOARD_APPLY } from '@/services/jobs/constants';
import { URL_QUERY_VALUE_SEPARATOR } from '@/utils/constants';
import { withPendingApply } from '@/services/jobs/job-apply-resume';
import { JOB_DETAIL_PARAM } from '@/services/jobs/job-detail-link';
import { useJobApplySurface } from '@/components/page/jobs/hooks/useJobApplySurface';
import { JobBoardBanner } from '@/components/page/jobs/JobBoardBanner/JobBoardBanner';
import { CardsLoader } from '@/components/core/loaders/CardsLoader';
import { ContentPanelSkeletonLoader } from '@/components/core/dashboard-pages-layout/ContentPanelSkeletonLoader';
import { toast } from '@/components/core/ToastContainer';
import Error from '@/components/core/error';
import TeamGroupCard from '@/components/page/jobs/TeamGroupCard';
import { JobAlertBanner } from '@/components/page/jobs/JobAlertBanner';
import JobAlertEmptyState from '@/components/page/jobs/JobAlertEmptyState/JobAlertEmptyState';
import { JobAlertIndicator } from '@/components/page/jobs/JobAlertIndicator';

import JobsMobileFilters from '@/components/page/jobs/JobsMobileFilters';
import { TeamNewsModal } from '@/components/page/team-details/TeamNews';
import { useTeamNewsCounts } from '@/services/team-news/hooks/useTeamNewsCounts';
import { SHOW_TEAM_NEWS_COUNT_CHIP } from '@/services/team-news/constants';
import { useIsMobile } from '@/hooks/useIsMobile';
import s from './JobsContent.module.scss';
import { useLoginRedirect } from '@/components/core/login/utils';
import { teamRoleOpens } from '@/utils/team/teamRights';

// Flip to true to simulate a logged-in user with a saved alert during local dev
const DEV_MOCK_ALERT = false;
const MOCK_USER_ALERT: IJobAlert = {
  uid: 'mock-alert-dev-123',
  name: 'Mock Dev Alert',
  filterState: {
    roleCategory: ['Engineering'],
    seniority: ['Senior'],
    focus: [],
    location: [],
    workMode: [],
  },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

interface JobsContentProps {
  userInfo: IUserInfo | undefined;
  isLoggedIn: boolean;
  /** The first page as the server fetched it, so the board is in the server HTML (LAB-2888). */
  serverPage?: ServerJobsPage;
  /** The member's alerts as the server read them, until the browser has its own (LAB-3835). */
  serverAlerts?: IJobAlertsListResponse;
  /** Which banner the member gets, as the server read it, until the browser knows (LAB-3835). */
  serverViewer?: ServerBoardViewer;
}

export default function JobsContent({
  userInfo,
  isLoggedIn,
  serverPage,
  serverAlerts,
  serverViewer,
}: JobsContentProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const goToLogin = useLoginRedirect();
  const { setParam } = useJobsParamsUpdater();
  const analytics = useJobsAnalytics();
  const createMutation = useCreateJobAlert();
  const { groups, totalGroups, totalRoles, hasNextPage, fetchNextPage, isFetchingNextPage, isLoading, isError } =
    useInfiniteJobsList(serverPage);
  const { canSubmit } = useCanSubmitRole(userInfo, isLoggedIn);
  const { openSubmit } = useSubmitJobLink({ isLoggedIn, user: userInfo });
  const selectedLocations = useMemo(() => {
    const parts = searchParams.getAll('location').flatMap((value) => value.split(URL_QUERY_VALUE_SEPARATOR));
    return [...new Set(parts.map((value) => value.trim()).filter(Boolean))];
  }, [searchParams]);
  /* LAB-3603: the store viewer carries the permissions the cookie lacks. See `unionViewerInfo`. */
  const storeUser = useCurrentUserStore((state) => state.currentUser);
  const viewer = useMemo(() => unionViewerInfo(userInfo, storeUser), [userInfo, storeUser]);
  const isAdminViewer = isLoggedIn && isDirectoryAdmin(viewer);
  const submissionQuery = useJobSubmissions(isLoggedIn);
  const memberUid = userInfo?.uid;
  const memberTeamUids = useMemberTeamUids(memberUid);
  /* LAB-3603 R12: the teams whose cards offer All jobs and In review. Membership comes from the member
     profile, not from the submit check, so an approved Job Aspirant reads their team's queue too. */
  const canReviewTeam = useCallback(
    (teamUid: string) => isLoggedIn && canSeeTeamReview(viewer, memberTeamUids, teamUid),
    [isLoggedIn, viewer, memberTeamUids],
  );
  /* LAB-3603 R12: private rows join a card only for a team the viewer may read. The API already scopes the
     rows; this guard keeps a stale or wrong payload off a signed-out or unrelated card. */
  /* LAB-3603 R7, R12: the In review rows come from their own read, filtered by the API with `status=IN_REVIEW`
     before the page and the total. It runs only for a viewer who can review some team. */
  const reviewQuery = useReviewSubmissions(isLoggedIn, {
    enabled: isAdminViewer || [...memberTeamUids].some(canReviewTeam),
  });
  const readablePrivateRows = useMemo(
    () =>
      unionSubmissions(submissionQuery.data ?? [], reviewQuery.data ?? []).filter(
        (item) => canReviewTeam(item.teamUid) || teamRoleOpens(viewer, item.teamUid, 'manageJobs'),
      ),
    [submissionQuery.data, reviewQuery.data, canReviewTeam, viewer],
  );
  /* R7: the Directory Admin queue across teams. The param alone shows nothing to anyone else. */
  const reviewQueue = isAdminViewer && searchParams.get(REVIEW_PARAM) === IN_REVIEW_VALUE;
  const boardGroups = useMemo(
    () => mergePrivateRoles(groups, readablePrivateRows, selectedLocations),
    [groups, readablePrivateRows, selectedLocations],
  );
  /* LAB-3603 QA follow-up: the queue applies the board's search and filters to its rows, as the public list does
     in the API. The submissions API filters only by status and team. See `filterReviewQueue`. */
  const reviewRows = useMemo(
    () =>
      reviewQueue
        ? filterReviewQueue(
            (reviewQuery.data ?? []).filter((item) => item.status === 'IN_REVIEW'),
            new URLSearchParams(searchParams.toString()),
          )
        : [],
    [reviewQueue, reviewQuery.data, searchParams],
  );
  const reviewGroups = useMemo(() => (reviewQueue ? mergePrivateRoles([], reviewRows) : []), [reviewQueue, reviewRows]);
  const visibleGroups = reviewQueue ? reviewGroups : boardGroups;
  /* The header counts the rows on screen: the queue rows in the queue, else the public total. */
  const headerRoles = reviewQueue ? reviewGroups.reduce((sum, group) => sum + group.roles.length, 0) : totalRoles;
  const headerTeams = reviewQueue ? reviewGroups.length : totalGroups;
  const pendingSaveHandled = useRef(false);
  const autoApplyHandled = useRef(false);

  const alertFilterState = useMemo(() => jobAlertFilterStateFromURL(searchParams), [searchParams]);
  const hasFilters = hasActiveFilters(alertFilterState);
  const { userAlert: fetchedAlert, filtersMatchAlert } = useJobAlertMatch(alertFilterState, isLoggedIn, serverAlerts);
  const userAlert = DEV_MOCK_ALERT ? MOCK_USER_ALERT : fetchedAlert;
  const [indicatorDismissed, setIndicatorDismissed] = useState(false);

  // Counts behind the "N new posts" chips. Here the identifier is `team.uid`,
  // where the teams grid uses `team.id` — same backend value, different field
  // name on each surface's view model.
  const newsTeamUids = useMemo(() => groups.map((group) => group.team.uid).filter(Boolean), [groups]);
  useTeamNewsCounts({ uids: newsTeamUids, enabled: SHOW_TEAM_NEWS_COUNT_CHIP });

  /* In-app Apply. `SHOW_JOB_BOARD_APPLY` is imported ONLY here on this page —
     it reaches the shared surface hook as `enabled` (flag off ⇒ zero requests,
     zero storage touches) and the leaf components as prop absence (flag off ⇒
     rows render byte-identical to production today).

     The wiring itself lives in `useJobApplySurface` so the team profile runs the
     same pipeline rather than a second copy of it. What stays here is what is
     genuinely the board's: the alert effects below, `onRoleClick`, the banner. */
  const surface = useJobApplySurface({
    enabled: SHOW_JOB_BOARD_APPLY,
    source: 'job-board',
    isLoggedIn,
    userInfo,
    groups: visibleGroups,
    isLoading,
    /* The board's share links are `/jobs/openings/<uid>`. `?job=` still tracks
       the open drawer on this page so a refresh restores it. */
    deepLink: true,
  });
  const { viewer: boardViewer, flow, applyProps } = surface;
  /* The banner only: the apply flow waits for the browser's own answer, as before. */
  const bannerViewer = serverViewer && !boardViewer.isSettled ? serverViewer : boardViewer;
  const submitted = useSubmitRoleStore((state) => state.submitted);
  const clearSubmitted = useSubmitRoleStore((state) => state.actions.clearSubmitted);
  const openedSubmission = useRef<string | null>(null);
  useEffect(() => {
    if (!submitted || openedSubmission.current === submitted.uid) return;
    openedSubmission.current = submitted.uid;
    document.querySelector(`[data-job-team="${CSS.escape(submitted.teamUid)}"]`)?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
    const group = visibleGroups.find((item) => item.team.uid === submitted.teamUid && !item.team.boardGroup);
    const uid = submitted.jobOpeningUid ?? submitted.uid;
    const role =
      group?.roles.find((item) => item.uid === uid || item.listing?.submissionUid === submitted.submissionUid) ??
      roleFromSubmission(submitted);
    const team = group?.team ?? {
      uid: submitted.teamUid,
      name: submitted.teamName,
      logoUrl: null,
      focusAreas: [],
      subFocusAreas: [],
    };
    if (SHOW_JOB_BOARD_APPLY) {
      flow.onViewJob({ role, teamId: team.uid, teamName: team.name, team });
    }
    clearSubmitted();
  }, [submitted, visibleGroups, flow, clearSubmitted]);
  /* The banner's "Sign in". Signing in never resumes an application — only
     signing up does — so any `applyTo` left in the URL by an abandoned
     sign-up is dropped here rather than inherited through the round trip. */
  const pushLogin = useCallback(() => {
    const search = withPendingApply(window.location.search, undefined);
    goToLogin({ returnTo: `${window.location.pathname}${search}` });
  }, [goToLogin]);

  /**
   * The open-role signal (LAB-2439). Lives on the board rather than in the card
   * so there is ONE mutation for every card, and so the logged-out door is the
   * same one the banner's "Sign in" uses.
   *
   * **Logged out goes to sign-up and does not come back to finish.** The apply
   * flow has a resume param that replays a press after Privy; this deliberately
   * has no twin. That mechanism writes on the way back, which means a stale
   * param files a talent-pool entry nobody pressed for — and this signal has no
   * undo. Someone who signs up lands on the board and presses again, once,
   * knowing they did.
   */
  const markTeamInterest = useMarkTeamInterest();
  /* The team whose dialog is open. A uid rather than a boolean: the board has
     many cards and the dialog is one, so what is open has to say which. */
  const [interestTeam, setInterestTeam] = useState<IJobTeam | null>(null);
  const [interestError, setInterestError] = useState<string | null>(null);

  const onExpressTeamInterest = useCallback(
    (team: IJobTeam) => {
      if (!isLoggedIn) {
        pushLogin();
        return;
      }
      /* Already sent. The row draws a spent marker rather than a press, so this
         is only reachable by a stale render. */
      if (team.viewerIsInterestedInTeam) return;

      setInterestError(null);
      setInterestTeam(team);
    },
    [isLoggedIn, pushLogin],
  );

  const closeInterest = useCallback(() => {
    /* Refused while the send is in flight: closing would leave the member with
       no receipt for a write that is still going to land. */
    if (markTeamInterest.isPending) return;
    setInterestTeam(null);
    setInterestError(null);
  }, [markTeamInterest.isPending]);

  const sendTeamInterest = useCallback(
    (message: string) => {
      const team = interestTeam;
      if (!team) return;

      setInterestError(null);
      markTeamInterest.mutate(
        { teamUid: team.uid, message },
        {
          /* Reported from the server's answer, not from the press: the write is
             idempotent, so a second press that changed nothing must not be
             counted as a new signal. */
          onSuccess: (status) => {
            setInterestTeam(null);
            if (!status.viewerIsInterested) return;
            analytics.onTeamInterestMarked({
              team_id: team.uid,
              viewer_state: boardViewer.viewer,
              source: 'job-board',
            });
            toast.success(`${team.name} has your profile. They'll reach out if a matching role opens.`);
          },
          /* The dialog stays open on a refusal, holding what was typed: the note
             is the whole submission and there is nowhere else it is saved. */
          onError: (error) => {
            analytics.onTeamInterestFailed({
              team_id: team.uid,
              viewer_state: boardViewer.viewer,
              source: 'job-board',
              failure_category: isJobGoneError(error) ? 'gone' : 'request-failed',
            });
            setInterestError('Could not send your interest. Please try again.');
          },
        },
      );
    },
    [interestTeam, markTeamInterest, analytics, boardViewer.viewer],
  );

  const openRoleProps = useMemo(
    () => ({
      onExpressInterest: onExpressTeamInterest,
      pendingTeamUid: markTeamInterest.isPending ? (markTeamInterest.variables?.teamUid ?? null) : null,
    }),
    [onExpressTeamInterest, markTeamInterest.isPending, markTeamInterest.variables],
  );

  /* Bookmarking (LAB-2629). Independent of the apply flow — hence `userInfo.uid`
     rather than its viewer: a member awaiting approval can still keep roles. */
  /* The Saved filter, read back off the URL it lives in. The row's clock uses
     it to report the save instead of the posting's age. */
  const savedScope = isLoggedIn && searchParams.get('saved') === 'true';

  /* ONE stable object for every card — `TeamGroupCard` is memoized. Passed
     signed out too, with no `memberUid`: the press then opens the sign-in door
     and saves nothing. */
  const saveProps = useMemo(() => ({ memberUid, savedScope, memberTeamUids }), [memberUid, savedScope, memberTeamUids]);

  /* ONE stable callback for every card — `TeamGroupCard` is memoized, and a
     closure minted per group re-renders every scrolled-in card on each host
     state change (every modal open/close, every submit). */
  const onRoleClick = useCallback(
    (role: IJobRole, indexInGroup: number, group: IJobTeamGroup, groupIndex: number) => {
      analytics.onJobClicked({
        job_id: role.uid,
        team_id: group.team.uid,
        team_name: group.team.name,
        role_title: role.roleTitle,
        role_category: role.roleCategory,
        seniority: role.seniority,
        focus_areas: group.team.focusAreas,
        position_in_list: positionInList(groups, groupIndex, indexInGroup),
        source: 'job-board',
        filter_state: filterStateFromURL(searchParams),
      });
    },
    [analytics, groups, searchParams],
  );

  // Which team's news is open over the board. Someone weighing a role hasn't
  // asked to leave the board to find out what a team has been up to.
  const [newsModal, setNewsModal] = useState<{ teamUid: string; teamName: string } | null>(null);
  const openTeamNews = useCallback((teamUid: string, teamName: string) => {
    setNewsModal({ teamUid, teamName });
  }, []);
  const closeTeamNews = useCallback(() => setNewsModal(null), []);
  const isNewsModalMobile = useIsMobile();

  // Auto-apply the user's saved job alert filters on /jobs landing.
  // A page load gets there on the server (`alertLandingPath`, LAB-3835); this is for a move inside the app, and for
  // when the server could not read the alert.
  useEffect(() => {
    if (autoApplyHandled.current) return;
    if (!isLoggedIn) return;
    if (hasFilters) {
      /* The page opened with the alert's filters already on (the server sends a page load there). They are applied, so
         clearing them must not bring them back. */
      if (filtersMatchAlert) autoApplyHandled.current = true;
      return;
    }
    // A shared/emailed `?job=` is a destination. Applying saved filters here
    // would replace the URL and drop the drawer the link was meant to open.
    if (searchParams.get(JOB_DETAIL_PARAM)) {
      autoApplyHandled.current = true;
      return;
    }
    if (!userAlert) return;
    autoApplyHandled.current = true;
    const qs = filterStateToURLSearchParams(userAlert.filterState).toString();
    if (qs) router.replace(`/jobs?${qs}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn, userAlert, hasFilters, filtersMatchAlert, searchParams]);

  // Anonymous "Set job alert" → login → land here. Replay the pending filterState as a create.
  useEffect(() => {
    if (pendingSaveHandled.current) return;
    if (!isLoggedIn) return;

    let pendingFilterState = null as IJobAlertFilterState | null;
    try {
      const raw = window.sessionStorage.getItem(PENDING_SAVE_STORAGE_KEY);
      if (raw) {
        pendingFilterState = JSON.parse(raw) as IJobAlertFilterState;
        window.sessionStorage.removeItem(PENDING_SAVE_STORAGE_KEY);
      }
    } catch {
      // ignore parse / storage errors
    }
    if (!pendingFilterState) return;

    pendingSaveHandled.current = true;
    // Suppress auto-apply once we own this user's URL state via the pending create.
    autoApplyHandled.current = true;
    (async () => {
      const result = await createMutation.mutateAsync({ filterState: pendingFilterState! });
      if (result.ok) {
        const qs = filterStateToURLSearchParams(result.alert.filterState).toString();
        if (qs) router.replace(`/jobs?${qs}`);
        toast.success("Job alert set. We'll email you when new roles match.");
        analytics.onJobAlertSet({
          alert_id: result.alert.uid,
          filter_state: pendingFilterState as unknown as Record<string, unknown>,
          auth_required: true,
        });
      } else if ('conflict' in result && result.conflict) {
        analytics.onJobAlertConflict({ existing_alert_id: result.conflict.existingAlertUid });
        toast.error(result.conflict.message);
      } else if ('error' in result && result.error) {
        toast.error(result.error);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn]);

  const sort = (searchParams.get('sort') as JobsSortKey) ?? 'newest';

  const lastFiredParams = useRef<string | null>(null);
  const paramsKey = searchParams.toString();
  useEffect(() => {
    if (isLoading || isError) return;
    if (lastFiredParams.current === paramsKey) return;
    lastFiredParams.current = paramsKey;
    analytics.onJobsPageViewed({
      result_count: totalRoles,
      filter_state: filterStateFromURL(searchParams),
    });
  }, [isLoading, isError, paramsKey, totalRoles, searchParams, analytics]);

  /* The In review queue has its own read and states below, so a public list error or load does not hide it. */
  if (isError && !reviewQueue) return <Error />;
  // Only show the full-page skeleton on the very first load. During URL transitions,
  // keepPreviousData makes `groups` populated; we should keep rendering the page so
  // the user doesn't see a blank screen between filter changes (e.g. Clear).
  if (isLoading && groups.length === 0 && !reviewQueue) return <ContentPanelSkeletonLoader />;

  const onSort = (value: string) => {
    setParam('sort', value === 'newest' ? null : value);
    analytics.onJobsSortChanged({ sort_key: value, result_count: totalRoles });
  };

  const showIndicator = Boolean(userAlert && hasFilters && filtersMatchAlert && !indicatorDismissed);

  const submitJobButton = () =>
    canSubmit ? (
      <button type="button" className={deals.submitButton} onClick={openSubmit}>
        <svg
          className={deals.submitIcon}
          viewBox="0 0 18 18"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M9 3.75V14.25"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M3.75 9H14.25"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Submit a job
      </button>
    ) : null;

  return (
    <div className={s.root}>
      {/* The board's one apply-flow banner slot — first block in the column,
          above the page's own content, the same slot the home page gives its
          signed-out Welcome. Renders nothing for resolving/rejected/ready,
          except a JA whose sections are still empty. */}
      {SHOW_JOB_BOARD_APPLY && (
        <JobBoardBanner
          viewer={bannerViewer.viewer}
          roleCount={totalRoles}
          teamCount={totalGroups}
          filterState={alertFilterState}
          profileComplete={bannerViewer.profileComplete}
          isJobAspirant={bannerViewer.jobAspirant}
          allSectionsFilled={bannerViewer.allSectionsFilled}
          listedMemberUid={bannerViewer.candidate ? userInfo?.uid : undefined}
          serverHasCv={serverViewer?.candidate ? serverViewer.hasCv : undefined}
          onSignIn={pushLogin}
          onSignUp={() => flow.onSignUp('banner')}
          onUpdateProfile={flow.onUpdateProfile}
        />
      )}
      {/* The mobile copy of the toolbar's h1, shown only below 1024px: a heading by role, so the page has one h1
          element (LAB-3089). */}
      <div className={s.mobileHeader}>
        <p className={s.title} role="heading" aria-level={1}>
          Job Board{' '}
          <span className={s.titleCount}>
            ({headerRoles} {headerRoles === 1 ? 'role' : 'roles'} across {headerTeams}{' '}
            {headerTeams === 1 ? 'team' : 'teams'})
          </span>
        </p>
        {submitJobButton()}
      </div>
      <div className={s.mobileFilters}>
        <JobsMobileFilters isLoggedIn={isLoggedIn} />
      </div>
      <div className={s.toolbar}>
        <div className={s.titleGroup}>
          <div className={s.titleLine}>
            <h1 className={s.title}>
              Job Board{' '}
              <span className={s.titleCount}>
                ({headerRoles} {headerRoles === 1 ? 'role' : 'roles'} across {headerTeams}{' '}
                {headerTeams === 1 ? 'team' : 'teams'})
              </span>
            </h1>
          </div>
        </div>
        <div className={s.toolbarActions}>
          <SortDropdown options={JOBS_SORT_OPTIONS} currentSort={sort} onSortChange={onSort} sortByLabel="Sort by:" />
          {submitJobButton()}
        </div>
      </div>

      {showIndicator && userAlert && (
        <JobAlertIndicator alert={userAlert} onDismiss={() => setIndicatorDismissed(true)} />
      )}

      {/* A job alert is for public roles, so the In review queue offers none. */}
      {!reviewQueue && hasFilters && groups.length > 0 && (
        <JobAlertBanner
          filterState={alertFilterState}
          resultCount={totalRoles}
          isLoggedIn={isLoggedIn}
          serverAlerts={serverAlerts}
        />
      )}

      {reviewQueue && reviewQuery.isError ? (
        <EmptyState title="The jobs in review did not load" description="Refresh the page to try again." />
      ) : reviewQueue && !reviewQuery.isSuccess ? (
        <CardsLoader />
      ) : reviewQueue &&
        visibleGroups.length === 0 &&
        (reviewQuery.data ?? []).some((item) => item.status === 'IN_REVIEW') ? (
        <EmptyState title="No jobs in review match your search" description="Change the search or the filters." />
      ) : reviewQueue && visibleGroups.length === 0 ? (
        <EmptyState title="No jobs in review" description="All submitted jobs have a decision." />
      ) : visibleGroups.length === 0 ? (
        <JobAlertEmptyState filterState={alertFilterState} isLoggedIn={isLoggedIn} serverAlerts={serverAlerts} />
      ) : (
        <InfiniteScroll
          scrollableTarget="body"
          loader={null}
          hasMore={reviewQueue ? false : (hasNextPage ?? false)}
          dataLength={visibleGroups.length}
          next={fetchNextPage}
          style={{ overflow: 'unset' }}
        >
          <div className={s.list}>
            {visibleGroups.map((group, groupIndex) => (
              <TeamGroupCard
                key={jobGroupKey(group.team)}
                group={group}
                groupIndex={groupIndex}
                onOpenTeamNews={openTeamNews}
                onRoleClick={onRoleClick}
                apply={applyProps}
                save={saveProps}
                openRole={openRoleProps}
                canReview={canReviewTeam(group.team.uid)}
                showReviewTabs={!reviewQueue}
              />
            ))}
            {isFetchingNextPage && <CardsLoader />}
          </div>
        </InfiniteScroll>
      )}

      {/* The apply-flow modal/drawer stack — outside the groups.length branch
          for the same reason the news modal is: a filter change mid-application
          must not yank an open modal. */}
      {surface.controller}
      <SubmitRoleModal />

      {/* Same reason again, and it matters more here: the note is the whole
          submission and is held nowhere else, so a filter change that unmounted
          this dialog would throw away what someone had written. Keyed on the
          team so opening a second card's dialog starts on an empty field rather
          than inheriting the first one's draft. */}
      {interestTeam && (
        <OpenRoleInterestModal
          key={interestTeam.uid}
          isOpen
          teamName={interestTeam.name}
          isSending={markTeamInterest.isPending}
          error={interestError}
          onClose={closeInterest}
          onSend={sendTeamInterest}
        />
      )}

      {/* Rendered outside the groups.length branch so an open modal survives the
          list emptying underneath it — a filter change while reading a team's
          news shouldn't yank the news away. */}
      {newsModal && (
        <TeamNewsModal
          isOpen
          focusUid={null}
          onClose={closeTeamNews}
          teamUid={newsModal.teamUid}
          teamName={newsModal.teamName}
          fullscreen={isNewsModalMobile}
          source="job-board-modal"
        />
      )}
    </div>
  );
}

function positionInList(
  groups: ReturnType<typeof useInfiniteJobsList>['groups'],
  groupIndex: number,
  indexInGroup: number,
): number {
  let pos = 0;
  for (let i = 0; i < groupIndex; i++) pos += groups[i].roles.length;
  return pos + indexInGroup;
}
