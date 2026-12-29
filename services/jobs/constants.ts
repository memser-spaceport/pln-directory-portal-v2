export enum JobsQueryKey {
  List = 'jobs-list',
  Submissions = 'job-submissions',
  SubmissionTeams = 'job-submission-teams',
  /** One role's description, for a role that arrived without it (`IJobRole.descriptionOmitted`). */
  RoleDescription = 'jobs-role-description',
  Filters = 'jobs-filters',
  BaseFilters = 'jobs-base-filters',
  ReferralDraft = 'jobs-referral-draft',
  /** Name search inside the refer modal's two people pickers. */
  ReferralMemberSearch = 'jobs-referral-member-search',
  /** The hiring team behind a role — prefilled recipients, and the menu's first group. */
  ReferralTeamMembers = 'jobs-referral-team-members',
  /** The viewer's complete applied-roles list — one whole-map key, scoped by member uid. */
  ApplicationStatuses = 'job-application-statuses',
  /** The viewer's own (PL-Team-only) job search status. */
  JobSearchStatus = 'job-search-status',
  /** The viewer's complete interested-roles list. Same whole-map shape as
   *  `ApplicationStatuses`, scoped by member uid for the same reason. */
  InterestStatuses = 'job-interest-statuses',
  /** The viewer's complete saved-roles list. Same whole-map shape again, and
   *  member-scoped for the same reason — a bookmark is private. */
  SavedJobs = 'job-saved-jobs',
  /** Hiring roll-ups matched to the signed-in member, for the newsfeed's For You. */
  ForYou = 'jobs-for-you',
  /** How many people answered each of a team's roles. Team-side, so the key is
   *  scoped by the VIEWER as well as the team — `newCount` is per-lead. */
  TeamApplicantCounts = 'team-applicant-counts',
  /** One role's applicants and interested members, as its team reads them. */
  RoleApplicants = 'role-applicants',
  /** One role's suggested candidates, as its team reads them. Viewer-scoped like the two above. */
  SuggestedCandidates = 'role-suggested-candidates',
  /** Whether the signed-in member may open the candidate pool. */
  CandidatePoolAccess = 'candidate-pool-access',
  /** Job Aspirants in the candidate pool, plus the viewer's lead teams. */
  CandidatePool = 'candidate-pool',
  /** Whether the signed-in member is still to see the Candidates launch modal. */
  CandidatesAnnouncement = 'candidates-announcement',
}

/**
 * In-app apply on the job board: sign-up banner, apply/applied slot on rows,
 * profile drawer, apply modal.
 *
 * Per-environment, so dev can exercise the flow while production stays dark —
 * the backend contract hasn't landed, and until it does applications and the
 * job search status live in `job-applications.mock.ts` (session-scoped, never
 * persisted server-side). Nothing reaches a hiring team; see that file's
 * cutover note. Unset means off, so an environment that never heard of this
 * variable does not ship a mocked apply flow.
 *
 * NEXT_PUBLIC_ because the board is a client component — the value is inlined
 * at build time, which is also what keeps the guards below foldable. That makes
 * it a BUILD-time flag: changing it in the dashboard needs a redeploy, not just
 * a restart.
 *
 * Gate the WORK, not the render: the flag is imported ONLY by the board host
 * (`JobsContent`) — leaf components receive props or don't, and the new query
 * hooks take it via `enabled:`. Write it literal-first in `&&` guards so the
 * bundler folds the branch.
 */
export const SHOW_JOB_BOARD_APPLY: boolean = process.env.NEXT_PUBLIC_SHOW_JOB_BOARD_APPLY === 'true';

/**
 * The team's own applicants: the count line under each role on the team
 * profile, and the `/teams/[id]/applicants` page it opens.
 *
 * Dark for the same reason in-app apply was dark before it — **the backend does
 * not exist**. Every other read under `/v1/job-openings` is scoped to the
 * calling member; there is no team-facing endpoint, and no `reviewed` or
 * `seen` column for the two things this screen writes. Until LAB-2580 lands,
 * `services/jobs/team-applicants.mock.ts` stands in, client-side and
 * session-scoped, and nothing a lead marks here is persisted anywhere.
 *
 * Unset means off, so an environment that never heard of this variable does not
 * ship a mocked hiring inbox.
 *
 * NEXT_PUBLIC_ because the page and the count line are client components — the
 * value is inlined at build time, which is what keeps the guards foldable. That
 * makes it a BUILD-time flag: changing it in the dashboard needs a redeploy,
 * not just a restart, and locally it needs the dev server restarted.
 *
 * Gate the WORK, not the render: imported only by the two hosts
 * (`TeamOpenRolesSection` and the applicants page's view), and the query hooks
 * take it via `enabled:`. That is load-bearing here rather than tidiness —
 * every applicants query is authenticated, and an ungated one on a page a
 * signed-out visitor can reach makes `customFetch` reload the page forever.
 */
export const SHOW_TEAM_APPLICANTS: boolean = process.env.NEXT_PUBLIC_SHOW_TEAM_APPLICANTS === 'true';

/**
 * The "Suggested Candidates" switch in Email Preferences (LAB-2849): a team
 * lead's opt-out from the weekly suggested candidates email. The email's own
 * unsubscribe link writes the same flag, through `/settings/email/unsubscribed`,
 * which is NOT gated by this — an email already sent must keep a working link.
 *
 * Unset means off. NEXT_PUBLIC_ and so inlined at build time: a change needs a
 * redeploy (or a dev server restart), not just a restart of a built app.
 *
 * Imported only by the host (`EmailPreferencesForm`); the switch's GET runs
 * only when it is mounted, so with the flag off nothing is fetched.
 */
export const SHOW_SUGGESTED_CANDIDATES_EMAIL: boolean =
  process.env.NEXT_PUBLIC_SHOW_SUGGESTED_CANDIDATES_EMAIL === 'true';

/* (`SHOW_JOB_BOARD_INTEREST` lived here. It gated the "I'm interested" banner
    for two reasons and outlived both: the endpoints did not exist yet, and the
    logged-out layout was unreviewed. The endpoints landed and were verified
    against dev, so the signal is simply part of the apply surface now — it
    shows wherever the drawer opens, which is what `SHOW_JOB_BOARD_APPLY` above
    already decides.

    What that means in practice: there is no separate switch for the banner. If
    it ever needs to come off on its own, the gate to restore is the `interest`
    prop on `JobApplyFlowDrawer` — it is still optional, so withholding it is a
    one-line change at the controller rather than a new flag threaded through
    four layers. */

/* (`SHOW_CV_IMPORT` lived here, "because there is exactly one host today". The
    member profile page became the second, so it moved to
    `services/members/constants` — and has since been removed there too, the
    importer being permanent on both hosts. */

/* (`SHOW_JOB_DETAIL` lived here. It gated the reading step in front of Apply,
    and it was dark for one reason: coverage. The ingest only carried a body for
    the teams whose careers sites it could read — 11 of 91 roles on dev — so
    turning it on would have inserted a reading step that gave most people
    nothing to read, a strictly worse funnel than the direct Apply it replaced.
    Its own note said it flips on coverage, not on FE work.

    Coverage arrived: 83 of 92 roles on dev carry `descriptionHtml`. The nine
    that don't get the empty state, which names where the posting actually is and
    links to it. So the flag has answered its question and the reading step is
    now step 1 of the apply flow rather than an alternative to it. */

export const JOBS_SORT_OPTIONS = [
  { value: 'company_az', label: 'A-Z (Ascending)' },
  { value: 'company_za', label: 'Z-A (Descending)' },
  { value: 'newest', label: 'Newest' },
] as const;
