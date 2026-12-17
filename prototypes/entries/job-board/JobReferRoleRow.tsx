'use client';

import { HTMLProps, MouseEvent, useState } from 'react';
import clsx from 'clsx';
import isEmpty from 'lodash/isEmpty';

import type { IJobRole, IJobTeam } from '@/types/jobs.types';
import type { JobSurface } from '@/analytics/jobs.analytics';
import { formatRelativeDays, getJobDate, isNew, seniorityDisplayLabel } from '@/utils/jobs.utils';

import { Button } from '@/components/common/Button';
import { CaretRightIcon, CheckIcon } from '@/components/icons';
import { ClockIcon } from '@/components/page/jobs/TeamGroupCard/component/ReferRoleRow/components/Icons';
import { jobApplyQueryParams } from '@/components/page/jobs/TeamGroupCard/component/ReferRoleRow/constants';

// Reuse the production ReferRoleRow styling 1:1, with local extras for the button.
import s from '@/components/page/jobs/TeamGroupCard/component/ReferRoleRow/ReferRoleRow.module.scss';
// Button's own stylesheet, so the Apply anchor is the real DS button and not a
// hand-rolled lookalike.
import btn from '@/components/common/Button/Button.module.scss';
import js from './JobReferRoleRow.module.scss';

/* The mocked modal from the apply-steps entry, not this folder's own.
   This folder's own copy is the one production renders, so its pickers, draft
   and send all call the real API — on a prototype route those 401 or CORS-fail and
   the dialog opens empty. The apply-steps copy is identical UI on mocked data, so
   this board demos the same modal and it actually works. Production is untouched:
   it imports that copy directly, never this row. */
import { ReferModal } from '../job-board-apply-steps/components/ReferModal';

// Production's share menu, copied so it also opens on hover.
import { JobShareMenu } from './JobShareMenu';
// Save — the bookmark beside Share. Rendered only where the surface hands the
// row a toggle (the `saving` entry); every other board is unchanged.
import { JobSaveButton } from './JobSaveButton';
import { ListingStatusBadge } from './ListingStatusBadge';
import { ListingMenu } from './ListingMenu';
import type { ListingMeta, ListingStatus } from './listings';
// Production's confirm — the one a team's Delete opens on the team profile.
import { ConfirmDialog } from '@/components/core/ConfirmDialog/ConfirmDialog';

interface JobReferRoleRowProps {
  /** Replaces the Apply press's DS button classes (`profile-simplified`: the glossy primary). */
  applyClassName?: string;
  role: IJobRole;
  teamId: string;
  teamName: string;
  team?: IJobTeam;
  /** Mirrors production's `source`: this row is shared by the board and team-profile prototypes. */
  source?: JobSurface;
  onClick?: () => void;
  /** Whether pressing **Refer** may actually open the referral modal. The button
   *  is rendered either way — this gates the modal, never the offer. */
  canOpenReferral?: boolean;
  /** Where the Refer press goes when `canOpenReferral` is false: the board's
   *  sign-up door. Production's own `ReferRoleRow` sends anonymous visitors to
   *  login for the same reason — an unsigned referral is worthless. Omitted on a
   *  surface with no such door, where the button then does nothing and should be
   *  gated by `canOpenReferral` staying true instead. */
  onReferSignUp?: () => void;
  /* (`onApply` — an in-app Apply button in this row — is gone. It was the board's
      slot back when pressing Apply from a row was possible; the row's button
      became **View job** when the description moved in-app, which left the
      branch reachable from no caller at all. The team profile never had it: its
      Apply is the plain link out below.) */
  /** Job board: opens the role in the apply flow, on its reading step. When it is
   *  present the row's button becomes **View job** and Apply sits in that flow's
   *  footer — see the note above the actions. Omitted on the team profile, which
   *  has no in-app description to open. */
  onViewJob?: (role: IJobRole) => void;
  /** Already applied from this session — the row reports it instead of offering again. */
  applied?: boolean;
  /** ISO stamp of when the application went. Present only when `applied`; the
   *  clock slot reports this instead of the posting age — see the note there. */
  appliedAt?: string;
  /** Kept by the viewer. Drawn as the filled bookmark; see `JobSaveButton`. */
  saved?: boolean;
  /** ISO stamp of when it was saved. Pass it only where the list is the saved
   *  list — the clock then reads "Saved 3d ago" instead of the posting age,
   *  for the reason `appliedAt` does in the Applied tab. On the open board the
   *  posting age is still the number that decides anything, so it stays. */
  savedAt?: string;
  /** Present = the row offers Save. Absent = no bookmark at all. */
  onToggleSave?: () => void;
  /**
   * The viewer's own listing, *without* the owner's controls — the team
   * profile's Open roles in the team's own view. The row is the public row
   * everyone else sees, plus two things that follow from it being yours: the
   * status pill when it is not live, and no "New" badge (that badge invites a
   * reader to look before the posting goes stale, and the person who posted it
   * is not the one being invited).
   *
   * The managing itself lives on the board, where `manage` puts it behind the
   * row's ⋯. The team's own page is the page everyone reads; the owner's extra
   * there is the candidates line under the row, not a second cluster of
   * presses. The card still carries the switch — the drawer's footer is
   * `managed` for this viewer rather than Apply — so nothing became
   * unreachable from this surface except Delete, which the board keeps.
   */
  ownListing?: ListingMeta;
  /**
   * Present for a viewer who owns this listing and manages it here — the board,
   * and their own team's card on it.
   *
   * **The row keeps its title, meta and clock, and its actions all fold into
   * one ⋯** (`ListingMenu`: View job / View posting, Refer, Share ▸, then
   * `Mark inactive` / `Bring back` by state and `Delete`). On a listing that
   * is not live it also wears a status pill — an owner's card is the one place
   * the not-yet-live rows appear at all. Everything an owner does to a listing
   * happens from the row: the title still opens the drawer, whose footer
   * carries the same switch, but nothing has to be opened first.
   *
   * This went through three heavier shapes first — a *Manage listings* tab
   * holding the owner's rows in every state, an inline pill + switch + Delete
   * cluster in place of Apply and Refer, then the public cluster with a ⋯
   * beside it. Each forked the surface, or crowded the row, for presses the
   * owner makes rarely. One icon costs the row nothing.
   *
   * **Delete is the one press that asks.** The switch is reversible by the
   * item it turns into, so it asks nothing; a deletion has no undo, so it
   * takes production's own confirm — the dialog a team's Delete uses.
   * Reversible is not the same as sufficient — a listing posted by mistake,
   * or twice, is not something to keep "inactive" forever.
   */
  manage?: { meta: ListingMeta; onSetStatus: (status: ListingStatus) => void; onDelete: () => void };
}

/**
 * COPY of production `ReferRoleRow` with the "Refer" button added back alongside
 * the share icon. The two are different jobs: the share icon pushes the role out
 * to LinkedIn/X, the Refer button opens the in-network referral modal.
 *
 * **Both actions are gated when logged out, and both are now *offered* to a
 * logged-out visitor rather than one of them being hidden.**
 *
 *  - **Refer** still needs a signed-in referrer: the modal signs the note with
 *    your name, and a referral from nobody is worth nothing to the team that
 *    receives it. So the press is gated — but the *button* is not. It used to be
 *    hidden, on the reasoning that nobody arrives at a board wanting to refer
 *    and that offering it to a stranger spent the row's sign-in ask on the
 *    wrong action. That reasoning is overturned, for two reasons. A hidden
 *    control cannot be learned: a visitor who does know someone right for the
 *    role has no way to find out that this board can carry that, and the person
 *    most likely to be logged out is exactly the one who has never seen the
 *    feature. And the press no longer opens a modal they cannot use — it opens
 *    the board's sign-up door, which is the same ask Apply makes, arriving from
 *    a person who has just told us they have somebody in mind. That is a better
 *    moment to ask than a colder one, not a worse one.
 *
 *    The rule, stated plainly: **Refer is visible to everyone; opening the
 *    referral modal requires an account.** Pressing it logged out lands on
 *    `JobSignUpModal`, which carries its own "Already have an account? Sign in"
 *    escape — so one press offers both doors, and nobody is bounced into a form
 *    with no way back to the one they wanted.
 *  - **Apply** is gated too, and not as a login toll. One-click applying
 *    means the team receives your *profile* rather than a form you retyped, so
 *    there has to be a profile to send. The exchange is real in both directions:
 *    you give a name, a role and a length of experience; you stop refilling the
 *    same fields once per posting.
 *
 * Nothing on the board is hidden from a logged-out visitor — every role, every
 * team, every link out to the original posting stays open, and the role title
 * still goes straight to the posting in all three Apply states. The gate sits on
 * the act of applying, never on browsing: the moment something is *sent on your
 * behalf* is the only moment identity is actually needed.
 *
 * The row's action slot therefore has three states — **View job** where an
 * in-app description exists, `applied`, and the plain link out where it doesn't
 * — and all three wear the same button geometry, so a list of roles doesn't
 * jitter as rows change state.
 *
 * **The board no longer carries production's `↗`.** It was the apply link before
 * Apply moved in-app, then stood for a while beside Apply as the link out to the
 * posting. The route is what mattered and the route survives one level in — the
 * drawer's step 1 opens with a labelled `Original posting` link. See the note
 * where the arrow was rendered. On the team profile, where there is no in-app
 * description, Apply *is* still the link out and nothing changed.
 */
export function JobReferRoleRow(props: JobReferRoleRowProps) {
  const {
    role,
    teamId,
    teamName,
    team,
    source = 'job-board',
    onClick,
    canOpenReferral = true,
    onReferSignUp,
    onViewJob,
    applied = false,
    appliedAt,
    saved = false,
    savedAt,
    onToggleSave,
    ownListing,
    manage,
    applyClassName,
  } = props;
  /** The listing as its owner sees it, however the owner's controls are drawn. */
  const owned = manage?.meta ?? ownListing;
  const [referOpen, setReferOpen] = useState(false);

  /* The row is the press wherever there is an in-app job to open — no View job
     button, a chevron in its place (chosen from five compared layouts). Not on an
     owner's row: that one's actions all live behind its ⋯, and a row that opened
     the job on any stray click would fight the menu for the same presses. */
  const press = !!onViewJob && !manage;
  const onRowClick = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as Element;
    /* React bubbles clicks out of portals (the share menu's popup) through the
       component tree, not the DOM — so a press that did not land inside this
       row's own DOM is not a press on the row. */
    if (!e.currentTarget.contains(target)) return;
    /* The row's own controls — the title, Refer, the share trigger — keep their
       jobs. The title already opens the job itself, so this also stops it
       opening twice. */
    if (target.closest('a, button, [role="button"], [role="menuitem"], [role="menu"]')) return;
    onViewJob?.(role);
  };
  /** The owner's Delete, awaiting its confirm. See `manage`. */
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { location, seniority, roleTitle, applyUrl, roleCategory } = role;

  const date = getJobDate(role);
  /* Once you have applied, the clock changes what it counts.
   *
   * The slot holds the posting's age, which is what you need in order to decide
   * whether to go for it. On a row you have already gone for, that number is
   * both useless and actively misleading — in the Applied tab especially, "9d
   * ago" beside a role you applied to reads as when you applied. So the applied
   * row reports its own date instead, labelled, and the posting age steps aside
   * rather than sitting next to a second number nobody asked to compare. */
  /* Applied outranks saved: a role you both kept and sent is, to you, sent. */
  const relative = appliedAt
    ? `Applied ${formatRelativeDays(appliedAt)}`
    : savedAt
      ? `Saved ${formatRelativeDays(savedAt)}`
      : formatRelativeDays(date);
  /* No "New" on a row you have applied to. The badge is an invitation to look at
     something before it goes stale, and that has already happened. */
  /* Nor on a listing of your own: "New" is an invitation to look before it goes
     stale, and the person who posted it is not the one being invited. The status
     pill takes that slot instead. (On the team profile the row also carries
     "N candidates · 2 new" underneath, where "new" means unread — two marks
     reading "new" on one row would be two different facts under one word.) */
  const showNew = isNew(date) && !applied && !owned;
  const locationDisplay = isEmpty(location) ? null : location.join(', ');

  const metaParts = [seniority ? seniorityDisplayLabel(seniority) : null, roleCategory, locationDisplay].filter(
    Boolean,
  );

  const linkProps: HTMLProps<HTMLAnchorElement> = applyUrl
    ? { href: `${applyUrl}?${jobApplyQueryParams(source)}`, target: '_blank', rel: 'noopener noreferrer', onClick }
    : {};

  return (
    <>
      <div className={clsx(s.root, s.row, { [js.rowPress]: press })} onClick={press ? onRowClick : undefined}>
        <div className={s.body}>
          <div className={s.titleRow}>
            {/* The title opens whatever the surface's canonical reading of the
                job is. On the board that is now the in-app description, so the
                title and the **View job** button are one door with two handles —
                the alternative was a title that went somewhere else than the
                button beside it. Everywhere without an in-app description (the
                team profile) the title is still the link out, unchanged. */}
            {onViewJob ? (
              <button
                type="button"
                className={`${s.title} ${s.titleLink} ${js.titleButton}`}
                onClick={() => onViewJob(role)}
              >
                {roleTitle}
              </button>
            ) : (
              <a className={`${s.title} ${s.titleLink}`} {...linkProps}>
                {roleTitle}
              </a>
            )}
            {/* Mobile-only: "New" aligned to the top-right, in line with the role name. */}
            {showNew && <span className={`${s.newBadge} ${s.newBadgeMobile}`}>● New</span>}
          </div>
          {!isEmpty(metaParts) && <div className={s.meta}>{metaParts.join(' · ')}</div>}
          {/* Where it came from — the one fact a manager needs that an candidate
              never does, and the fact the open question about the inactive
              control turns on (see `ListingOrigin`). */}
        </div>

        <div className={`${s.right} ${s.actions}`}>
          {showNew && <span className={`${s.newBadge} ${s.newBadgeDesktop}`}>● New</span>}
          {relative && (
            <span className={`${s.relative} ${js.relativeTone}`}>
              <ClockIcon />
              {relative}
            </span>
          )}

          {/* A status pill when the listing is not live — the only rows All
              shows an owner that it shows no one else. On the board the owner's
              row shows nothing else at rest: everything folds into the ⋯ at the
              end, the reader's presses and the owner's alike (`ListingMenu`).
              On the team profile there is no ⋯ and the row is the public one
              (`ownListing`). */}
          {owned && owned.status !== 'live' && <ListingStatusBadge status={owned.status} />}
          {/* An application has one state, and the clock already reports it
              ("Applied 2d ago") — so an applied row wears no pill. */}
          <div className={s.actionButtons}>
            {!manage && (
              <>
                {/* Refer is the quiet text button on every surface. The two actions
                aren't peers: Apply is what the row is for, Refer is the sideline
                you take when the role is right for someone who isn't you.
                `.link` carries no `neutral`, so `secondary` is the design
                system's quiet text button. It also zeroes padding and min-width,
                which is why `.referButton` — pure horizontal padding for the
                bordered shape Refer used to wear — went with it.

                **Present in every viewer state, and never disabled.** It was
                absent when logged out; it isn't any more — see the note above
                the component for why that reversed. It is not disabled either:
                a dead control tells a stranger the row has something they may
                not have, which is the worst of both readings. The press is
                live and lands where it can be honoured — the referral modal
                with an account, the board's sign-up door without one. */}
                <Button
                  size="s"
                  style="link"
                  variant="secondary"
                  className={js.referTone}
                  onClick={() => (canOpenReferral ? setReferOpen(true) : onReferSignUp?.())}
                >
                  Refer
                </Button>

                <JobShareMenu role={role} teamName={teamName} />

                {/* Save, after Share and before the row's primary: the two icons are
                the row's sidelines, in the order Braintrust and Glassdoor draw
                them, and the bookmark is the last thing before the press that
                the row is for. */}
                {onToggleSave && <JobSaveButton saved={saved} onToggle={onToggleSave} roleTitle={roleTitle} />}

                {/* (The `↗` out to the external posting stood here, on the board
                only. It was removed, and the route it carried was not: the
                drawer's step 1 opens with **Original posting** in its masthead
                (`JobDetailPane`'s `.postingLink`), a labelled link to the same
                URL — so the ad is still one press from the row, via the control
                that already opens the job.

                Narrowed since: that link is **members only** now, so for a
                logged-out visitor the row genuinely is the end of the road to
                the external ad. Deliberate — see the note on `postingHref` — and
                it does not argue for putting the arrow back, because restoring
                it here would reopen on the board exactly the door the drawer
                just closed.

                Worth recording that this glyph was restored once before, after
                being deleted along with the old arrow-as-Apply. That restore was
                right at the time: the row had no other way to reach the ad. It
                does now, and the version that survived is the better one — a
                bare arrow at the end of an action row is a destination nobody
                can name until they press it, where "Original posting" says which
                of the two readings of this job it is. It also takes a fourth
                grey out of a 200px cluster that had no business holding four. */}
                {press ? (
                  /* The row is the press, so the button's place holds the mark that
                 says so. Decorative — the title is the keyboard's door to the
                 same drawer, and it is a real <button>.

                 Apply is not on the row: a title, seniority and location are not
                 enough to decide with, so the row opens the reading step and
                 Apply sits at the bottom of what it applies to. An applied row
                 says so in its clock ("Applied 3d ago") and stays rereadable. */
                  <span className={js.rowChevron} aria-hidden="true">
                    <CaretRightIcon width={16} height={16} />
                  </span>
                ) : applied ? (
                  /* Same slot, same geometry: a row you've applied to must not
                 resize the list around it. Bordered neutral rather than filled
                 primary, because it has stopped being an offer and become a
                 statement of fact — it vacates the row's one call-to-action
                 position without leaving a hole where the button was.
                 `disabled` is the honest semantics (there is nothing left to
                 press); `.appliedButton` takes the design system's disabled
                 *paint* back off, since half-opacity reads as "not available to
                 you yet" rather than "done". */
                  <button
                    type="button"
                    disabled
                    className={clsx(btn.root, btn.small, btn.border, btn.neutral, js.applyButton, js.appliedButton)}
                  >
                    <CheckIcon width={12} height={12} aria-hidden="true" />
                    Applied
                  </button>
                ) : (
                  /* An anchor wearing Button's classes rather than a <Button>: this
                 opens an external posting, so it has to stay a real link (new
                 tab, middle-click, copy address). `Button` renders a <button>
                 and nesting one inside an <a> is invalid. */
                  <a
                    className={clsx(applyClassName ?? [btn.root, btn.small, btn.fill, btn.primary], js.applyButton)}
                    aria-label={`Apply to ${roleTitle}`}
                    {...linkProps}
                  >
                    Apply
                  </a>
                )}
              </>
            )}

            {manage && (
              <>
                <ListingMenu
                  meta={manage.meta}
                  role={role}
                  teamId={teamId}
                  teamName={teamName}
                  source={source}
                  onViewJob={onViewJob ? () => onViewJob(role) : undefined}
                  postingHref={typeof linkProps.href === 'string' ? linkProps.href : undefined}
                  onRefer={() => (canOpenReferral ? setReferOpen(true) : onReferSignUp?.())}
                  onSetStatus={manage.onSetStatus}
                  onDelete={() => setConfirmDelete(true)}
                />
                <ConfirmDialog
                  isOpen={confirmDelete}
                  title="Confirm Delete"
                  desc={`Are you sure you want to delete the job ${roleTitle}?`}
                  onClose={() => setConfirmDelete(false)}
                  onConfirm={() => {
                    setConfirmDelete(false);
                    manage.onDelete();
                  }}
                  confirmTitle="Delete"
                />
              </>
            )}
          </div>
        </div>
      </div>

      <ReferModal
        open={referOpen}
        onClose={() => setReferOpen(false)}
        role={role}
        teamId={teamId}
        teamName={teamName}
        source={source}
        jobReferEmail={team?.jobReferEmail}
        teamLogoUrl={team?.logoUrl}
      />
    </>
  );
}
