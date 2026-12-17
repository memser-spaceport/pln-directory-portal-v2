'use client';

import { memo, useMemo, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { useToggle } from 'react-use';

import type { IJobTeamGroup } from '@/types/jobs.types';
import type { IUserInfo } from '@/types/shared.types';
import { getJobDate } from '@/utils/jobs.utils';
import { useJobsAnalytics } from '@/analytics/jobs.analytics';
import { useTeamAnalytics } from '@/analytics/teams.analytics';

import { DetailsSection, DetailsSectionHeader } from '@/components/common/profile/DetailsSection';
import btn from '@/components/common/Button/Button.module.scss';
import hab from '@/components/common/profile/DetailsSection/components/DetailsSectionHeader/components/HeaderActionBtn/HeaderActionBtn.module.scss';

// The job board's row, unchanged. A team's open roles must not become a second
// density of the same thing — the only differences here are how many show at once
// and the `source` the row reports.
import { ReferRoleRow, type RowApplyProps } from '@/components/page/jobs/TeamGroupCard/component/ReferRoleRow';

import {
  ROLE_REVIEW_TAB_ALL,
  ROLE_REVIEW_TAB_IN_REVIEW,
  RoleReviewTabs,
  type RoleReviewTab,
} from '@/components/page/jobs/RoleReviewTabs';

import s from './TeamOpenRoles.module.scss';

/** Collapsed height. Two rows read as a sample; the count in the header carries the rest. */
const ROLES_SHOWN = 2;

interface TeamOpenRolesProps {
  group: IJobTeamGroup;
  /**
   * From the page's server props, not the client store. The drawer snapshots the
   * profile-reviewed tick once at mount, so a `memberUid` that arrives a beat
   * later re-asks a member a question they already answered — and the row and
   * the drawer would be deciding `canSeeOriginalPosting` from two sources.
   */
  userInfo: IUserInfo | undefined;
  /**
   * The in-app flow, or nothing. Absent, the rows render exactly as they did
   * before the flow existed: title and arrow out to the company's own posting.
   * The section never reads the feature flag — its host does.
   */
  apply?: RowApplyProps;
  /**
   * An extra line under a role's row — the applicants count line, for a lead
   * reading their own team's profile.
   *
   * A render prop rather than data, so this list stays presentational and never
   * learns who is allowed to see what. **The host must `useCallback` it**: this
   * component is memoized precisely so that typing a cover letter in the apply
   * drawer does not re-render every visible row, and a function rebuilt on each
   * of the host's renders would defeat that.
   */
  renderRoleFooter?: (roleUid: string) => ReactNode;
  /**
   * The viewer leads this team (or is a Directory admin), so these are their own
   * listings: each row collapses its three controls into one ⋯. See
   * `RoleOwnerMenu`.
   */
  ownsListings?: boolean;
  /** Opens the Job Board form for this team. */
  showSubmit?: boolean;
  /** Opens the form on this page and writes `?submit=open`. */
  onSubmit?: () => void;
  /** Approved members and Directory Admins, when this team has no submissions. */
  emptySubmissions?: boolean;
  /**
   * LAB-3603 R8: the viewer may read this team's review rows. The section then shows Open Jobs and In review.
   * Absent, the section shows "Open Jobs (n)" and no review control.
   */
  review?: {
    /** The page asked for the In review tab (`?jobs=in-review`). Applied once, when access is known. */
    requestedInReview: boolean;
    status: 'loading' | 'error' | 'ready';
  };
}

/**
 * "Open roles" — who the team is looking for, sitting directly under Members
 * (who's already there). The same axis in two tenses.
 *
 * **No empty state.** Most teams have no open roles, and a permanent "No open roles"
 * block would charge every team profile for a fact about a few. The section renders or
 * it doesn't, the way the profile already gates IRL Contributions and the news rail.
 * The caller decides — see `TeamOpenRolesSection`, and `page.tsx`, which verifies the
 * group belongs to this team before handing it over.
 *
 * **No link out to /jobs.** That destination is every team's board, not this team's, so
 * the label would misname where it goes. The section answers in place, and so does its
 * expander.
 *
 * **Presentational, and memoized.** The apply flow keeps the cover-letter draft in its
 * state, so every keystroke re-renders whoever owns it. That owner is the host above;
 * this list must not re-render with it, or typing a cover letter would re-render every
 * visible row — each one running an applied-map subscription and mounting a refer modal.
 */
export const TeamOpenRoles = memo(function TeamOpenRoles({
  group,
  userInfo,
  apply,
  renderRoleFooter,
  ownsListings,
  showSubmit,
  onSubmit,
  emptySubmissions,
  review,
}: TeamOpenRolesProps) {
  const [expanded, toggleExpanded] = useToggle(false);
  /* `null` until the viewer picks a tab. Until then the page's request decides, so access that arrives
     after the first render (the viewer and the member profile load on the client) still opens In review. */
  const [pickedTab, setTab] = useState<RoleReviewTab | null>(null);
  const canReview = Boolean(review);
  const tab: RoleReviewTab =
    pickedTab ?? (canReview && review?.requestedInReview ? ROLE_REVIEW_TAB_IN_REVIEW : ROLE_REVIEW_TAB_ALL);
  const analytics = useJobsAnalytics();
  const teamAnalytics = useTeamAnalytics();

  const { team } = group;

  // The API returns a group's roles in `uid` order — arbitrary. On the board that's
  // masked because *teams* are ordered by recency, but a single team's list would
  // scatter the "New" badges and relative times. Sort by the date the row displays.
  // A private row with no date sorts last (LAB-3593).
  const allRoles = useMemo(
    () => [...group.roles].sort((a, b) => (Date.parse(getJobDate(b)) || 0) - (Date.parse(getJobDate(a)) || 0)),
    [group.roles],
  );
  /* LAB-3603 R1, R8: Open Jobs is the published list only. In review is the review queue. A Rejected, Inactive or
     Closed row that the API gave this viewer stays visible in its own group, with its status badge, and is
     never named open or in review. Without review access an IN_REVIEW row (a lead's own) goes there too. */
  const { openRoles, reviewRoles, otherRoles } = useMemo(() => {
    const parts = {
      openRoles: [] as typeof allRoles,
      reviewRoles: [] as typeof allRoles,
      otherRoles: [] as typeof allRoles,
    };
    for (const role of allRoles) {
      const status = role.listing?.status;
      if (!status || status === 'LIVE') parts.openRoles.push(role);
      else if (status === 'IN_REVIEW' && canReview) parts.reviewRoles.push(role);
      else parts.otherRoles.push(role);
    }
    return parts;
  }, [allRoles, canReview]);
  const showInReview = canReview && tab === ROLE_REVIEW_TAB_IN_REVIEW;
  const roles = showInReview ? reviewRoles : openRoles;

  if (!allRoles.length && !showSubmit && !emptySubmissions && !canReview) return null;

  const visible = expanded ? roles : roles.slice(0, ROLES_SHOWN);
  const reviewReady = review?.status === 'ready';
  const tabEmpty = !canReview
    ? null
    : showInReview
      ? review?.status === 'loading'
        ? 'Loading the jobs in review.'
        : review?.status === 'error'
          ? 'The jobs in review did not load. Refresh the page to try again.'
          : roles.length === 0
            ? 'There are no jobs in review.'
            : null
      : roles.length === 0
        ? 'There are no open jobs.'
        : null;

  const renderRow = (role: (typeof allRoles)[number], index: number) => {
    const trackClick = () => {
      analytics.onJobClicked({
        job_id: role.uid,
        team_id: team.uid,
        team_name: team.name,
        role_title: role.roleTitle,
        role_category: role.roleCategory,
        seniority: role.seniority,
        focus_areas: team.focusAreas,
        position_in_list: index,
        source: 'team-profile',
      });
    };

    /* `onClick` only ever reaches the row's outbound <a>. With the flow on,
         the title becomes a button and the arrow is gone, so it would never
         fire again — and `job-clicked` is this surface's only funnel event.
         The board has `jobs-page-viewed` and its own row click for a
         denominator; a team profile has neither, and the apply payload
         carries no `position_in_list`. So the View job press reports both:
         one event for "a role was opened from here, at this position", one
         for "the flow began". Exactly one of the two paths can fire. */
    const rowApply: RowApplyProps | undefined =
      apply && apply.onViewJob
        ? {
            ...apply,
            onViewJob: (target) => {
              trackClick();
              apply.onViewJob?.(target);
            },
          }
        : apply;

    const footer = renderRoleFooter?.(role.uid);

    /* The footer is the row's SIBLING, inside a wrapper, rather than
         anything inside `ReferRoleRow`. That row is the job board's,
         unchanged, and its root is a horizontal `space-between` pill — a
         line underneath would mean turning it into a column, in a component
         the board renders too. */
    return footer ? (
      <div key={role.uid} className={s.roleBlock}>
        <ReferRoleRow
          role={role}
          teamId={team.uid}
          teamName={team.name}
          team={team}
          currentUser={userInfo ?? null}
          source="team-profile"
          apply={rowApply}
          onClick={trackClick}
          ownsListing={ownsListings}
        />
        {footer}
      </div>
    ) : (
      <ReferRoleRow
        key={role.uid}
        role={role}
        teamId={team.uid}
        teamName={team.name}
        team={team}
        currentUser={userInfo ?? null}
        source="team-profile"
        apply={rowApply}
        onClick={trackClick}
        ownsListing={ownsListings}
      />
    );
  };

  return (
    <DetailsSection>
      {/* "roles", not "jobs" — the board's own count block reads "N open roles";
          "Jobs" is only the name of the page you'd land on. One count source for both
          the heading and the expander, so the two can never disagree. */}
      <DetailsSectionHeader title={canReview ? 'Jobs' : `Open Jobs (${openRoles.length})`}>
        {showSubmit && (
          <button
            type="button"
            onClick={onSubmit}
            className={clsx(btn.root, btn.medium, btn.link, btn.primary, hab.root)}
          >
            <svg
              width="14"
              height="14"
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
        )}
      </DetailsSectionHeader>
      {canReview && (
        <div className={s.tabs}>
          <RoleReviewTabs
            compact
            value={tab}
            onChange={(next) => {
              setTab(next);
              if (expanded) toggleExpanded();
            }}
            allLabel="Open Jobs"
            allCount={openRoles.length}
            inReviewCount={reviewReady ? reviewRoles.length : undefined}
          />
        </div>
      )}
      {tabEmpty && (
        <p className={s.empty} role={review?.status === 'error' && showInReview ? 'alert' : undefined}>
          {tabEmpty}
        </p>
      )}
      {!canReview && emptySubmissions && <p className={s.empty}>There are no submitted roles.</p>}

      <div className={s.list}>{visible.map(renderRow)}</div>

      {roles.length > ROLES_SHOWN && (
        // Expands in place rather than opening a modal or leaving for the board: this is
        // a short list, and the reader came to the page for the team.
        <button
          type="button"
          className={s.viewAll}
          aria-expanded={expanded}
          onClick={() => {
            const nextExpanded = !expanded;
            teamAnalytics.onTeamDetailOpenRolesViewAllClicked({
              teamUid: team.uid,
              teamName: team.name,
              totalRoles: roles.length,
              expanded: nextExpanded,
            });
            toggleExpanded();
          }}
        >
          {expanded ? 'Show less' : `View all ${roles.length} roles`}
        </button>
      )}

      {otherRoles.length > 0 && (
        <div className={s.otherGroup}>
          <h3 className={s.otherTitle}>Other statuses ({otherRoles.length})</h3>
          <div className={s.list}>{otherRoles.map((role, index) => renderRow(role, roles.length + index))}</div>
        </div>
      )}
    </DetailsSection>
  );
});
