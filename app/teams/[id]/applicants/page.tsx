import { Metadata } from 'next';
import { RedirectType, redirect } from 'next/navigation';

import Error from '@/components/core/error';
import { TeamApplicantsView } from '@/components/page/team-details/TeamApplicants';
import { TeamPageViewRecorder } from '@/components/page/team-details/TeamPageViewRecorder';
import {
  applicantsEarlyRedirect,
  type CandidatesLinkFields,
} from '@/components/page/team-details/TeamApplicants/applicantsEarlyRedirect';
import { canReadSuggestedCandidates } from '@/components/page/team-details/TeamApplicants/canReadApplicants';
import { knowsPermissions } from '@/components/page/team-details/utils/viewerPermissions';
import { selectTeamOpenRoles } from '@/components/page/team-details/TeamOpenRoles/selectTeamOpenRoles';
import { getJobsList } from '@/app/actions/jobs.actions';
import { SHOW_TEAM_APPLICANTS } from '@/services/jobs/constants';
import { isProtocolLabsTeam } from '@/services/jobs/protocol-labs-team';
import { getTeam, getTeamUIDByAirtableId } from '@/services/teams.service';
import { ITeamDetailParams } from '@/types/teams.types';
import { AIRTABLE_REGEX, PAGE_ROUTES } from '@/utils/constants';
import { getCookiesFromHeaders } from '@/utils/next-helpers';

import styles from './page.module.scss';

/**
 * The team's applicants, per role — a page of the team's own.
 *
 * **Why a page rather than a tab on the profile.** A modal or a section answers
 * "who applied?"; it does not answer "which of these fifty should I write to?",
 * because judging each one means opening each one. This keeps the list in place
 * and shows the person beside it, so a lead steps through applicants the way
 * they step through an inbox.
 *
 * **The gate lives here, not in `proxy.ts`.** `PROTECTED_ROUTES` is a list of
 * path prefixes, and the rule this page needs is "a lead of *this* team" —
 * which a path cannot express. Adding `/teams/` there would gate every public
 * team profile instead.
 *
 * The redirect is to the team's profile rather than a 403 screen: someone who
 * followed a stale link from a colleague should land somewhere useful, and the
 * team profile is where the link came from. It also declines to confirm whether
 * the team has applicants, which a distinct "not allowed" page would.
 *
 * None of this is a security boundary — the endpoints enforce the same rule
 * server-side. This is the affordance.
 */
async function Page(props: { params: Promise<ITeamDetailParams>; searchParams: Promise<CandidatesLinkFields> }) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const teamId: string = params?.id;
  const teamProfile = `${PAGE_ROUTES.TEAMS}/${teamId}`;

  const { userInfo, isLoggedIn } = await getCookiesFromHeaders();

  /* The half of the rule that needs no team, before any fetch: with the flag off
     this route does not exist, and a signed-out reader can never pass it. A
     redirect is the cheapest way to say so without a 404 page that hints
     something is coming. A signed-out reader goes to sign-in rather than the
     profile, and comes back here with the same role and person (LAB-2818).

     A necessary condition of `canReadApplicants`, deliberately NOT a second copy
     of it — the authoritative call is below, once the team is in hand. The rest
     of the rule cannot be asked yet: excluding Protocol Labs reads the team's
     name, and all this route has up here is an id out of the URL. */
  const earlyRedirect = applicantsEarlyRedirect({
    flagOn: SHOW_TEAM_APPLICANTS,
    isLoggedIn,
    teamId,
    searchParams,
  });

  if (earlyRedirect) {
    redirect(earlyRedirect, RedirectType.replace);
  }

  const { team, roles, redirectTeamUid, isError, isNotFound } = await getPageData(teamId);

  /* Before the gate: a lead following an old slug is forwarded to the current
     one, where the rule is then asked about the team they actually meant.
     Gating first would bounce them to a profile instead. */
  if (redirectTeamUid) {
    redirect(`${PAGE_ROUTES.TEAMS}/${redirectTeamUid}/applicants`, RedirectType.replace);
  }

  if (isNotFound || isError) {
    return <Error />;
  }

  /* `teamId`, not `team.id`: the formatted team detail names its uid `id`, and
     by this line the airtable-slug hop above has already forwarded anything that
     was not the canonical uid — so the URL's id is the uid the rest of the rule
     (and `leadingTeams`) is asked about. The name comes off the fetch, which is
     the only reason the gate waits for it: excluding Protocol Labs falls back to
     the name wherever the uid differs by environment seed. */
  /**
   * Refuse only when the cookie is in a position to refuse.
   *
   * This runs on the server, where the `userInfo` cookie is all there is — and
   * that cookie carries no `rbac` for anyone today: `UserInfoChecker` fills it
   * from `GET /v1/members/{uid}`, which omits permissions entirely. Treating
   * that silence as "not an admin" bounced directory admins off a page built for
   * them, while the count line that leads here — a client component, which can
   * read the hydrated store — correctly offered it. A line onto a page you are
   * thrown off is the exact failure `canReadApplicants` exists to prevent.
   *
   * So a cookie that cannot speak to permissions does not get to refuse. The
   * endpoints enforce the real rule and answer 403 to anyone who is not a lead
   * or an admin, so the worst this admits is a signed-in stranger who typed the
   * URL seeing an empty screen instead of a redirect. When the cookie DOES carry
   * permissions, it is authoritative again and refuses as before.
   */
  /* The Suggested tab's rule, the wider of the two, is the page's gate (LAB-3190).
     Protocol Labs' leads get the weekly suggested-candidates email, whose links
     all open this page, but PL applicants live in PL's own ATS — so for PL the
     page shows the Suggested tab alone. */
  const pageTeam = team ? { uid: teamId, name: team.name } : null;
  const viewerCanRead = canReadSuggestedCandidates({
    flagOn: SHOW_TEAM_APPLICANTS,
    isLoggedIn,
    userInfo,
    team: pageTeam,
  });

  if (!viewerCanRead && knowsPermissions(userInfo)) {
    redirect(teamProfile, RedirectType.replace);
  }

  /* The team, not `!canReadApplicants`: the two rules differ only on Protocol
     Labs, and a cookie without permissions fails both for an admin the gate
     above still lets in — which would hide Applied on an ordinary team. */
  const suggestedOnly = isProtocolLabsTeam(pageTeam);

  return (
    <div className={styles.applicants}>
      <TeamPageViewRecorder teamUid={teamId} />
      <TeamApplicantsView
        teamId={teamId}
        teamName={team?.name ?? ''}
        roles={roles}
        initialRoleUid={searchParams?.role ?? null}
        initialCandidateUid={searchParams?.candidate ?? null}
        initialSuggestedMemberUid={searchParams?.suggested ?? null}
        initialTab={searchParams?.tab ?? null}
        initialEdit={searchParams?.edit ?? null}
        viewerUid={userInfo?.uid}
        isLoggedIn={!!isLoggedIn}
        suggestedOnly={suggestedOnly}
      />
    </div>
  );
}

export default Page;

async function getPageData(teamId: string) {
  let isError = false;
  let isNotFound = false;

  try {
    if (AIRTABLE_REGEX.test(teamId)) {
      const teamUidResponse = await getTeamUIDByAirtableId(teamId);
      if (teamUidResponse?.error || teamUidResponse?.length === 0) {
        return { isError: true, team: null, roles: [] };
      }
      return { redirectTeamUid: teamUidResponse[0]?.uid, team: null, roles: [] };
    }

    const [teamResponse, jobsResponse] = await Promise.all([
      getTeam(teamId, { with: 'logo' }),
      /* `limit` pages teams, not roles, so one group carries all of this team's
         postings. `getJobsList` resolves an error object rather than throwing,
         which matters here: the catch below turns any throw into the error
         screen, and a jobs-API blip should cost the role list, not the page. */
      getJobsList(`teamUid=${encodeURIComponent(teamId)}&limit=1`),
    ]);

    if (teamResponse?.error) {
      isError = true;
      return { isError, team: null, roles: [] };
    }

    /* Counts are NOT fetched here. They are owner-only, and this page is
       server-rendered — a privileged number in the SSR payload is a number in
       the HTML. The view asks for them client-side, gated on the same rule the
       redirect above applies. */
    const group = selectTeamOpenRoles(jobsResponse, teamId);

    return { team: teamResponse?.data?.formatedData, roles: group?.roles ?? [], isError, isNotFound };
  } catch (error: any) {
    console.error(error);
    return { isNotFound: true, team: null, roles: [] };
  }
}

type IGenerateMetadata = { params: Promise<{ id: string }> };

/**
 * No `openGraph`, and `robots: noindex`.
 *
 * Every other team route builds a share card, because every other team route is
 * public. This one is a lead-only list of people who applied for a job — a
 * preview of it in a chat window would be a leak, and a crawler has no business
 * holding the URL at all.
 */
export async function generateMetadata(props: IGenerateMetadata): Promise<Metadata> {
  const params = await props.params;
  const teamResponse = await getTeam(params.id, { with: 'logo' });
  const team = teamResponse?.error ? null : teamResponse?.data?.formatedData;

  return {
    /* "Candidates", though the route stays `/applicants`: the URL is shared in
       links and bookmarked, and renaming it would break both to match a word. */
    title: team?.name ? `${team.name} - Candidates | Protocol Labs Directory` : 'Candidates',
    robots: { index: false, follow: false },
  };
}
