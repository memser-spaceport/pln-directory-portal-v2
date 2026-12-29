'use client';

/**
 * Job Board — faithful mocked copy of production /jobs.
 *
 * REUSE MAP (import verbatim, never copy CSS):
 *  - DashboardPagesLayout            @/components/core/dashboard-pages-layout/DashboardPagesLayout  (two-pane shell)
 *  - SortDropdown                    @/components/common/filters/SortDropdown                        (toolbar sort)
 *  - FiltersSidePanel / FilterSection / GenericCheckboxList / SearchInput  @/components/common/filters/*  (filter rail)
 *  - useGetFocusTags / TagsList / RoleRow Icons + *.module.scss (1:1)      @/components/page/jobs/TeamGroupCard/*
 *  - ArrowUpRightIcon                @/components/icons/ArrowUpRightIcon                             (leaves-the-page glyph)
 *  - jobs.utils (getJobDate, seniority sort, workplace helpers)            @/utils/jobs.utils
 *  - JobsContent.module.scss         @/app/jobs/(jobs-page)/@content/JobsContent.module.scss         (root/toolbar/list/title CSS, 1:1)
 * COPY-SIMPLIFY (prototype-local, mock store):
 *  - JobBoardFilterView   ← JobsFilterBody + FiltersContent   (react-query facets → mock facets)
 *  - mockJobsFilterStore  ← useJobsFilterStore                (Zustand + URL sync → external store)
 *  - JobTeamGroupCard     ← TeamGroupCard   (forked to render JobReferRoleRow; reuses its SCSS 1:1)
 *  - JobReferRoleRow      ← ReferRoleRow    (forked to add the "Refer" button; reuses its SCSS 1:1;
 *                                            keeps the production ReferMenu share icon alongside)
 *  - ReferModal           (new)             pick a member, pick who hears about it, send a drafted
 *                                            referral. Chrome = Demo Day's "Make an intro" modal
 *                                            (ReferCompanyModal.module.scss) inside production
 *                                            Modal; fields = FormSelect / FormTextArea. Mocked.
 * THE APPLY FLOW (what this entry is asking about):
 *  A logged-out visitor sees exactly what a member sees, so signing in has to buy them something
 *  real. The exchange offered here: **apply in one click.** Your profile is the reusable half of
 *  every application, so once it exists, applying to any of the roles on this board is a cover
 *  letter and nothing else.
 *
 *  This replaced an earlier *matching* answer to the same question — tell the board what you're
 *  looking for, and it sorts around you and badges the fits "Matches you". That is gone: the badge,
 *  the "Best match for me" sort, the nudge strip and the preferences modal with it. Two reasons.
 *  A re-sorted list is a weak payoff for an account — you can see the whole board either way, so
 *  nothing actually changed for the person. And the looking-for-work axes already have a permanent
 *  home at `/settings/job-alerts` (the `settings-contact-details` entry edits exactly those four
 *  fields), so the board was collecting them twice. What the board is uniquely placed to ask for is
 *  the thing you need *at the moment you press Apply*.
 *
 *  - viewerState          (rewritten)       `RoleCriteria` is now only the filter rail. `MemberProfile`
 *                                            is the new object, and it is production's member record
 *                                            rather than a job-board form: an Experience list
 *                                            (`ExperienceEntry`, field-for-field production's
 *                                            `TEditExperienceForm`), plus skills, bio and location.
 *                                            `isProfileComplete` is the one rule that gates Apply —
 *                                            **an answered job search status, and nothing else** —
 *                                            stated once and read from everywhere. It was one
 *                                            experience entry until review: an entry is something
 *                                            most real profiles already carry, while the status is
 *                                            the one answer only this flow can collect and the one
 *                                            that decides whether founders see the profile at all.
 *                                            The current role was the second half until it was
 *                                            dropped too — it is the same class of answer as an
 *                                            entry, so the same argument retired it.
 *                                            The role joined it because an application has to say
 *                                            what you do now, and it is one field the header card
 *                                            was already asking for.
 *  - SignInBanner         (new)             the logged-out ask, wearing production's home banner
 *                                            (components/page/home/Welcome, SCSS imported verbatim)
 *                                            so signing in looks the same here as at /home. Its
 *                                            headline is the offer, with the *filtered* role count
 *                                            in it, so narrowing the rail narrows the number rather
 *                                            than making it a lie. Once the rail IS narrowed the
 *                                            banner condenses to one line and pins under the header
 *                                            (desktop): the standing offer, still in view.
 *  - JobApplyFlowDrawer   (new)             **the whole application, in one drawer with a step rail.**
 *                                            Review job → Your profile → Application, and the last
 *                                            step's footer button is Apply. This replaced three
 *                                            surfaces — a description drawer, a profile drawer and a
 *                                            centred apply modal — that the board handed to each
 *                                            other through four pieces of state, one of which existed
 *                                            only to carry a half-written cover letter across the
 *                                            seams. None of that was visible to the person, which was
 *                                            the problem: Apply opened an unknown number of dialogs
 *                                            in an unknown order, and no screen said how many were
 *                                            left. On mobile it is a page (`fullScreen` + `noBlur`
 *                                            under 768), which also fixes the 640–767 band where a
 *                                            720px drawer overflowed the viewport.
 *                                            **The profile step is skipped, not hidden**: a finished
 *                                            profile sends Apply straight to the letter, and step 2
 *                                            carries a check from the first frame — that mark is the
 *                                            evidence for "nothing to refill", and it gives
 *                                            `Edit profile` somewhere on screen to go.
 *                                            **And the visitor with no account walks the same rail.**
 *                                            Step 2 becomes "Your details" — `JobAccountPane`, the
 *                                            form that opens the account — and the final Apply opens
 *                                            it and files the application in one press. Nothing is
 *                                            created before that press, so abandoning at the letter
 *                                            costs nothing; the old shape registered you at the end
 *                                            of a sign-up modal and left an orphan account behind
 *                                            anyone who changed their mind. Three positions for
 *                                            everyone, one label that moves.
 *  - ApplyFlowSteps       (new)             the rail, transcribed from `pl-design-system/components/
 *                                            Steps` — the DS's own horizontal stepper, which had no
 *                                            consumer anywhere and cannot be imported because
 *                                            tsconfig excludes that package. Values 1:1, colour layer
 *                                            translated to token/fallback pairs. NOT the repo's
 *                                            dominant vertical dot-and-rail stepper: that one reports
 *                                            a process running on someone else's clock, this one is a
 *                                            position in a sequence you are walking.
 *  - JobDetailPane        (was a drawer)    step 1: the job, read in the app. Description mocked —
 *                                            production's job records carry no body, which is why the
 *                                            board has always linked out. That link survives here, in
 *                                            the masthead — and only for a signed-in reader, since it
 *                                            is the one door out of the account this flow is for.
 *  - JobProfilePane       (was a drawer)    step 2: the member profile itself, card for card, on
 *                                            production's `DetailsSection` chrome. **The private
 *                                            job-search status is the whole requirement**, so its card
 *                                            is first and marks itself while it is unanswered; the
 *                                            current role, experience, project contributions, skills,
 *                                            bio and location refine a read that is already possible
 *                                            without them. Teams was cut —
 *                                            it duplicates an Experience entry's "Team or
 *                                            Organization" field. `PendingApprovalSteps`, the account
 *                                            stepper, is **rendered again** for a pending member — the
 *                                            argument that retired it (approval had stopped gating
 *                                            applying) expired when the gate came back. Horizontal
 *                                            now, on the same axis as the flow rail; what keeps the
 *                                            two apart is place and vocabulary — chrome vs content,
 *                                            numbered circles vs check-discs on a wire. The board
 *                                            still shows the account story in `PendingApprovalBanner`.
 *  - JobApplicationPane   (was a modal)     step 3: who on the hiring team receives it (an overlapping
 *                                            facepile of the leads, each name linking to their
 *                                            profile), your profile read back so you can see what is
 *                                            being sent — name, the current-role line, its dates and
 *                                            your skills, not the whole history and never the private
 *                                            status — an `Edit profile` escape that is now a step
 *                                            change rather than a teardown, and a required cover
 *                                            letter. The letter is required because without it
 *                                            "one-click apply" would send thirteen identical
 *                                            applications and mean nothing to anyone reading them.
 *                                            There is no fourth step confirming the send: the board
 *                                            behind it flips the row to "Applied".
 * GATED: **sending an application**, and only that. Two rules stand in front of it.
 *  1. An application has to carry a complete profile (an answered job search status — the current
 *     role stood here too and no longer does), because a one-click application sends the team your
 *     profile instead of a form. This one is never a refusal — a stranger satisfies it in one pane,
 *     a member on one card, and
 *     the middle step exists to finish it.
 *  2. The account has to be approved. A PL review stands in front of the first application, which
 *     means a visitor who arrives on a role opens an account here and comes back to apply once the
 *     email lands. Step 2 is where a first visit ends.
 *  Everything else stays open at every stage: every role, every detail, the posting itself, and the
 *  profile — which is editable while a review runs, because it is the one useful thing to do
 *  meanwhile. Nothing on the board was ever hidden from a logged-out visitor and still isn't.
 *  NOTE: rule 2 has now been removed and restored once. It was dropped on the argument that the PL
 *  review "runs alongside" and governs the rest of the network rather than this board — which made
 *  the flow's last press open a stranger's account and send their letter together. That press was
 *  the hole: a brand-new account is under review from the moment it exists, so the account skipping
 *  the review most reliably was the one the rule was written for. Restoring the gate meant restoring
 *  both halves of `canApply` (`loggedIn && !pendingApproval`), splitting that press into
 *  `onCreateAccount` and `onSubmitApplication`, and putting the wait back into four pieces of copy:
 *  `BoardBanners` (both states), the flow footer (review and profile steps), `JobProfilePane`'s lede
 *  and `VIEWER_NOTE`. If it is ever dropped again, those are the four.
 * SHARED (prototypes/entries/nav-shared/, no registry entry — like follow-shared/):
 *  - PrototypeNavBar + PrototypeMobileNav   copies of the production navbar / bottom bar carrying the
 *                                            proposed **Home** item with an unread dot — first in the
 *                                            desktop row, centre slot of the five-item mobile bar
 *                                            (Directory · Events · Home · Demo Day · More, with PL
 *                                            Infra displacing Events for viewers who have it). Hides
 *                                            the inherited real header while loaded. Shared with the
 *                                            newsfeed-discovery entry, where the item is argued in full.
 * SHARED (prototypes/entries/news-shared/, no registry entry — like follow-shared/):
 *  - TeamUpdatesLink      (default)         the card's news signal: "N new posts" on the name row,
 *                                            linking to the team's stories in the feed. Same badge
 *                                            the teams grid and member profile wear, in the feed's
 *                                            own noun — a door has to name what's behind it, and
 *                                            what's behind it is posts, not the board's job posts.
 *  - TeamUpdateStrip + mockTeamNews         the alternative kept on the version switch: the team's
 *                                            latest story told rather than counted —
 *                                            headline, two-line summary and the production NewsCard
 *                                            meta line, with "+N more updates" carrying the count
 *                                            the old badge showed. The story's age picks the
 *                                            destination: new goes to the feed at that story, old
 *                                            opens the feed's own FeedDetailModal in place. Never
 *                                            `?team=` — scoping the feed answers a question nobody
 *                                            clicking one headline asked, and leaves a filter to
 *                                            undo.
 *  - RecipientPicker      (new)             one "type a name or email" field: hiring team grouped
 *                                            first with role lines, external addresses added from
 *                                            the same menu. react-select Creatable wearing
 *                                            FormMultiSelect's chrome (no production select can
 *                                            order, describe AND create).
 * OMITTED vs production: Focus Area tree filter, job-alert banner/indicator, infinite scroll,
 *  analytics, mobile filter sheet. Data is mocked; no API/react-query calls.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';

import DashboardPagesLayout from '@/components/core/dashboard-pages-layout/DashboardPagesLayout';
// Production's toast — `ToastContainer` is mounted in the root layout, which wraps
// prototype routes too, so this renders through the real react-toastify instance
// and the real `Toast` shell. Same call this prototype's ReferModal already makes.
import { toast } from '@/components/core/ToastContainer';
import { SortDropdown, type SortOption } from '@/components/common/filters/SortDropdown';
import { JOBS_SORT_OPTIONS } from '@/services/jobs/constants';
import { PENDING_SAVE_STORAGE_KEY } from '@/services/job-alerts/constants';
import { getJobDate, seniorityDisplayLabel, workplaceTypeDisplayLabel } from '@/utils/jobs.utils';
import { URL_QUERY_VALUE_SEPARATOR } from '@/utils/constants';
import { FILTER_VALUE_SEPARATOR, FILTER_VALUE_SEPARATOR_ENCODED } from '@/constants/filters';
import type { IJobRole, IJobTeam, IJobTeamGroup, JobsSortKey } from '@/types/jobs.types';

// Reuse the production content shell styling 1:1 (root / toolbar / title / list).
import contentCss from '@/app/jobs/(jobs-page)/@content/JobsContent.module.scss';
// Submit a Deal's toolbar door, verbatim: the filled 8px button with the plus
// glyph that `DealsToolbar` draws beside its sort. The job board's "Submit a
// job" is that control with a different label, so it wears that stylesheet.
import deals from '@/components/page/deals/DealsToolbar/DealsToolbar.module.scss';

import { PrototypeNavBar, type JobsMenuRow } from '../nav-shared/PrototypeNavBar';
import { JobsIcon } from '@/components/core/navbar/components/icons';
import { CandidatesIcon } from './icons';
import { PrototypeMobileNav } from '../nav-shared/PrototypeMobileNav';
import { getTeamNews } from '../news-shared/mockTeamNews';

// Reuse the newsfeed prototypes' switch chrome so prototype-only controls look
// the same across the category (newsfeed and newsfeed-discovery import it too).
import v0 from '../newsfeed-v0/NewsfeedV0.module.scss';

import { MOCK_JOB_GROUPS } from './mocks';
import { useMockJobsFilterStore } from './mockJobsFilterStore';
import { FOCUS_PARAM, JobBoardFilterView } from './JobBoardFilterView';
import { AppliedFilterChips, type AppliedChip } from './AppliedFilterChips';
import { JobBoardMobileFilters } from './JobBoardMobileFilters';
import { JobTeamGroupCard, type JobCardNewsVariant } from './JobTeamGroupCard';
import { OpenRoleRow } from './OpenRoleRow';
import { openRoleFor, type OpenInterest } from './openRoles';
import { SCOPE_APPLIED, SCOPE_PARAM } from './JobBoardScopeTabs';
import { SAVED_PARAM } from './JobBoardSavedFilter';
// Saving — the bookmark and the store come from the `saving` entry (same store,
// `save-shared`, so a role kept here is kept there). The *scope* follows
// production (LAB-2629, 2026-09-25): Saved is a checkbox in the rail's
// "My Activity" section, not a tab. The `saving` entry keeps its tab.
import { useSavedItems } from '../save-shared/savedItems';
import { FollowToast } from '../follow-shared/FollowToast';
// `.toastLink` — the saving entry's own rule, imported rather than restated.
import sp from '../saving/SavingPrototype.module.scss';
// The team's candidates page — the team profile's own, mounted here as the
// destination of the owner rows' count line. See `candidatesView`.
import { TeamCandidatesPage, type CandidatesTab } from '../team-profile/TeamCandidatesPage';
import {
  CandidatePoolFilters,
  CandidatePoolList,
  CandidatePoolMobileFilters,
  CandidateProfilePage,
  useCandidatePool,
} from './CandidatePoolPage';
import { POOL_SORT_OPTIONS, type PoolSort } from './candidatePool';
import btn from '@/components/common/Button/Button.module.scss';
import {
  candidatesForRole,
  criteriaForRole,
  interestedForRole,
  suggestedForRole,
  visibleSuggestedForRole,
} from './boardCandidates';
import { SubmitJobModal, type SubmittedJob } from './SubmitJobModal';
import { CandidatesAnnouncementModal } from './CandidatesAnnouncementModal';
import { CandidatesVisibilityModal } from './CandidatesVisibilityModal';
import { PoolAgentHost } from './poolAgent';
import {
  canManageTeam,
  canSubmitJobs,
  LEAD_TEAM_UID,
  MOCK_UNLISTED_ROLES,
  SUBMIT_PARAM,
  seedListingMeta,
  type ListingMeta,
  type ListingStatus,
} from './listings';
import { VIEWER_NAME } from './profile/viewerIdentity';
import { SignInBanner } from './SignInBanner';
import {
  ProfileNudgeBanner,
  PendingApprovalBanner,
  NewCandidatesBanner,
  CandidatesVisibilityBanner,
} from './BoardBanners';
import { JobApplyFlowDrawer, type ApplyFlowStepId } from './JobApplyFlowDrawer';
import { JobSignUpModal, type JobSignUpDetails } from './JobSignUpModal';
// DELETE WITH: the `design-canvas/` folder.
import { parseResultFor } from '../profile-shared/ExperienceImport/parseMocks';
import { readCanvasState, type CanvasStateSpec } from './canvasStates';
import { ApplicationEmailPreview } from './email/ApplicationEmailPreview';
import type { ApplicationEmailInput } from './email/applicationEmail';
import {
  EMPTY_PROFILE,
  isViewerSignedIn,
  isTeamLeadViewer,
  profileForViewer,
  FILLED_PROFILE,
  type BoardViewer,
  isJobAspirant as viewerIsJobAspirant,
  hasCriteria,
  isProfileComplete,
  roleMatches,
  summariseProfile,
  type MemberProfile,
  type RoleCriteria,
} from './viewerState';
import s from './JobBoardPrototype.module.scss';

/**
 * How the cards carry a team's news: the teams grid's own chip on the name row —
 * unread dot, neutral grey, the feed's noun — linking to the team's stories
 * there. Says how much is waiting, not what it is.
 *
 * This was a four-way switch while the placement was open (`inline`, `line` and
 * `full` put the latest headline next to the name, after the roles, or with a
 * description). It's settled, so the alternatives are gone rather than parked
 * behind a control — a review switch left up after the decision invites the
 * decision to be re-litigated every time someone opens the page.
 * `JobCardNewsVariant` still types the other three; only this page's choice is
 * fixed.
 */
const NEWS_VARIANT: JobCardNewsVariant = 'count';

/**
 * One filled specimen of the application email, for the `?email=1` review
 * surface.
 *
 * Every value is read off the board's own mocks rather than typed here, so the
 * specimen cannot drift from the roles on screen — except the two the mock has no
 * source for: the recipient, and the letter.
 *
 * The recipient is a constant rather than the live `useTeamMembers` lookup on
 * purpose. That hook hits the real directory, and a review surface for *copy*
 * should render the same words every time it is opened rather than whatever the
 * API returns today — the apply modal is where the live leads are already shown.
 *
 * The letter is written the way the template assumes letters are written: naming
 * this role, from someone who read the posting. A lorem-ipsum specimen would make
 * the one part of the email a human wrote look like the part that matters least.
 */
const SAMPLE_ROLE_GROUP = MOCK_JOB_GROUPS.find((g) => g.team.name === 'Filecoin Foundation') ?? MOCK_JOB_GROUPS[0];

const SAMPLE_APPLICATION_EMAIL: ApplicationEmailInput = {
  recipientName: 'Clara Tsao',
  roleTitle: SAMPLE_ROLE_GROUP.roles[0].roleTitle,
  teamName: SAMPLE_ROLE_GROUP.team.name,
  profile: FILLED_PROFILE,
  coverLetter:
    'I built the transport layer this role touches — QUIC upgrade paths at Lattice, and the libp2p maintainer seat before that. Ecosystem growth here means talking to the teams already shipping on it, which is the half I have been doing informally for two years.',
  profileUrl: 'os.pl.xyz/members/cldvommb409tlu21kradd3rpm',
};

/**
 * Which viewer the mobile bottom bar is drawn for. Named after what the person
 * has, not after the slot that moves — "PL Infra viewer" is a fact about the
 * account; which of Events or PL Infra ends up in slot two is the consequence.
 */
/** The entry states the apply flow branches into — see `BoardViewer`. */
const VIEWER_OPTIONS: Array<{ value: BoardViewer; label: string }> = [
  { value: 'logged-out', label: 'Logged out' },
  /* (`Signed up through modal` stood here — a second signed-out state whose
      account step opened pre-filled. Removed: signing up through the header door
      produces an account, and an account waiting on the PL team is the tab
      below. The completeness tick it existed to show went with it, to there. */
  /* (`Signed up, pending approval` stood here as a tab. Removed 2026-09-09: the
     state survives — the account step's PL-team tick still lands on it — but as
     a tab it was one more state to explain before the ones under review.) */
  /* Beside `pending-approval`, not after it. These two are the two things
     "signed up" can mean on this board — join a team, or come looking for work —
     and only one of them waits on anyone. Putting the aspirant third would read
     as the approval coming through, which is the one thing it is not. */
  { value: 'job-aspirant', label: 'Signed up as job aspirant' },
  { value: 'profile-incomplete', label: 'Signed in, profile empty' },
  { value: 'profile-ready', label: 'Signed in, profile ready' },
  /* Last, because the row reads as a sequence: no account → waiting → signed in
     with nothing → signed in and ready → been and applied. Each tab is the next
     thing that happens to the same person. */
  { value: 'applied', label: 'Already applied' },
  /* After the sequence, not in it: these two are not later moments of the same
     person, they are the board seen by someone who owns listings on it. See
     `BoardViewer`. */
  { value: 'team-lead', label: 'Team admin' },
  /* The same lead once people have applied — the next thing that happens to
     them, the way `applied` follows `profile-ready`. */
  { value: 'team-lead-candidates', label: 'Team admin, has candidates' },
  { value: 'directory-admin', label: 'Directory admin' },
];

const VIEWER_NOTE: Record<BoardViewer, string> = {
  'logged-out':
    'No account. View job opens the posting with no rail: the masthead, a “What your profile unlocks” card, and a footer offering both doors — the team’s own site, or Create profile. Create profile is one form (account details and job search status), and the press lands back on the same job as a job aspirant: an “I’m interested” strip under the masthead and Apply on team site in the footer. Ticking “I work at a PL network startup” still makes a pending account instead.',
  'pending-approval':
    'Signed up — through the modal or the flow — and waiting on the PL team. Browsing and the profile work exactly as they do for an approved member; applying is the one thing that waits, and the flow sends them to the team’s own site instead. Both presses that leave carry a tick first, and it is one tick: “I’ve reviewed my profile” beside Continue to apply on the job, “My profile is complete” beside the same press on the profile step.',
  'job-aspirant':
    'Signed up to find work, not to join a team — so there is nothing for the PL team to approve. They do not apply through this board: the posting opens with no rail, an “I’m interested” strip under the masthead (the press flips it to “The team will see it if you’re a match”, with Undo), and one footer button to the team’s own site. The profile they made is what founders are shown when the two match.',
  'profile-incomplete':
    'Signed in with nothing filled in. The ask moves from “sign in” to “update your profile”, and Apply opens the drawer on the job search status, which is the one required answer.',
  'profile-ready':
    'Signed in, profile already good. Apply goes straight to the cover letter — the modal reads the profile back, so a drawer in front of it would be showing the same thing twice.',
  applied:
    'The returning member: two applications already sent. The Applied tab has a count and a list, and each row reads “Applied Nd ago” in its clock — an application has one state, applied, and wears no pill. The rest of the board carries on as normal.',
  'team-lead':
    'Admin of Filecoin Foundation. Two things change and nothing else: “Submit a role” in the toolbar (the Submit a Deal door — a modal, then review by the PL team before it goes live), and their own team’s card showing its listings in every state — one in review, the live ones, one taken down — each row with a status pill when it is not live and a ⋯ menu holding Mark inactive / Bring back and Delete. Every other card is the public board.',
  'team-lead-candidates':
    'The same admin of Filecoin Foundation, once people have applied. The banner slot says how many candidates are new and on which roles, with Review candidates leading to the team’s candidates page (the team profile’s own page, mounted here with Back to job board). Their rows carry the candidates line — faces, count, “● N new” — inside the role’s card, including the listing they took down, which keeps the one person who applied while it was live. Everything else is the Team lead view.',
  'directory-admin':
    'The same door and menu, on every team’s card. The form gains one field — which team — and every card shows its listings in every state, so the admin sees libp2p’s pending submission beside Filecoin’s. Open question kept open: whether an admin’s own submission still waits on review, or goes live on submit.',
};

/**
 * What the `applied` viewer arrives having already done.
 *
 * Two roles from one team rather than one from each: applying twice to the same
 * hiring team is the ordinary case on a board grouped by team, and it makes the
 * Applied tab's own grouping visible — one card with two rows, rather than two
 * cards with one row each, which would look like an unfiltered board.
 *
 * Read off `MOCK_JOB_GROUPS` rather than typed as uids, so a rename or reorder in
 * the mocks can't leave this pointing at roles that no longer exist.
 */
const SEEDED_APPLICATION_ROLES = (
  MOCK_JOB_GROUPS.find((g) => g.team.name === 'Filecoin Foundation') ?? MOCK_JOB_GROUPS[0]
).roles.slice(0, 2);

const SEEDED_APPLICATION_LETTERS = [
  'I built the transport layer this role touches — QUIC upgrade paths at Lattice, and the libp2p maintainer seat before that. Ecosystem growth here means talking to the teams already shipping on it, which is the half I have been doing informally for two years.',
  'Most of my last two years has been grants-adjacent: scoping the work, writing the briefs, and chasing the reporting nobody enjoys. I would rather do it somewhere the grants are the product.',
  'Two years on FVM actors at Lattice, most of it the storage-market contracts. I know the audit surface this role inherits because I wrote half of it.',
];

/**
 * The seeded applications, built fresh each time the viewer is selected.
 *
 * **Backdated on purpose.** `appliedAt` is normally stamped at submit, so it is
 * always "just now" — true, and useless for reviewing a list whose whole job is
 * to carry a chronology. Two applications both reading "0d ago" would make the
 * date look like decoration. These land 2 and 9 days back, which is also what
 * the board's own role dates do (`mocks.ts` generates every posting relative to
 * now for the same reason).
 *
 * A function rather than a constant: the offsets are relative to the moment the
 * tab is picked, and a module constant would freeze them at import.
 */
function seededApplications(): Map<string, JobApplication> {
  const daysAgo = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString();
  };
  const offsets = [2, 9];

  return new Map(
    SEEDED_APPLICATION_ROLES.map((role, i) => [
      role.uid,
      {
        coverLetter: SEEDED_APPLICATION_LETTERS[i] ?? '',
        appliedAt: daysAgo(offsets[i] ?? 1),
        withCv: true,
      },
    ]),
  );
}

function decodeMulti(raw: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(URL_QUERY_VALUE_SEPARATOR)
    .map((r) => r.trim().replaceAll(FILTER_VALUE_SEPARATOR_ENCODED, FILTER_VALUE_SEPARATOR))
    .filter(Boolean);
}

/** Exact inverse of `decodeMulti`. Same `join('|')` production's
 *  `filterStateToURLSearchParams` writes, so the replayed rail is byte-identical
 *  to one the person had narrowed by hand. */
function encodeMulti(values: string[]): string {
  return values
    .map((v) => v.replaceAll(FILTER_VALUE_SEPARATOR, FILTER_VALUE_SEPARATOR_ENCODED))
    .join(URL_QUERY_VALUE_SEPARATOR);
}

const CRITERIA_KEYS = ['roleCategory', 'seniority', 'workplaceType', 'location'] as const;

/**
 * A role plus the team that posted it — what the apply flow has to carry between
 * pressing Apply and sending the letter, possibly across a sign-in and a drawer.
 * The card hands the row only the role, so the team is looked up here.
 */
interface ApplyTarget {
  role: IJobRole;
  teamName: string;
}

/**
 * Every listing's state and origin at the start of a session, and the roles the
 * public board does not carry. Functions, not constants: the seeds' dates are
 * relative to now, and picking a viewer rebuilds the board from scratch.
 */
const initialListings = (): Map<string, ListingMeta> =>
  seedListingMeta(MOCK_JOB_GROUPS.map((g) => ({ teamUid: g.team.uid, roles: g.roles })));
const initialUnlisted = (): Map<string, IJobRole[]> => new Map(Object.entries(MOCK_UNLISTED_ROLES));

/**
 * The lead's own listing in a given state, for the canvas frames of the drawer
 * as its owner sees it. Read off the seeds so the three frames name the three
 * roles the Manage tab actually shows.
 */
/** The network's own org — pinned to the top of the board and given its own
 *  section heading. One predicate for both, so the pin and the heading cannot
 *  disagree about which card is first. */
function isProtocolLabsGroup(group: IJobTeamGroup): boolean {
  return group.team.name.trim().toLowerCase() === 'protocol labs';
}

function managedSampleRole(status: ListingStatus): IJobRole | null {
  const meta = initialListings();
  const pool = [
    ...(MOCK_JOB_GROUPS.find((g) => g.team.uid === LEAD_TEAM_UID)?.roles ?? []),
    ...(MOCK_UNLISTED_ROLES[LEAD_TEAM_UID] ?? []),
  ];
  return pool.find((r) => meta.get(r.uid)?.status === status) ?? null;
}

/**
 * One sent application. The letter is what went; `appliedAt` is what the Applied
 * tab reads to say how long ago it went. ISO, like every other date on the board,
 * so `getJobDate`'s own formatting helpers can read it.
 *
 * **An application has one state: applied.** Nothing here records whether the
 * team has opened it or whether the listing is still live, and the row wears no
 * status pill — the clock's "Applied Nd ago" is the whole report. The team's
 * candidates page keeps its own unread tint (`seenIds` there); that fact is not
 * read back to the candidate.
 */
interface JobApplication {
  coverLetter: string;
  appliedAt: string;
  /**
   * Whether a CV went with it. A boolean, not a copy of the file: the team
   * sees the profile's *current* CV, so a record here that froze the file name
   * would say something the email no longer does once the member replaces or
   * removes it. (Whether applications should snapshot instead is a backend
   * question this prototype names rather than answers — see the design note.)
   */
  withCv: boolean;
}

export default function JobBoardPrototype() {
  // Reused filter components are base-ui / react-hook-form (client-only). Gate on
  // mount so SSR === first client render (avoids hydration mismatch). Mock dates
  // are also computed client-side only, for the same reason.
  const [mounted, setMounted] = useState(false);

  const { params, setParam, setAllParams } = useMockJobsFilterStore();

  /* The return leg of the sign-in round-trip, mirroring production's own replay
     (`JobsContent.tsx`: read the key, remove it, put the filter state back into
     the URL). `onSignIn` below writes the stash; without this it was write-only,
     so a visitor who narrowed the rail, signed in and came back landed on an
     unfiltered board being asked what they were looking for — the one question
     they had already answered. Read once, on mount, then drop the key. */
  useEffect(() => {
    setMounted(true);

    /* The apply modal's "Edit profile" opens this route in a new tab with the
       viewer it was opened from and `profile=1`. Honoured here so the tab lands
       on the profile rather than on a logged-out board — the whole point of the
       new tab is that the letter behind it survives, and a tab that opens on the
       wrong person's board would have to be navigated back to be any use.
       Prototype scaffolding: in production this is one signed-in account and the
       parameter would only need to say "open the profile". */
    try {
      const q = new URLSearchParams(window.location.search);
      const asViewer = q.get('viewer') as BoardViewer | null;
      if (asViewer && VIEWER_OPTIONS.some((o) => o.value === asViewer)) {
        setViewer(asViewer);
        setIsLoggedIn(isViewerSignedIn(asViewer));
        setProfile(profileForViewer(asViewer));
        // Same seeding as the switcher, so `?viewer=applied` lands on the state
        // the tab shows rather than on an empty version of it.
        if (asViewer === 'applied') setApplications(seededApplications());
      }
      if (q.get('profile') === '1') openProfileEditor();
      /* `?submit=<teamUid>`: the door on that team's own profile. The form
         opens at once, for the team named — a lead now leads *that* team (the
         board's fixture lead is Filecoin Foundation; the profile they came
         from need not be), and an admin's select is preset to it. See
         `submitJobHref` for why the profile has a door at all. */
      const submitFor = q.get(SUBMIT_PARAM);
      if (submitFor) {
        if (asViewer && isTeamLeadViewer(asViewer)) setLeadTeamUid(submitFor);
        setSubmitTeamUid(submitFor);
        setSubmitOpen(true);
      }
      /* `?email=1` opens the review surface for the email the hiring team gets
         when someone applies — see `email/ApplicationEmailPreview`. A parameter
         rather than a control on the board, because it is not part of the
         product: it renders an artifact that leaves the product entirely, and a
         button for it would put a reviewer's tool in an candidate's flow. */
      if (q.get('email') === '1') setEmailPreviewOpen(true);
      if (q.get('view') === 'candidates') setPoolOpen(true);

      /* DELETE WITH: the `design-canvas/` folder.
         Seed the filter rail from the URL.

         `useMockJobsFilterStore` is a module-level store that starts as an EMPTY
         URLSearchParams and never reads the address bar, so until now the rail,
         the search box, the sort and the scope tab were reachable only by
         clicking. That made four states impossible to link to — narrowed,
         searched, narrowed to nothing, and the Applied tab — which is four
         frames the canvas could not hold.

         Production's own board IS URL-synced (`JobsContent` reads the filter
         state out of the query), so this makes the mock behave like the thing it
         mocks rather than inventing a behaviour. The sessionStorage replay below
         still wins when it has something, because that is the sign-in round trip
         putting back what the person had already chosen. */
      const seeded = new URLSearchParams();
      for (const key of ['q', 'sort', SCOPE_PARAM, SAVED_PARAM, FOCUS_PARAM, ...CRITERIA_KEYS]) {
        const value = q.get(key);
        if (value) seeded.set(key, value);
      }
      if (Array.from(seeded.keys()).length) setAllParams(seeded);

      /* DELETE WITH: the `design-canvas/` folder.
         The design canvas photographs real routes, so the overlays it holds
         frames of have to be reachable at a URL — see `canvasStates.ts` for why
         this is separate from the parameters above. Applied last and on top of
         whatever `?viewer=` seeded, so a state says only what it changes. */
      const pinned = readCanvasState(window.location.search);
      if (pinned) {
        setCanvasPin(pinned);
        if (pinned.viewer) {
          setViewer(pinned.viewer);
          setIsLoggedIn(isViewerSignedIn(pinned.viewer));
          setProfile(profileForViewer(pinned.viewer));
          if (pinned.viewer === 'applied') setApplications(seededApplications());
        }
        /* One role for every pinned frame, so the sign-up form and every step
           of the flow name the same job — frames of one application rather than
           unrelated ones. The manager's frames are the exception by design:
           they open the lead's own listing in the named state, which is a
           different Filecoin role per state. */
        const managedRole = pinned.manageJob ? managedSampleRole(pinned.manageJob) : null;
        const job = { role: managedRole ?? SAMPLE_ROLE_GROUP.roles[0], team: SAMPLE_ROLE_GROUP.team };
        if (pinned.signUp) setSignUp(true);
        if (pinned.submitJob) setSubmitOpen(true);
        if (pinned.flow) {
          setFlow({ job });
          setFlowStep(pinned.flow);
        }
      }
    } catch {
      /* no search params to read — the board just opens in its default state */
    }

    try {
      const raw = window.sessionStorage.getItem(PENDING_SAVE_STORAGE_KEY);
      if (!raw) return;
      window.sessionStorage.removeItem(PENDING_SAVE_STORAGE_KEY);

      const pending = JSON.parse(raw) as Partial<RoleCriteria>;
      const restored = new URLSearchParams();
      for (const key of CRITERIA_KEYS) {
        const values = pending[key];
        if (Array.isArray(values) && values.length) restored.set(key, encodeMulti(values));
      }
      if (Array.from(restored.keys()).length) setAllParams(restored);
    } catch {
      /* storage unavailable or the stash is unreadable — the board just opens
         unnarrowed, which is the state it would have been in anyway */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Who's looking, and what the board knows about them. Prototype scaffolding
  // stands in for the cookie read; everything downstream is the real decision.
  /* Which of the four entry states the board is being reviewed in. `isLoggedIn`
     and `profile` are derived from it on selection rather than tracked in
     parallel, so the switch can't put the page in a combination that doesn't
     exist — signed out with a filled profile, say. */
  const [viewer, setViewer] = useState<BoardViewer>('logged-out');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [profile, setProfile] = useState<MemberProfile>(EMPTY_PROFILE);
  /** Which team the `team-lead` viewer leads — the fixture's, unless they
   *  arrived from another team's profile. See `managedTeamUids`. */
  const [leadTeamUid, setLeadTeamUid] = useState(LEAD_TEAM_UID);
  const manages = useCallback((teamUid: string) => canManageTeam(viewer, teamUid, leadTeamUid), [viewer, leadTeamUid]);

  /** Signed up, waiting on the PL team. Browsing is fine; applying is not. */
  const isPendingApproval = viewer === 'pending-approval';
  const isJobAspirant = viewerIsJobAspirant(viewer);

  /* DELETE WITH: the `design-canvas/` folder. Held rather than applied and
     dropped, because two of its fields describe how the sign-up form should
     render (filled in, or refused) rather than what to open — and the form is
     mounted below, not here. */
  const [canvasPin, setCanvasPin] = useState<CanvasStateSpec | null>(null);

  /* A plain boolean now.
   *
   * It used to be `{ target: ApplyTarget | null } | null`, because this modal had
   * two doors and the role-carrying one had to name the job it came from. That
   * door is the apply flow's details step now, so every press that reaches this
   * modal is the role-less one — and a nullable object whose only field is always
   * null is just a boolean with a place for a bug to live. */
  const [signUp, setSignUp] = useState(false);
  /* Armed by either sign-up door, spent when the next drawer run closes: the
     "I've reviewed my profile" tick is asked on that one run only. */
  const [askProfileReview, setAskProfileReview] = useState(false);

  /* **Submit a job**, and what it produces.
   *
   * `unlisted` holds the roles the public board does not show — the review
   * queue and the taken-down — plus whatever this session submits, keyed by
   * team. `listings` is every role's state and origin, public ones included,
   * because a live listing can be taken down and needs a state to move to.
   * Session-only, like the applications: a mock. */
  const [submitOpen, setSubmitOpen] = useState(false);
  /** The team a `?submit=` arrival is posting for; the form opens on it. */
  const [submitTeamUid, setSubmitTeamUid] = useState<string | undefined>(undefined);
  /** The candidate pool (`CandidatePoolPage`) is open in the board's place. */
  const [poolOpen, setPoolOpen] = useState(false);
  /** The lead has met the Candidates announcement (`CandidatesAnnouncementModal`):
   *  closed it any way, or opened Candidates. Never shown again after that. In
   *  production this is stored per member; here it lasts until a reload, so a
   *  reviewer can see it again. */
  const [poolAnnounced, setPoolAnnounced] = useState(false);
  useEffect(() => {
    if (poolOpen) setPoolAnnounced(true);
  }, [poolOpen]);
  // The browser's Back and Forward move between the board and `?view=candidates`.
  useEffect(() => {
    const sync = () => setPoolOpen(new URLSearchParams(window.location.search).get('view') === 'candidates');
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  /** The Candidates tab's list, rail and open person (its own store). */
  const pool = useCandidatePool();
  /**
   * The team's candidates page, open on a role — the destination of the count
   * line on an owner's row.
   *
   * **One page, two entrances.** The page is the team profile's
   * (`TeamCandidatesPage`), not a board version of it: same list, same member
   * pane, same New and Reviewed marks. In production both doors lead to one
   * route (`/teams/<id>/candidates`). Here it is mounted in the board's place
   * rather than linked to, because the team-profile prototype only ever
   * renders Protocol Labs and the board's lead runs Filecoin Foundation — a
   * link would land on somebody else's candidates.
   *
   * Back returns to the board as it was: filters, scope and scroll are board
   * state and none of it is touched by opening this.
   */
  const [candidatesView, setCandidatesView] = useState<{
    teamUid: string;
    roleUid: string;
    tab?: CandidatesTab;
  } | null>(null);
  const [unlisted, setUnlisted] = useState<Map<string, IJobRole[]>>(initialUnlisted);
  const [listings, setListings] = useState<Map<string, ListingMeta>>(initialListings);
  /** Listings the owner deleted this session. A set over the mocks rather than
   *  a mutation of them, because the public roles are module constants. */
  const [deletedUids, setDeletedUids] = useState<Set<string>>(() => new Set());

  /* The apply flow: which job, and where in it.
   *
   * **This is what four pieces of state collapsed into.** There used to be
   * `viewJob` (the description drawer), `pendingApply` (a role someone pressed
   * Apply on before they could), `applyTarget` (the modal's role) and
   * `coverLetterDraft` — a string the board held purely so it could survive the
   * modal being torn down and rebuilt around a drawer. Three of those existed
   * because the flow was three surfaces; the fourth existed because moving
   * between them destroyed component state. One drawer with a step needs neither:
   * the role is the flow, the step is where you are, and the letter lives inside
   * the drawer that never closes.
   *
   * The object doubles as the open flag — there is no such thing as this flow
   * `null` is closed. `job: null` is the one case that isn't an application at
   * all: the banners' "Update profile", which edits the record with no role in
   * mind. It opens the same drawer on the same profile step and simply draws no
   * rail — a position indicator for a journey nobody is on would be inventing a
   * flow to justify a component. */
  /* `interestTeamUid` is the third shape: the open role's route — review the
     profile, write to the team — for a team with no posting behind it. Same
     drawer, no rail, two steps; see `interest` on the drawer. */
  const [flow, setFlow] = useState<{ job: { role: IJobRole; team: IJobTeam } | null; interestTeamUid?: string } | null>(
    null,
  );
  const [flowStep, setFlowStep] = useState<ApplyFlowStepId>('review');
  const flowJob = flow?.job ?? null;
  const flowInterestTeamUid = flow?.interestTeamUid ?? null;

  /** Opens the profile on its own, with nothing pending — the banners' route. */
  const openProfileEditor = () => {
    setFlow({ job: null });
    setFlowStep('profile');
  };

  /** The Job Aspirant has seen "How teams find your profile" (`CandidatesVisibilityModal`). Opening the
   *  drawer does not count (Anuj #47): a new aspirant meets it when the sign-up drawer closes, a
   *  returning one on the first board visit. Session-only, like `poolAnnounced`. */
  const [aspirantAnnounced, setAspirantAnnounced] = useState(false);

  /** Review surface for the application email — opened by `?email=1`, never by
   *  anything on the board. See the mount effect. */
  const [emailPreviewOpen, setEmailPreviewOpen] = useState(false);

  /* What's already been sent: role uid → the letter that went with it.
     Session-only, like everything else here — but the board has to show it,
     because an Apply button that looks identical after you've used it invites a
     second application nobody wants. Keyed by uid rather than a flat list so the
     row lookup is a `has`, and holding the record (rather than a bare flag)
     keeps the mock honest about what an application actually is.

     `appliedAt` arrived with the Applied tab. A list of things you have already
     done needs a chronology: standing inside that tab, "have I gone for this
     one?" is answered by the tab itself, and the only question left is *when*.
     Stamped at submit rather than seeded, so it is always a real moment from
     this session — and safe against hydration, because no application exists
     before a click and the board only renders after mount. */
  const [applications, setApplications] = useState<Map<string, JobApplication>>(() => new Map());
  const appliedRoleUids = useMemo(() => new Set(applications.keys()), [applications]);

  /* The job aspirant's signals: role uid → they pressed "I'm interested". Held
     here rather than in the drawer for the reason the applications are — it
     has to survive the drawer closing, and it is the board's fact about the
     person, not the flow's. Session-only, like everything else. Undo is a
     delete, which is the only way a signal can honestly be taken back. The
     value is the optional note the strip now takes (LAB-2713) — empty when
     the aspirant sent the bare press. */
  const [interested, setInterested] = useState<Map<string, string>>(() => new Map());
  const setRoleInterest = (roleUid: string, on: boolean, comment = '') =>
    setInterested((prev) => {
      const next = new Map(prev);
      if (on) next.set(roleUid, comment);
      else next.delete(roleUid);
      return next;
    });
  /* **Open roles: interest in a team that has no posting for you.**
   *
   * Kept here for the same reason the applications and the per-role signals are
   * — it has to survive the dialog closing, and it is the board's fact about the
   * person rather than the dialog's. Keyed by team uid, because that is what an
   * open role belongs to: a team has one, or none.
   *
   * Session-only, like everything else on this board. Withdrawing is a delete,
   * which is the only way a signal can honestly be taken back. */
  const [openInterests, setOpenInterests] = useState<Map<string, OpenInterest>>(() => new Map());
  /**
   * An "I'm interested" pressed with no account, waiting on the sign-up modal.
   * A press aimed at a team should land on that team once there is an account
   * to land it with, not on the board.
   *
   * (`openRoleTeamUid`, `openRoleNote` and `openRoleResumeTeamUid` stood here —
   * which team's *modal* was open, the message parked while the profile editor
   * was open over it, and where to reopen. The form is a step of the flow
   * drawer now, so the message lives in the drawer like the letter does and a
   * trip to the profile is a step change; none of it needs a home here.)
   */
  const [pendingInterestTeamUid, setPendingInterestTeamUid] = useState<string | null>(null);

  /**
   * Teams this viewer follows.
   *
   * **Seeded empty on purpose.** Following is set here by the apply flow's own
   * tick and nowhere else, so the state is *earned* in the demo rather than
   * asserted: apply to one Protocol Labs role with the tick on, open the next PL
   * role, and the tick is gone because you now follow them. Seeding a followed
   * team instead would have shown the same absence with nothing to explain it —
   * a reviewer would read a missing checkbox as a bug.
   *
   * Session-only, like the applications and the open-role signals. And nothing
   * on this board renders it: the board has no follow control and is not
   * getting one for this (production's `TeamFollowButton` lives on the team
   * profile). The tick's own disappearance is the whole of the receipt here,
   * plus the clause the apply toast adds.
   */
  const [followedTeams, setFollowedTeams] = useState<Set<string>>(() => new Set());

  /** The same map, reduced to what the row needs: uid → when. Derived rather than
   *  passed whole, so the row never receives the cover letters — a list of roles
   *  has no business carrying the letters that went with them. */
  const appliedAtByRole = useMemo(
    () => new Map([...applications].map(([uid, application]) => [uid, application.appliedAt])),
    [applications],
  );

  const sort = (params.get('sort') ?? 'newest') as JobsSortKey;

  /** Which scope tab is open. A filter-store param like every other narrowing on
   *  this board, so Clear All takes it off with the rest. */
  const appliedScope = params.get(SCOPE_PARAM) === SCOPE_APPLIED;

  /**
   * Saved roles — the bookmark on every row, and the **Saved** filter in the
   * rail (production's `saved=true` param). A filter, so it combines with the
   * other facets and with the Applied tab, and Clear All takes it off.
   *
   * **Offered to everyone, honoured with an account** — the row's own rule for
   * Refer. A visitor sees the bookmark and the press opens the sign-up door;
   * nothing is kept for someone with nowhere to keep it, so without an account
   * no row reads as saved and the filter cannot be on (the rail does not draw
   * it for them either).
   *
   * Owners' rows have no bookmark: their actions all live behind the ⋯, and
   * nobody bookmarks their own listing.
   */
  const saved = useSavedItems();
  const savedScope = isLoggedIn && params.get(SAVED_PARAM) === 'true';
  const savedRoleUids = useMemo(() => (isLoggedIn ? saved.uidsOf('job') : new Set<string>()), [isLoggedIn, saved]);
  /* The clock reads "Saved …" only while the Saved filter is on — Applied's own move.
     On the open board the posting age is still the number that decides. */
  const savedAtByRole = useMemo(
    () => (savedScope ? new Map([...savedRoleUids].map((uid) => [uid, saved.savedAt(uid) ?? ''])) : undefined),
    [savedScope, savedRoleUids, saved],
  );
  /** The save receipt: the icon fills in place, and the toast adds the one
   *  thing it cannot say — where the role went. Unsaving is quiet. */
  const [savedToast, setSavedToast] = useState(false);
  useEffect(() => {
    if (!savedToast) return;
    const t = setTimeout(() => setSavedToast(false), 4000);
    return () => clearTimeout(t);
  }, [savedToast]);

  /**
   * Every team with every role it has, listed or not — the public groups with
   * the unlisted ones merged in. The status filter below is what keeps the
   * unlisted off the public board; this is the one place both live.
   */
  const allGroups = useMemo<IJobTeamGroup[]>(
    () =>
      MOCK_JOB_GROUPS.map((g) => {
        const extra = unlisted.get(g.team.uid) ?? [];
        const roles = [...extra, ...g.roles].filter((r) => !deletedUids.has(r.uid));
        return extra.length || roles.length !== g.roles.length ? { ...g, roles } : g;
      }),
    [unlisted, deletedUids],
  );

  const statusOf = (role: IJobRole): ListingStatus => listings.get(role.uid)?.status ?? 'live';

  /** What the rail is currently narrowed to — the intent the visitor has already expressed. */
  const criteria = useMemo<RoleCriteria>(
    () => ({
      roleCategory: decodeMulti(params.get('roleCategory')),
      seniority: decodeMulti(params.get('seniority')),
      workplaceType: decodeMulti(params.get('workplaceType')),
      location: decodeMulti(params.get('location')),
    }),
    [params],
  );

  /** The rail + search result set: everything the filters and the search box
   *  leave standing, before the sort orders it. */
  const railGroups = useMemo<IJobTeamGroup[]>(() => {
    const q = (params.get('q') || '').trim().toLowerCase();
    /* Focus Area is a team fact: a team's roles are under every area it lists. */
    const focus = decodeMulti(params.get(FOCUS_PARAM));

    const groups: IJobTeamGroup[] = [];
    for (const group of allGroups) {
      if (focus.length && !(group.team.focusAreas ?? []).some((a) => focus.includes(a))) continue;
      /* A team's owner sees their own listings in every state, in place — the
         one in review, the ones taken down — marked on the row. Everyone else
         sees the live ones, which is the public board. */
      const owned = manages(group.team.uid);
      const teamMatchesQ = !q || group.team.name.toLowerCase().includes(q);
      const roles = group.roles.filter((role) => {
        /* Status first. The public board is the live listings — for everyone
           but the team that posted the rest.

           One exception: **your own application survives its listing.** In the
           Applied scope a role you applied to stays even after the team takes
           it down — the tab is the record of what you sent, and a row that
           vanished the day the team closed the role would erase what you sent.
           The row reads like any other applied row: an application has one
           state. On All it is still gone, because All is the public board. */
        if (!owned && statusOf(role) !== 'live' && !(appliedScope && appliedRoleUids.has(role.uid))) return false;
        /* The Applied scope narrows first, and narrows like every other filter:
           it is one more predicate in this list rather than a separate list. So
           the rail, the search box and the sort all keep working inside it — you
           can search your own applications, or narrow them to Remote — and the
           count in the toolbar stays the count of what is on screen. A tab that
           swapped the data source instead would have had to reimplement all
           three, or quietly drop them. */
        if (appliedScope && !appliedRoleUids.has(role.uid)) return false;
        // Saved narrows the same way — one more predicate, not a second list.
        if (savedScope && !savedRoleUids.has(role.uid)) return false;
        // The shared predicate — the same one the match badge runs, so a role that
        // survives the rail is always a role the badge would mark.
        if (!roleMatches(criteria, role)) return false;
        if (q && !teamMatchesQ && !role.roleTitle.toLowerCase().includes(q)) return false;
        return true;
      });
      /* `totalRoles` stays what the card's count block says it is — open roles —
         so an owner's team with two live listings, one in review and one taken
         down still reads "2 open roles". */
      if (roles.length)
        groups.push({ team: group.team, roles, totalRoles: roles.filter((r) => statusOf(r) === 'live').length });
    }
    return groups;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, criteria, appliedScope, appliedRoleUids, savedScope, savedRoleUids, allGroups, listings, manages]);

  const visibleGroups = useMemo<IJobTeamGroup[]>(() => {
    // A copy: the sorts below mutate, and `railGroups` is the memo's own value.
    const groups: IJobTeamGroup[] = [...railGroups];

    if (sort === 'company_az') {
      groups.sort((a, b) => a.team.name.localeCompare(b.team.name));
    } else if ((sort as string) === 'company_za') {
      groups.sort((a, b) => b.team.name.localeCompare(a.team.name));
    } else {
      // newest: group's most-recent role first
      const newest = (g: IJobTeamGroup) => Math.max(...g.roles.map((r) => new Date(getJobDate(r)).getTime()));
      groups.sort((a, b) => newest(b) - newest(a));
    }

    const plIndex = groups.findIndex(isProtocolLabsGroup);
    if (plIndex > 0) {
      const [protocolLabs] = groups.splice(plIndex, 1);
      groups.unshift(protocolLabs);
    }
    return groups;
  }, [railGroups, sort]);

  /* The pin above, said in words: "From Protocol Labs" over the pinned card and
     "Across the network" over the rest, so first place stops reading as
     "newest". Only when both halves have something in them — a lone heading
     over one card restates the card's name, and one over the whole list has
     nothing to be different from. */
  const plGroup = visibleGroups.length > 1 && isProtocolLabsGroup(visibleGroups[0]) ? visibleGroups[0] : null;
  const networkGroups = plGroup ? visibleGroups.slice(1) : visibleGroups;

  const totalRoles = visibleGroups.reduce((sum, g) => sum + g.totalRoles, 0);
  const totalGroups = visibleGroups.length;

  /**
   * The open roles that survive the rail, for the board's nothing-matched state.
   *
   * **Why they belong there at all.** The open role's whole reason is the reader
   * a posting failed, and the sharpest version of that reader is the one who
   * narrowed the board to nothing — at which point every team card is gone and
   * with it every open-role row. The empty state used to be a dead end with one
   * piece of advice on it ("try clearing some"), and clearing the filters is
   * advice that returns you to the roles you have already rejected.
   *
   * **Not narrowed by the rail, and that is not an oversight.** An earlier
   * version filtered these on the team's hiring areas, so a Design search never
   * met an Engineering-only door. Those areas are gone — the open role names no
   * categories any more, because a row whose job is to ask a question stopped
   * carrying a line of facts — and with them the only axis there was to filter
   * on. Nothing is lost: the row promises no fit, it asks one question, and
   * "these teams want to hear from you anyway" is a truthful answer to a rail
   * that just returned nothing.
   *
   * Not shown in the Applied tab, where the list is empty for a reason that has
   * nothing to do with fit.
   */
  const fallbackOpenRoles = useMemo(
    () => allGroups.filter((g) => openRoleFor(g.team.uid) && !manages(g.team.uid)).map((g) => g.team),
    [allGroups, manages],
  );
  /** The teams this viewer may post for — one for a lead, all for an admin. */
  const submittableTeams = useMemo<IJobTeam[]>(
    () => allGroups.filter((g) => manages(g.team.uid)).map((g) => g.team),
    [allGroups, manages],
  );

  /* Sign in. Production stashes the filter state and pushes `#login`, then replays
     it on return (JobAlertBanner → JobsContent). Pushing `#login` here would hand
     the page to the real Privy modal and lose the thing being reviewed — so the
     prototype writes the same key and plays back the *return* in place, which is
     the moment the design is about: you land signed in with the form already
     holding what you asked for. The mount effect above reads the stash back, so a
     real reload mid-flow lands in the same place. */
  const signIn = (openProfile: boolean) => {
    try {
      window.sessionStorage.setItem(PENDING_SAVE_STORAGE_KEY, JSON.stringify(criteria));
    } catch {
      /* sessionStorage unavailable — the replay is a nicety, not a requirement */
    }
    setIsLoggedIn(true);
    /* Straight into the profile when the sign-in was asked for by something that
       promised one-click applying — the profile is what makes that promise true,
       so stopping at a signed-in board would leave the sentence unfinished.

       If a flow is already open this leaves it alone: the flow knows which job
       it is about and where in itself it is, and this doesn't. */
    if (openProfile && !isProfileComplete(profile) && !flow) openProfileEditor();
  };

  /* Passed to onClick handlers, so it takes no arguments — a bare `signIn` would
     be handed a MouseEvent as its flag. */
  const onSignIn = () => signIn(false);

  /* The banner promises applying in one click, so it lands on the thing that
     makes it possible. */
  const onBannerSignIn = () => signIn(true);

  /* Sign up — the other door, and now genuinely a different one.
   *
   * It used to be an alias for `signIn`, on the argument that a brand-new
   * account and this prototype's empty signed-in viewer both land on the same
   * empty drawer, so splitting them would invent a difference the mock can't
   * have. That was true only while sign-up had nothing of its own to show.
   * `JobSignUpModal` is that form.
   *
   * **Who comes through this modal.** Applying from a role used to, and no
   * longer does: that case is the apply flow's own details step now, which is
   * why the state below is a plain boolean and the modal no longer takes a
   * role. What is left are the presses that name no job and so have no flow to
   * run — the header and banner `Sign up`, and now a row's **Refer** pressed
   * without an account. All three want the same thing (an account, generically)
   * and the generic form is exactly right for them.
   *
   * Refer is the one that arrives with a reason, and the modal does not try to
   * say so. A variant of this form headlined "Sign up to refer someone" would
   * be a fourth copy of a four-field form maintained for one sentence, and the
   * sentence is already true of everything behind the door: an account is what
   * lets you act on this board rather than read it. */
  const onSignUp = () => setSignUp(true);

  /**
   * The open role's press.
   *
   * **Gated on an account and nothing else.** Applying from this board is also
   * gated on the PL team's review (`canApply`), because an application is a
   * letter sent from here into a hiring inbox and an unreviewed account is
   * exactly what that review is for. Expressing interest is not that: it is a
   * mark on your own record that the team reads when it looks at who is
   * interested — which is what production's own interest signal is
   * (`/v1/job-openings/interests`, and `JobInterestBanner` gates it on login
   * alone). So a pending member may raise their hand; they still may not send
   * an application.
   *
   * Logged out, the press opens the board's sign-up door, exactly as Refer and
   * Apply do. The row is never hidden and never disabled — see `OpenRoleRow`.
   */
  const onOpenRoleInterest = (teamUid: string) => {
    if (!isLoggedIn) {
      /* Remember what was pressed. Signing up is the toll, not the errand — a
         visitor who told us which team they want to hear from and then landed
         on the board with an account and no form has been made to say it twice.
         `onSignUpSubmit` picks this up. */
      setPendingInterestTeamUid(teamUid);
      onSignUp();
      return;
    }
    openInterestFlow(teamUid);
  };

  /**
   * The interest route, opened: the flow drawer with no role, on the profile
   * review or straight on the message.
   *
   * **Where it opens is the apply flow's own skip rule.** A finished profile
   * lands on the message — showing someone a profile they have already completed
   * is charging them a step for nothing — and an unfinished one, or a job
   * aspirant's (whose required answers arrive pre-given, so "complete" says
   * nothing about whether they have looked), lands on the review first. A
   * signal already on record opens its read-back. `startOn` overrides the rule
   * for the two doors that make a profile in the same press and cannot yet
   * read it back through `profile` (see `onSignUpSubmit`).
   *
   * `Edit profile` from the message is a step change inside the drawer; nothing
   * here has to hold the note or remember the team.
   */
  const openInterestFlow = (teamUid: string, startOn?: ApplyFlowStepId) => {
    const sent = openInterests.has(teamUid);
    const skipReview = !isJobAspirant && isProfileComplete(profile);
    setFlow({ job: null, interestTeamUid: teamUid });
    setFlowStep(startOn ?? (sent || skipReview ? 'interest' : 'profile'));
  };

  const sendOpenInterest = (teamUid: string, note: string, followTeam: boolean) => {
    setOpenInterests((prev) => {
      const next = new Map(prev);
      next.set(teamUid, { teamUid, note, sentAt: new Date().toISOString() });
      return next;
    });
    /* The footer's follow tick, honoured the way `onSubmitApplication` honours
       it — same set, same receipt clause below. */
    if (followTeam) setFollowedTeams((prev) => new Set(prev).add(teamUid));
    /* The drawer closes onto the row, which flips to "Interested" — the same
       receipt an application gets. The toast adds only what the board cannot
       show: that the profile went with the note. Same promise the form made,
       in the past tense. */
    onCloseFlow();
    const teamName = allGroups.find((g) => g.team.uid === teamUid)?.team.name ?? teamUid;
    toast.success(
      `We've let ${teamName} know, and sent your profile and CV with it.` +
        (followTeam ? ` You're now following ${teamName}.` : ''),
    );
  };

  const withdrawOpenInterest = (teamUid: string) => {
    setOpenInterests((prev) => {
      const next = new Map(prev);
      next.delete(teamUid);
      return next;
    });
    /* Withdrawing closes the drawer. What is left once the record is gone is
       the empty form again, under a title that just said the signal was sent —
       and re-offering the thing someone has this second taken back reads as the
       product not having heard them. The row goes back to offering it. */
    onCloseFlow();
  };

  /** Which team posted a role. The card hands the row only the role, so the team
   *  is recovered here rather than threaded through two components that have no
   *  other use for it. */
  const teamForRole = (role: IJobRole): IJobTeam | null =>
    allGroups.find((g) => g.roles.some((r) => r.uid === role.uid))?.team ?? null;

  /**
   * **Submit for review**, pressed. The listing exists from this moment — in
   * review, under the submitter's name, on the team it was posted for — and it
   * is not on the board: `statusOf` keeps it off until the PL team's approval,
   * which this mock has no one to perform. Flip it on the Manage tab to see the
   * live state; there is deliberately no "approve" control on the board,
   * because approving is not the lead's press.
   */
  const onSubmitJob = (job: SubmittedJob) => {
    const iso = new Date().toISOString();
    const role: IJobRole = {
      uid: `submitted-${Date.now()}`,
      roleTitle: job.roleTitle,
      roleCategory: job.roleCategory,
      seniority: job.seniority,
      location: job.location,
      workMode: job.workMode,
      applyUrl: job.applyUrl,
      descriptionHtml: job.descriptionHtml,
      lastUpdated: iso,
      postedDate: iso,
      detectionDate: iso,
    };
    setUnlisted((prev) => {
      const next = new Map(prev);
      next.set(job.teamUid, [role, ...(next.get(job.teamUid) ?? [])]);
      return next;
    });
    setListings((prev) =>
      new Map(prev).set(role.uid, { status: 'in-review', origin: { kind: 'submitted', by: VIEWER_NAME } }),
    );
    /* The receipt names the one thing the screen does not show: where the
       listing went. The person is standing on the All tab, and the new row is
       not on it — by design — so the toast says which tab it is on, and that
       tab's count has just ticked up beside it. */
    toast.success(
      `${job.roleTitle} is submitted for review. It's in your team's card, marked In review, until the PL team approves it.`,
    );
  };

  /**
   * The switch on a listing the viewer owns — from its row on the Manage tab,
   * or from the drawer's footer. Reversible by the same control it turns into,
   * so it asks no confirmation: the undo is the button that replaces it.
   */
  const setListingStatus = (roleUid: string, status: ListingStatus) => {
    setListings((prev) => {
      const meta = prev.get(roleUid);
      return meta ? new Map(prev).set(roleUid, { ...meta, status }) : prev;
    });
    const title = allGroups.flatMap((g) => g.roles).find((r) => r.uid === roleUid)?.roleTitle ?? 'The listing';
    /* Says the part that is not on screen: what the public board now does. The
       row already shows the new state and the new control. */
    toast.success(status === 'inactive' ? `${title} is off the board.` : `${title} is back on the board.`);
  };

  /**
   * The owner's Delete, after its confirm. Gone from every list — the board,
   * the Manage tab, the team profile — with no state to bring it back from;
   * that is what makes it the one press that asks first.
   */
  const deleteListing = (roleUid: string) => {
    const title = allGroups.flatMap((g) => g.roles).find((r) => r.uid === roleUid)?.roleTitle ?? 'The listing';
    setDeletedUids((prev) => new Set(prev).add(roleUid));
    toast.success(`${title} is deleted.`);
  };

  /**
   * Pressing **View job**, or the role title — which is now the board's only
   * door into the apply flow, and opens it on its first step.
   *
   * Ungated on purpose, in every viewer state. Reading a posting is browsing,
   * and nothing on this board has ever been hidden from a logged-out visitor —
   * the gate sits on the moment something is sent on someone's behalf, which is
   * the Apply in the flow's footer, not the door to it.
   */
  const onViewJob = (role: IJobRole) => {
    const team = teamForRole(role);
    if (!team) return;
    setFlow({ job: { role, team } });
    setFlowStep('review');
  };

  /**
   * Apply pressed by someone with no account.
   *
   * Not a sign-in prompt. Demo Day answers this exact moment with an application
   * form whose submission creates the account, and defers real authentication to
   * a later step — so the ask is for the details we need anyway, not for a
   * password before anything has been offered.
   *
   * The flow stays open underneath (`Modal` is z-index 9999 against `Drawer`'s
   * 10). The old flow closed the drawer on the way through, because the next
   * surface was another drawer and two would have stacked; there is only one
   * now, and leaving it up is what makes **Cancel** cheap — the person lands
   * back on the job they were reading, on the step they pressed from, instead of
   * somewhere up the board hunting for their place.
   *
   * Not, note, so they can *see* the job behind the form: `Modal`'s overlay
   * carries `backdrop-filter: blur(15px)` and the drawer behind it is a smear.
   * The value is where Cancel returns you, which is true whatever the backdrop
   * does.
   *
   * **The branching that used to live here is gone.** `onApply` was the board's
   * one entry point with three outcomes — sign up, profile, letter — because
   * three separate surfaces had to be chosen between. The flow's footer makes
   * that choice now, next to the button that triggers it, and this is the single
   * outcome the board still owns: the one that opens something outside the
   * drawer.
   */
  /* (`onRequireAccount` lived here — Apply pressed with no account, which opened
     `JobSignUpModal` over the flow drawer. There is no such moment any more: the
     account is step 2 of the flow, so pressing Apply logged out advances the
     rail like it does for everyone else. The modal survives only for the
     role-less `Sign up` door in the header and the banner.) */

  /* Filling in the form is the sign-up, for the one door that still opens this
     modal: **Sign up** with no role in hand. The account exists from here on and
     lands where a brand-new account lands — waiting on the PL team — which is
     now a fact about the account rather than a hold on the board.

     No *apply* flow to resume. This door is pressed by someone who has not
     picked a job, so there is nothing to advance to; they land on the signed-in
     board and the pending banner picks up from there. The role-carrying door
     used to end here too, and it is the apply flow's own details step now.

     There is one errand it resumes, and it arrived with the open role: pressing
     **I'm interested** without an account opens this form, and the press was
     aimed at a particular team. `openRoleResumeTeamUid` carries that across, and
     the interest form opens on it below — for both accounts this door makes, a
     job aspirant and a self-declared PL team member waiting on review, because
     the gate on expressing interest is having an account and nothing else.

     Nothing is persisted beyond the session — this is a mock — but the details
     do seed the profile, because a sign-up that asked for a role and then showed
     an empty profile would be asking twice. */
  const onSignUpSubmit = (details: JobSignUpDetails) => {
    /* Same test as `onCreateAccount`'s, and deliberately not a second opinion:
       the two doors ask one question with one field, so they must not disagree
       about what the answer produced. What differs is only what follows — this
       door is pressed with no role in hand, so there is no flow to carry on
       into either way. */
    setViewer(details.atPlTeam ? 'pending-approval' : 'job-aspirant');
    setIsLoggedIn(true);
    setAskProfileReview(true);
    /* `linkedin` comes along now. The modal has always asked for it and the
       answer was dropped here — seeding only `role` meant the one optional
       field on that form spent someone's attention and returned nothing. It is
       a profile link, not an import source; see the note on `MemberProfile`. */
    /* And the job search status, which this modal asks for too (see
       `JobSearchStatusField`) and which was dropped here — so the review step the
       interest route now opens on greeted a person who had just answered it with
       an amber "required" strip. `onCreateAccount`, the flow's own door, already
       carries it; the two doors now seed the same record. */
    setProfile({
      ...EMPTY_PROFILE,
      role: details.role,
      linkedin: details.linkedin.trim(),
      jobSearchStatus: details.jobSearchStatus ?? '',
    });
    setSignUp(false);
    /* Says what happened and what is still running — including what the review
       holds, which is the clause that came back with the gate. This door is
       pressed with no role in hand, so there is nothing to promise them
       afterwards beyond the board itself. */
    /* The aspirant's receipt is the Figma's own, the same one the flow's own
       door gives (`onCreateAccount`), so both doors announce one event in one
       sentence. */
    toast.success(
      details.atPlTeam
        ? `Account created for ${details.email}. The PL team reviews it before applications can be sent.`
        : 'Your Job Aspirant profile created',
    );

    /* The errand the sign-up interrupted, resumed on the team it was aimed at —
       by way of the profile. The message sends the profile and CV with it, and a
       profile made one press ago holds only what the sign-up asked for, so the
       person sees what is about to go before they write. Opened on the review
       explicitly: `profile` in this closure is still the empty one the render
       started with, so the skip rule could not read the new account anyway.
       After the toast, so the account is announced first and the drawer arrives
       on top of it. */
    if (pendingInterestTeamUid) {
      openInterestFlow(pendingInterestTeamUid, 'profile');
      setPendingInterestTeamUid(null);
    }
  };

  /* The escape for people who already have an account. Straight to the signed-in
     board — they are not a new account, so nothing is pending. */
  const onSignUpModalSignIn = () => {
    setSignUp(false);
    setViewer('profile-incomplete');
    signIn(false);
    /* Resumed here too. The two doors on this modal are one ask — "have an
       account" — so an errand that survives one has to survive the other, or the
       person who took the *quicker* route is the one who loses their place. On
       the review, like the other door: `signIn` swaps the profile in this same
       render, so the skip rule would be reading the signed-out one. */
    if (pendingInterestTeamUid) {
      openInterestFlow(pendingInterestTeamUid, 'profile');
      setPendingInterestTeamUid(null);
    }
  };

  /* The same escape, from the apply flow's details step.
   *
   * Deliberately does *not* touch the flow. `signIn` already leaves an open flow
   * alone, so the drawer stays on the job and the step it was on — step 2 simply
   * stops being an account form and becomes the member's profile. The alternative
   * (close, sign in, reopen) would take the role away from someone whose last act
   * was telling us they have an account, which is the opposite of what the escape
   * is for.
   *
   * `profile-incomplete` rather than `profile-ready`: a returning member is being
   * mocked, and the honest mock is the one that still has something to do on the
   * step they are standing on — landing on a finished profile would show a step
   * that skips itself, which is the *other* viewer's frame. */
  const onFlowSignIn = () => {
    setViewer('profile-incomplete');
    signIn(false);
  };

  /**
   * The profile step's work, committed.
   *
   * **No longer "persist and resume".** It used to close the drawer and, when a
   * role was pending, open the apply modal on it — because saving was the only
   * moment the board could hand someone from one surface to the next. The flow
   * moves itself now, so this does exactly what its name says and nothing else.
   */
  const onSaveProfile = (next: MemberProfile) => {
    /* The stash has done its job. Left behind it would replay on the next load
       and re-narrow the rail for someone who had finished with it — a filter
       they didn't set, from a session they'd closed. */
    try {
      window.sessionStorage.removeItem(PENDING_SAVE_STORAGE_KEY);
    } catch {
      /* nothing to clean up if storage is unavailable */
    }
    setProfile(next);

    /* A receipt, but only where there is nothing else to serve as one.
     *
     * Inside an application the step change IS the receipt — the rail ticks the
     * profile and the letter appears — so a toast on top of that would be a
     * third report of one event. Opened from a banner there is no next step: the
     * flow just closes, and without this the press would look like it did
     * nothing. It says what the profile now *reads* rather than "Saved", because
     * what changed is what hiring teams will see.
     *
     * Unless there is nothing to read back: experience is optional, so a profile
     * can be saved with only a role and a status in it, and quoting an empty
     * summary would produce "Applications will read .". */
    /* Nor on the way to the message: the step change is the receipt. */
    if (flowJob || flowInterestTeamUid) return;
    const summary = summariseProfile(next);
    toast.success(summary ? `Profile saved. Applications will read ${summary}.` : 'Profile saved.');
  };

  /**
   * The flow closed — from the first step's Back, from the ✕, from Escape or the
   * overlay.
   *
   * Nothing is held for later. A person who backed out has not applied, and
   * keeping the role to ambush them with the application later would be the gate
   * refusing to take no. The letter goes with it, inside the drawer that held it:
   * a draft written for one role must never turn up pre-filled under another.
   */
  const onCloseFlow = () => {
    setFlow(null);
    setFlowStep('review');
    setAskProfileReview(false);
  };

  /**
   * The last press of the flow, and one act: the letter goes.
   *
   * **It was briefly two.** For a visitor with no account this same press opened
   * the account and sent the application together, so the flow either completed
   * or cost nothing — the alternative being the old sign-up modal, which
   * registered you at the end of step 2 and left an orphan account behind
   * anyone who changed their mind at the letter. That argument was sound about
   * *orphan accounts* and silent about the review: a brand-new account is under
   * review, and an application may not be sent from one. So the account half
   * moved to `onCreateAccount` and this press is now only ever pressed by
   * someone approved. The orphan-account problem comes back with it, and the
   * honest answer is that an account opened on purpose at the end of a form is
   * not an orphan — what made the old one an orphan was that it was a side
   * effect of a flow aimed somewhere else.
   */
  const onSubmitApplication = (coverLetter: string, followTeam: boolean) => {
    if (!flowJob) return;
    const { role, team } = flowJob;

    setApplications((prev) =>
      new Map(prev).set(role.uid, { coverLetter, appliedAt: new Date().toISOString(), withCv: !!profile.cv }),
    );
    if (followTeam) setFollowedTeams((prev) => new Set(prev).add(team.uid));
    onCloseFlow();

    /* The board behind the flow already flips this role's button to "Applied",
       so the toast doesn't repeat that. What it adds is the part the board can't
       show: who has it now, and that the profile went with the note rather than
       the note alone — which is the promise the whole flow was built on.

       The follow clause is here for exactly that reason and no other: the tick
       that set it left the screen with the drawer, and nothing on the board
       marks a followed team. It is only ever *added* — a press that left the box
       unticked gets the sentence it always got, because "you are not following
       them" is not news. */
    toast.success(
      `Applied to ${role.roleTitle} at ${team.name}. Your profile went with your note.` +
        (followTeam ? ` You're now following ${team.name}.` : ''),
    );
  };

  /**
   * What signing up from inside the apply flow produces — and, for most people,
   * it is no longer the end of the run.
   *
   * **The form already asks which of the two accounts this is.** "I'm already a
   * member of a PL Network team" is a field on the account step, and it is the
   * whole question: joining a team is a claim the PL team has to check, so that
   * account waits; coming to the board to find work is not a claim about
   * anybody, so there is nothing to approve.
   *
   * **The tick, not the team.** This first read the answer off `company`, on the
   * reasoning that a team name is non-empty exactly when the box is ticked. It
   * isn't: the select is optional, so ticking the box and leaving it alone
   * produced an empty `company` and filed a self-declared PL team member as a
   * job aspirant — approved on the spot, past the one review this board runs.
   * `atPlTeam` travels for this (see `AccountDetails`) precisely because the
   * claim and the team are different facts.
   *
   * **Unticked, the flow carries on.** The account exists, applying is live from
   * this minute, and the drawer stays open and steps to the profile: the rail
   * has said all along that step 3 is the application, and closing the drawer
   * here would have been the flow announcing a destination and then dropping the
   * person on the board short of it. Step 2 simply stops being an account form
   * and becomes their profile — same step, same position, which is what
   * `stepTitle` already switches between.
   *
   * **Ticked, it still ends here**, and for the reason it always did: an
   * application cannot be sent from an account under review, so there is no step
   * 3 to walk to. The role they came for is not held for them; naming it in the
   * toast is the most this can honestly do.
   *
   * The profile is the flow's own draft, seeded rather than rebuilt: it already
   * holds the role and LinkedIn from the form *and* the job search status, which
   * is a profile answer the account form has no field for. That is both of the
   * required answers, which is why the profile step opens with no amber strip on
   * it — see `JOB_ASPIRANT_PROFILE`, which seeds the same two for the tab.
   */
  const onCreateAccount = ({ details, profile: seeded }: { details: JobSignUpDetails; profile: MemberProfile }) => {
    const roleTitle = flowJob?.role.roleTitle;
    const joiningTeam = details.atPlTeam;
    setIsLoggedIn(true);
    setProfile(seeded);

    /* Armed after `onCloseFlow` below on purpose: a pending member's run closes
       here, so the tick waits for the next drawer they open. */
    if (joiningTeam) {
      setViewer('pending-approval');
      onCloseFlow();
      setAskProfileReview(true);
      toast.success(
        roleTitle
          ? `Account created for ${details.email}. We'll email you when it's approved — then you can apply to ${roleTitle}.`
          : `Account created for ${details.email}. The PL team reviews new accounts before applications can be sent.`,
      );
      return;
    }

    setViewer('job-aspirant');
    setAskProfileReview(true);
    /* Back to the job, not on to a profile step. The aspirant's flow has no
       letter at the end of it — see `showRail` in the drawer — so the press
       that made the profile lands them where they pressed `Create profile`
       from, on the role they were reading, with the "I'm interested" strip
       now under its masthead and the team's own site in the footer (Figma
       "Signed up — Review job"). The profile they just made is on the board
       behind the drawer whenever they close it. */
    setFlowStep('review');
    /* The Figma's own receipt, verbatim. No email, no approval sentence: there
       is nothing to approve and the screen already shows what changed. */
    toast.success('Your Job Aspirant profile created');
  };

  /* PL Infra is a signed-in-only slot, so choosing that viewer has to sign the
     page in — otherwise the switch looks broken from the default logged-out
     state, which is the state a reviewer opens the board in. Turning it back off
     leaves the session alone: signing out isn't what "standard viewer" means. */
  /* Picking a viewer rebuilds the page's state from scratch rather than nudging
     it, so every tab is reviewed from the same clean start — no half-open drawer
     or stale application carried in from the tab before. */
  const onSelectViewer = (next: BoardViewer) => {
    setViewer(next);
    setIsLoggedIn(isViewerSignedIn(next));
    /* `applied` is `profile-ready` plus a history: same finished profile, because
       you cannot have applied without one. Both splits live in
       `profileForViewer`. */
    setProfile(profileForViewer(next));
    onCloseFlow();
    setApplications(next === 'applied' ? seededApplications() : new Map());
    setInterested(new Map());
    /* A viewer who manages nothing must not be left standing on a team's
       candidates. */
    setCandidatesView(null);
    /* The listings too, and the form: a submission made as the lead must not
       turn up under the admin, and a viewer with no Manage tab must not be left
       standing on it. */
    setSubmitOpen(false);
    setUnlisted(initialUnlisted());
    setListings(initialListings());
  };

  /**
   * Drives the dot on the News item. Read off the shared news mock rather than
   * hardcoded, so it goes quiet when the mock has nothing — a dot that is always
   * on is decoration, not a signal. Whole-feed rather than filter-scoped: the
   * nav item is global, and a dot that flickered as you ticked job filters would
   * be reporting on the wrong thing.
   */
  const hasNewsUpdates = MOCK_JOB_GROUPS.some((g) => getTeamNews(g.team.uid, g.team.name).length > 0);

  /* Replaces the inherited production header/bottom bar, both hidden by
     nav-shared's stylesheet. Rendered outside the mount gate so the page never
     paints without its chrome. News links to the feed prototype; the dot is
     cleared by visiting, which here means leaving for that route. */
  /** Who sees the Candidates tab: every signed-in network member (standup
   *  2026-12-14: "team leads, founders and others", not only leads). Not a
   *  visitor, not someone waiting on approval, and not a job aspirant, who is
   *  in the pool rather than browsing it. */
  const canSeeCandidates = isLoggedIn && !isPendingApproval && !isJobAspirant;

  /* Job Board in the navbar as a menu with the board's two pages (2026-12-15:
     "Shouldn't we have candidates page as a subpage in the job board
     navigation?"), the way Directory lists Members, Teams and Projects. Only
     for viewers who can open Candidates: for everyone else a menu would hold
     one row, so they get Job Board as a plain link. The Jobs | Candidates tabs
     on the page stay — the menu is how you arrive, the tabs how you switch. */
  const jobsMenu: JobsMenuRow[] | undefined = canSeeCandidates
    ? [
        {
          key: 'jobs',
          icon: <JobsIcon />,
          title: 'Jobs',
          description: 'Open roles across the Protocol Labs network',
          href: '/prototypes/job-board',
          current: !poolOpen && !candidatesView,
          onSelect: () => {
            setCandidatesView(null);
            showPool(false);
          },
        },
        {
          key: 'candidates',
          icon: <CandidatesIcon />,
          title: 'Candidates',
          /* Anuj, 2026-12-14: "something like qualified candidate open to work". */
          description: 'Qualified candidates open to work',
          href: '/prototypes/job-board?view=candidates',
          current: poolOpen && !candidatesView,
          onSelect: () => {
            setCandidatesView(null);
            showPool(true);
          },
        },
      ]
    : undefined;

  const nav = (
    <>
      {/* `onSignUp` as well as `onSignIn`: on this board the two really are
          different doors — Sign up opens the form that creates the account, the
          same one Apply opens for a logged-out visitor — so the header pair
          leads where the banner pair leads rather than collapsing into one
          action. Other entries sharing this navbar pass only `onSignIn` and
          keep today's behaviour. */}
      <PrototypeNavBar
        hasUnreadNews={hasNewsUpdates}
        newsHref="/prototypes/homepage?state=signed-in"
        isLoggedIn={isLoggedIn}
        onSignIn={onSignIn}
        onSignUp={onSignUp}
        searchable
        jobsInBar
        jobsMenu={jobsMenu}
      />
      {/* No auth prop: the mobile bottom bar carries no account cluster in
          production either, so there is nothing for it to switch. PL Infra is
          the exception — it's signed-in-only, so the slot follows the viewer. */}
      <PrototypeMobileNav
        hasUnreadNews={hasNewsUpdates}
        newsHref="/prototypes/homepage?state=signed-in"
        active={false}
        plInfra={isLoggedIn}
      />
    </>
  );

  if (!mounted) {
    return (
      <>
        {nav}
        <div className={s.mountGate} />
      </>
    );
  }

  /* The email review surface takes the whole page rather than sitting over the
     board. It is not a state the board can be in — it renders something that
     leaves the product — so drawing it as a layer on top of a live board would
     invite it to be read as a feature of one. */
  if (emailPreviewOpen) {
    return (
      <>
        {nav}
        <div className={s.emailStage}>
          <ApplicationEmailPreview input={SAMPLE_APPLICATION_EMAIL} />
        </div>
      </>
    );
  }

  // `canSeeCandidates` is defined above the navbar, which needs it for its menu.
  const poolTab = poolOpen && canSeeCandidates;

  /** "Match to role": the viewer's own team's live roles, when they manage one. */
  const matchRoles =
    viewer === 'team-lead' || viewer === 'team-lead-candidates'
      ? (allGroups.find((g) => g.team.uid === leadTeamUid)?.roles ?? [])
          .filter((r) => statusOf(r) === 'live')
          .map((r) => r.roleTitle)
      : [];
  /** Names the rail's role section ("Filecoin Foundation's open roles"). */
  const matchTeamName = matchRoles.length ? allGroups.find((g) => g.team.uid === leadTeamUid)?.team.name : undefined;

  /* What the rail is narrowed to, as removable chips above the list (standup
     2026-12-14: show WHAT is selected, not only a count). Clear all keeps the
     sort and the scope, which are not filters. */
  const jobChips: AppliedChip[] = [];
  {
    const query = params.get('q');
    if (query) jobChips.push({ id: 'q', label: `“${query}”`, onRemove: () => setParam('q', undefined) });
    const multi: Array<[string, (v: string) => string]> = [
      [FOCUS_PARAM, (v) => v],
      ['roleCategory', (v) => v],
      ['seniority', seniorityDisplayLabel],
      ['workplaceType', workplaceTypeDisplayLabel],
      ['location', (v) => v],
    ];
    for (const [key, label] of multi) {
      const values = decodeMulti(params.get(key));
      for (const v of values) {
        jobChips.push({
          id: `${key}:${v}`,
          label: label(v),
          onRemove: () => setParam(key, encodeMulti(values.filter((x) => x !== v)) || undefined),
        });
      }
    }
    if (params.get(SAVED_PARAM)) jobChips.push({ id: 'saved', label: 'Saved', onRemove: () => setParam(SAVED_PARAM, undefined) });
  }
  const clearJobFilters = () => {
    const kept = new URLSearchParams();
    for (const key of ['sort', SCOPE_PARAM]) {
      const v = params.get(key);
      if (v) kept.set(key, v);
    }
    setAllParams(kept);
  };

  const titleBlock = poolTab ? (
    <h1 className={contentCss.title}>
      Candidates{' '}
      <span className={contentCss.titleCount}>
        {/* Anuj, 2026-12-14: say "open to work", as the nav row does. */}
        (<strong className={s.titleCountRoles}>{pool.shown.length}</strong> open to work)
      </span>
    </h1>
  ) : (
    <>
      <h1 className={contentCss.title}>
        Job Board{' '}
        {/* The role count carries the weight, the team count doesn't. They're one
            parenthetical but not one fact: how much there is to apply to is the
            number someone is actually reading, and how many teams it's spread
            across is the qualifier. Emphasising both would flatten them back
            together and leave the line no louder than before.

            Weight and tone only, no colour — see `.titleCountRoles`. */}
        <span className={contentCss.titleCount}>
          (<strong className={s.titleCountRoles}>{`${totalRoles} ${totalRoles === 1 ? 'role' : 'roles'}`}</strong>{' '}
          across {totalGroups} {totalGroups === 1 ? 'team' : 'teams'})
        </span>
      </h1>
    </>
  );

  /* The lead's and admin's door — Submit a Deal's toolbar button, label
     changed. Page-level rather than on the team's card, for the reason the
     deal door is: a lead whose team has nothing on the board yet has no card
     to find it on. Once, in the toolbar's action group beside the sort; on
     phones, where that toolbar is hidden, on the title row instead — the two
     slots `DealsToolbar` uses. */
  /* Not on Candidates: Submit a role is the Jobs page's door (Anuj,
     2026-12-14: "This CTA seems out of place"). */
  const submitJobButton = canSubmitJobs(viewer) && !poolTab ? (
    <button type="button" className={deals.submitButton} onClick={() => setSubmitOpen(true)}>
      <svg
        className={deals.submitIcon}
        viewBox="0 0 18 18"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path d="M9 3.75V14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M3.75 9H14.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Submit a role
    </button>
  ) : null;

  /* The pool is its own page: `?view=candidates` (with the viewer, so the link
     lands on a recruiter), pushed onto history so the browser's Back returns
     to the board. */
  const showPool = (show: boolean) => {
    const q = new URLSearchParams(window.location.search);
    if (show) {
      q.set('viewer', viewer);
      q.set('view', 'candidates');
    } else q.delete('view');
    window.history.pushState(null, '', `${window.location.pathname}?${q}`);
    setPoolOpen(show);
    window.scrollTo({ top: 0 });
    document.body.scrollTo?.({ top: 0 });
  };


  /* No tab strip (2026-12-15: "Don't separate page on tabs, let's just have
     subpages"). Jobs and Candidates are two pages of the board, reached from
     the navbar's Job Board menu the way Members and Teams are reached from
     Directory, each with its own title and URL (`?view=candidates`). The
     strip had replaced production's All / Applied scope tabs on 2026-12-14;
     Saved stays in the rail, as in production. */

  /* One card, rendered in whichever section it lands in — the sections change
     the list's framing, never the card. */
  /** The team whose candidates are open — every role it has, in every state,
   *  because the owner's list is the owner's list. Null once the viewer stops
   *  managing it. */
  const candidatesGroup =
    candidatesView && manages(candidatesView.teamUid)
      ? (allGroups.find((g) => g.team.uid === candidatesView.teamUid) ?? null)
      : null;

  const onToggleSave = (role: IJobRole) => {
    /* No account, nowhere to keep it: the press lands on the sign-up door, the
       same one a visitor's Refer opens. */
    if (!isLoggedIn) {
      onSignUp();
      return;
    }
    const nowSaved = saved.toggle(role.uid, 'job');
    if (nowSaved) setSavedToast(true);
  };

  /** Whether this viewer's managed rows have anyone on them. */
  const showsCandidates = viewer === 'team-lead-candidates' || viewer === 'directory-admin';

  /**
   * What the lead has not looked at yet, per role — the banner's content and
   * where its press lands. Read through the same lookup the rows and the page
   * use (`candidatesForRole`), so the three cannot disagree. A lead only: an
   * admin manages every team by role and is nobody's hiring team.
   *
   * "New" is the record's own `unseen`, as on the rows' count lines. The page
   * clears it per person for the session and the board does not hear about it —
   * in production both would read one per-member flag.
   *
   * Computed inline, not memoised: this sits below the component's mount gate,
   * where a hook may not go, and it is a walk over one team's roles.
   */
  const leadNewCandidates = (() => {
    if (viewer !== 'team-lead-candidates') return null;
    const group = allGroups.find((g) => g.team.uid === leadTeamUid);
    if (!group) return null;
    const roles = group.roles
      .map((r) => ({
        uid: r.uid,
        title: r.roleTitle,
        newCount: candidatesForRole(r.uid).filter((a) => a.unseen).length,
      }))
      .filter((r) => r.newCount > 0)
      .sort((a, b) => b.newCount - a.newCount);
    const newCount = roles.reduce((n, r) => n + r.newCount, 0);
    return newCount > 0 ? { teamUid: group.team.uid, teamName: group.team.name, roles, newCount } : null;
  })();

  const openCandidates = (teamUid: string, roleUid: string, tab?: CandidatesTab) => {
    setCandidatesView({ teamUid, roleUid, tab });
    window.scrollTo({ top: 0 });
    document.body.scrollTo?.({ top: 0 });
  };

  const renderGroupCard = (group: IJobTeamGroup) => (
    <JobTeamGroupCard
      key={group.team.uid}
      group={group}
      newsVariant={NEWS_VARIANT}
      /* The Refer button is on every row for every viewer. Only the
         modal behind it needs an account — logged out the press opens
         the sign-up door instead, which carries its own sign-in escape.
         See the note above `JobReferRoleRow`. */
      canOpenReferral={isLoggedIn}
      onReferSignUp={onSignUp}
      onViewJob={onViewJob}
      appliedRoleUids={appliedRoleUids}
      appliedAtByRole={appliedAtByRole}
      savedRoleUids={savedRoleUids}
      savedAtByRole={savedAtByRole}
      onToggleSave={onToggleSave}
      openInterest={openInterests.get(group.team.uid)}
      onOpenRoleInterest={onOpenRoleInterest}
      /* The owner's team: its card carries every state and each row
         its ⋯ menu — see the note on the row's `manage` prop. */
      manage={
        manages(group.team.uid)
          ? {
              metaFor: (uid) => listings.get(uid),
              onSetStatus: setListingStatus,
              onDelete: deleteListing,
              yours: viewer !== 'directory-admin',
              /* Nobody has applied yet in the plain `team-lead` view — that
                 one is about managing listings. See `BoardViewer`. */
              candidatesFor: showsCandidates ? candidatesForRole : () => [],
              /* Same gate as the candidates: the plain `team-lead` view is
                 about managing listings, and keeps its rows bare. */
              suggestedFor: showsCandidates ? visibleSuggestedForRole : () => [],
              openCandidates: (roleUid, tab) => openCandidates(group.team.uid, roleUid, tab),
            }
          : undefined
      }
    />
  );

  const content = (
    <div className={contentCss.root}>
      {/* Logged out: the same banner production's home page shows a signed-out
          visitor (`components/page/home/Welcome`), in the same slot it holds
          there — first block in the column, above the page's own content. One
          sign-in ask per page, and it's this one. */}
      {!isLoggedIn && (
        <SignInBanner
          criteria={criteria}
          roleCount={totalRoles}
          teamCount={totalGroups}
          onSignIn={onBannerSignIn}
          onSignUp={onSignUp}
        />
      )}

      {/* Signed in, nothing filled in. Same slot, same card, one word of the ask
          changed: the account exists, so what is left to do is the profile.

          Still not shown to a pending member, but for a different reason than it
          used to be. The old one was that approval was the real obstacle, so
          naming the profile would point at the wrong thing; approval blocks
          nothing now. The reason that survives is simpler — `PendingApprovalBanner`
          already makes exactly this ask, with the same button, for exactly this
          person. Two banners in one slot saying "finish your profile" is one ask
          rendered twice. */}
      {isLoggedIn && !isPendingApproval && !isProfileComplete(profile) && (
        <ProfileNudgeBanner onUpdateProfile={openProfileEditor} />
      )}

      {/* Signed up, waiting. The board is untouched underneath; this says where
          they are and — while there's still profile left to fill in — hands back
          the one move that is theirs. */}
      {isPendingApproval && (
        <PendingApprovalBanner profileComplete={isProfileComplete(profile)} onUpdateProfile={openProfileEditor} />
      )}

      {/* A Job Aspirant: founders can find them on Candidates. Their profile is complete on arrival, so
          the nudge above never shows to them and this has the slot to itself. */}
      {isJobAspirant && <CandidatesVisibilityBanner hasCv={!!profile.cv} onOpenProfile={openProfileEditor} />}

      {/* A lead with unread candidates. It never meets the two above: a lead
          arrives with a finished, approved profile. Lands on the role with the
          most new — the page's own picker marks the rest. */}
      {leadNewCandidates && (
        <NewCandidatesBanner
          teamName={leadNewCandidates.teamName}
          newCount={leadNewCandidates.newCount}
          roles={leadNewCandidates.roles}
          onReview={() => openCandidates(leadNewCandidates.teamUid, leadNewCandidates.roles[0].uid)}
        />
      )}

      {/* Mobile (< 1024): title + the "⊕ Filters" / sort trigger (desktop toolbar is hidden here). */}
      {/* `mobileHeader` is a baseline row with no wrap, so the match line would
          sit alongside the title and overflow on a narrow screen. The local class
          only adds wrapping. */}
      <div className={`${contentCss.mobileHeader} ${s.mobileHeaderWrap}`}>
        {titleBlock}
        {submitJobButton && <div className={s.mobileSubmit}>{submitJobButton}</div>}
      </div>
      <div className={contentCss.mobileFilters}>
        {poolTab ? <CandidatePoolMobileFilters roles={matchRoles} teamName={matchTeamName} /> :<JobBoardMobileFilters isLoggedIn={isLoggedIn} />}
      </div>

      <div className={contentCss.toolbar}>
        <div className={contentCss.titleGroup}>{titleBlock}</div>
        <div className={s.toolbarActions}>
          {/* Production's own three options, unextended. The board used to carry a
              fourth, "Best match for me", which is gone with the rest of the match
              flow — sorting is now only sorting, and there is no locked item to
              explain. */}
          {poolTab ? (
            <SortDropdown
              options={POOL_SORT_OPTIONS}
              currentSort={pool.sort}
              onSortChange={(value) => pool.setSort(value as PoolSort)}
              sortByLabel="Sort by:"
            />
          ) : (
            <SortDropdown
              options={JOBS_SORT_OPTIONS}
              currentSort={sort}
              onSortChange={(value) => setParam('sort', value === 'newest' ? undefined : value)}
              sortByLabel="Sort by:"
            />
          )}
          {submitJobButton}
        </div>
      </div>


      {!poolTab && <AppliedFilterChips chips={jobChips} onClearAll={clearJobFilters} />}

      {poolTab ? (
        <CandidatePoolList />
      ) : visibleGroups.length === 0 ? (
        /* Two empty states, because there are two different reasons to be here
           and only one of them is a dead end you got to by narrowing.

           In the Applied tab with nothing applied to, "try clearing some
           filters" would be advice that doesn't apply — there is nothing to
           clear, and the list is empty because of something the person hasn't
           done yet rather than something they have. It says what the tab holds
           and points at the tab that holds the roles. The distinction is between
           "you have applied to nothing" and "nothing you applied to survived
           this rail", which is why the filtered case still gets the original
           line. */
        <div className={s.emptyStack}>
          <div className={s.empty}>
            {savedScope && savedRoleUids.size === 0 ? (
              <>
                You haven&apos;t saved any roles yet. Roles you bookmark collect here, so you can come back to them.{' '}
                <button type="button" className={s.emptyLink} onClick={() => setParam(SAVED_PARAM, undefined)}>
                  Browse all roles
                </button>
              </>
            ) : appliedScope && appliedRoleUids.size === 0 ? (
              <>
                You haven&apos;t applied to anything yet. Roles you apply to collect here, so you can see what
                you&apos;ve already gone for.{' '}
                <button type="button" className={s.emptyLink} onClick={() => setParam(SCOPE_PARAM, undefined)}>
                  Browse all roles
                </button>
              </>
            ) : (
              <>No roles match your filters. Try clearing some.</>
            )}
          </div>

          {/* The other half of the answer. "Try clearing some" sends the reader
            back to the roles they have already turned down; this is the thing
            they can do instead. See `fallbackOpenRoles` for what it is narrowed
            by, and why the team's name is on the title here and not on the
            card. */}
          {!appliedScope && fallbackOpenRoles.length > 0 && (
            <div className={s.fallbackOpen}>
              {/* No heading over these. One stood here — "Teams hiring ahead of
                their postings" — and once the rows started asking "Didn't find
                your role at X?" it was the same invitation said three times in
                four inches. The rows are directly under "No roles match your
                filters", which is all the framing they need. */}
              {fallbackOpenRoles.map((team) => (
                <OpenRoleRow
                  key={team.uid}
                  teamName={team.name}
                  showTeam
                  interest={openInterests.get(team.uid)}
                  onExpressInterest={() => onOpenRoleInterest(team.uid)}
                />
              ))}
            </div>
          )}
        </div>
      ) : plGroup ? (
        <div className={s.boardSections}>
          <section className={s.boardSection} aria-labelledby="board-section-pl">
            <h2 id="board-section-pl" className={s.boardSectionLabel}>
              From Protocol Labs
            </h2>
            <div className={contentCss.list}>{renderGroupCard(plGroup)}</div>
          </section>
          <section className={s.boardSection} aria-labelledby="board-section-network">
            <h2 id="board-section-network" className={s.boardSectionLabel}>
              Across the network
            </h2>
            <div className={contentCss.list}>{networkGroups.map((group) => renderGroupCard(group))}</div>
          </section>
        </div>
      ) : (
        <div className={contentCss.list}>{visibleGroups.map((group) => renderGroupCard(group))}</div>
      )}
    </div>
  );

  /* Review scaffolding: the four entry states, directly under the navbar.
     Not inside the content column — between the toolbar and the list these read
     as a product control and push the thing under review below the fold. Under
     the header they are plainly outside the page, and because the navbar is
     sticky and this band is not, they scroll away and leave the board to be
     judged on its own. The mobile-bar switch that used to sit beside them is
     gone; this is the only scaffolding left. */
  const reviewControls = (
    <div className={s.reviewBand}>
      <div className={s.versionRow}>
        {/* Every state the apply flow branches into. Only the first is reachable
            without editing code, which is why the rest are here at all — the
            states most people are actually in were the ones that couldn't be
            looked at. Deliberately uncounted: this comment said "four" while the
            list held five, which is what a number in prose next to a list it does
            not control is always eventually for. */}
        <div className={v0.switchBar}>
          <span className={v0.switchLabel}>Preview as</span>
          <div className={v0.switch} role="tablist" aria-label="Board viewer state">
            {VIEWER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="tab"
                aria-selected={viewer === opt.value}
                className={`${v0.switchBtn} ${viewer === opt.value ? v0.switchBtnActive : ''}`}
                onClick={() => onSelectViewer(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <span className={v0.switchNote}>{VIEWER_NOTE[viewer]}</span>
        </div>

        {/* (A `Details step` switch stood here while two drawings of the
            logged-out step 2 were being compared. It is gone with the losing
            one: a review switch left up after the decision invites the decision
            to be re-litigated every time someone opens the page.) */}

        {/* (A `Role row` switch stood here comparing five ways a posting row
            offers the job. "Row opens job" won — the row is the press, a chevron
            says so — and the switch went with the losing four.) */}
      </div>
    </div>
  );

  return (
    <>
      {nav}
      {reviewControls}
      {/* The agent on the Candidates pages (2026-12-21): "Ask the agent" on a candidate opens it there. */}
      {poolTab && <PoolAgentHost open={pool.open} />}
      {poolTab && pool.open ? (
        <CandidateProfilePage />
      ) : candidatesGroup && candidatesView ? (
        /* In the board's place, under the same navbar. `--candidates-top` tells
           the page how tall that pinned navbar is — see its stylesheet. */
        <div className={s.candidatesHost}>
          <TeamCandidatesPage
            teamName={candidatesGroup.team.name}
            roles={candidatesGroup.roles.map((r) => ({
              uid: r.uid,
              title: r.roleTitle,
              postingHref: r.applyUrl ?? undefined,
              meta: [
                r.seniority ? seniorityDisplayLabel(r.seniority) : null,
                r.roleCategory,
                r.location?.length ? r.location.join(', ') : null,
              ]
                .filter(Boolean)
                .join(' · '),
              postedAt: getJobDate(r),
              candidates: candidatesForRole(r.uid),
              interested: interestedForRole(r.uid),
              // Only a live listing has anyone to invite.
              suggested: (listings.get(r.uid)?.status ?? 'live') === 'live' ? suggestedForRole(r.uid) : [],
              criteria: criteriaForRole(r.uid),
            }))}
            initialRoleUid={candidatesView.roleUid}
            initialTab={candidatesView.tab}
            onBack={() => setCandidatesView(null)}
            backLabel="Back to job board"
          />
        </div>
      ) : (
        <DashboardPagesLayout
          filters={poolTab ? <CandidatePoolFilters roles={matchRoles} teamName={matchTeamName} /> :<JobBoardFilterView isLoggedIn={isLoggedIn} />}
          content={content}
        />
      )}

      {savedToast && (
        <FollowToast>
          Saved.{' '}
          <button
            type="button"
            className={sp.toastLink}
            onClick={() => {
              setParam(SAVED_PARAM, 'true');
              setSavedToast(false);
            }}
          >
            View saved roles
          </button>
        </FollowToast>
      )}

      {/* The whole application, in one drawer: read the job, fill in what it
          needs, write the note, apply. Three components used to stand here — a
          detail drawer, a profile drawer and a centred apply modal — each with
          its own header and footer, handed to each other by four pieces of board
          state. See the note at the top of `JobApplyFlowDrawer`. */}
      <JobApplyFlowDrawer
        open={!!flow}
        onClose={onCloseFlow}
        role={flowJob?.role ?? null}
        team={flowJob?.team ?? null}
        step={flowStep}
        onStepChange={setFlowStep}
        profile={profile}
        onSaveProfile={onSaveProfile}
        onSubmitApplication={onSubmitApplication}
        /* The posting's team, or — on the interest route, where there is no
           posting — the open role's team. Either way the tick is not offered
           to someone who already follows them. */
        followsTeam={followedTeams.has(flowJob?.team.uid ?? flowInterestTeamUid ?? '')}
        onCreateAccount={onCreateAccount}
        loggedIn={isLoggedIn}
        onSignIn={onFlowSignIn}
        pendingApproval={isPendingApproval}
        jobAspirant={isJobAspirant}
        askProfileReview={askProfileReview}
        applied={flowJob ? appliedRoleUids.has(flowJob.role.uid) : false}
        appliedAt={flowJob ? appliedAtByRole.get(flowJob.role.uid) : undefined}
        interested={flowJob ? interested.has(flowJob.role.uid) : false}
        interestComment={flowJob ? interested.get(flowJob.role.uid) : undefined}
        onSetInterested={flowJob ? (on, comment) => setRoleInterest(flowJob.role.uid, on, comment) : undefined}
        /* The open role's route: profile review, then the message to the team.
           See `openInterestFlow`. */
        interest={
          flowInterestTeamUid
            ? {
                teamName: allGroups.find((g) => g.team.uid === flowInterestTeamUid)?.team.name ?? flowInterestTeamUid,
                sent: openInterests.get(flowInterestTeamUid),
                onSend: (note, followTeam) => sendOpenInterest(flowInterestTeamUid, note, followTeam),
                onWithdraw: () => withdrawOpenInterest(flowInterestTeamUid),
              }
            : undefined
        }
        /* The owner's drawer: from the Manage tab, or from All when a lead
           opens one of their own live roles — either way the footer is the
           listing's switch, not Apply. */
        managed={
          flowJob && manages(flowJob.team.uid) && listings.has(flowJob.role.uid)
            ? {
                status: listings.get(flowJob.role.uid)!.status,
                onSetStatus: (status) => setListingStatus(flowJob.role.uid, status),
              }
            : undefined
        }
        /* DELETE WITH: the `design-canvas/` folder. The importer's beats live in
           component state; see `canvasStates.ts`. A `scenario` is turned into the
           parse it names here, so the profile step receives the same record the
           real reader would have resolved to. */
        canvasImport={
          canvasPin?.import || canvasPin?.removeCv
            ? {
                parsed: canvasPin.import?.scenario ? parseResultFor(canvasPin.import.scenario) : undefined,
                panel: {
                  open: canvasPin.import?.open,
                  status: canvasPin.import?.status,
                  fileName: canvasPin.import?.fileName,
                },
                removeCv: canvasPin.removeCv,
              }
            : undefined
        }
        // DELETE WITH: the `design-canvas/` folder. See `canvasStates.ts`.
        canvasCoverLetter={canvasPin?.coverLetter}
      />

      {/* The account form, now reached exactly one way: pressing **Sign up** in
          the header or the banner, which names no role.

          It used to have a second door — Apply while logged out — and that door
          is the one the flow drawer took over. Applying from a role now walks
          the rail's own details step, so this modal is left holding the case it
          was always the right shape for: someone who wants an account before
          they have picked a job. */}
      <JobSignUpModal
        open={signUp}
        /* Closing without an account drops the errand. Someone who backed out of
           the sign-up did not ask to be handed the form they were pressing when
           it opened — reopening it would be the board finishing a sentence they
           chose to stop. */
        onClose={() => {
          setSignUp(false);
          setPendingInterestTeamUid(null);
        }}
        onSignUp={onSignUpSubmit}
        onSignIn={onSignUpModalSignIn}
        // DELETE WITH: the `design-canvas/` folder. See `canvasStates.ts`.
        canvasFilled={canvasPin?.signUpFilled}
        canvasRefused={canvasPin?.signUpRefused}
      />

      {/* Submit a job — the lead's and admin's form, reached from the toolbar
          door and from the empty Manage tab. Mounted only for someone who has
          the door, so nobody else pays for the editor it carries. */}
      {canSubmitJobs(viewer) && (
        <SubmitJobModal
          open={submitOpen}
          onClose={() => setSubmitOpen(false)}
          teams={submittableTeams}
          initialTeamUid={submitTeamUid}
          onSubmit={onSubmitJob}
          // DELETE WITH: the `design-canvas/` folder. See `canvasStates.ts`.
          canvasFilled={canvasPin?.submitJobFilled}
        />
      )}

      {/* The aspirant's side of the launch: once, on the board, before anything else is open. */}
      <CandidatesVisibilityModal
        isOpen={isJobAspirant && !aspirantAnnounced && !flow && !signUp && !submitOpen && !poolOpen && !canvasPin}
        name={VIEWER_NAME}
        role={profile.role}
        location={profile.location}
        hasCv={!!profile.cv}
        onClose={() => setAspirantAnnounced(true)}
        onOpenProfile={() => {
          setAspirantAnnounced(true);
          openProfileEditor();
        }}
      />

      {/* The Candidates page announcement: once, for a team lead on the board
          (the people who can open the pool and who get the launch email). Not
          over another dialog, not on the pool itself, not in a canvas pin. */}
      <CandidatesAnnouncementModal
        isOpen={
          (viewer === 'team-lead' || viewer === 'team-lead-candidates') &&
          !poolAnnounced &&
          !poolOpen &&
          !candidatesView &&
          !submitOpen &&
          !canvasPin
        }
        onClose={() => setPoolAnnounced(true)}
        onBrowse={() => {
          setPoolAnnounced(true);
          showPool(true);
        }}
      />

      {/* (`OpenRoleModal` was mounted here — the open role's form as a dialog
          over the board. It is the flow drawer's interest route now; see
          `openInterestFlow` and `JobInterestPane`.) */}
    </>
  );
}
