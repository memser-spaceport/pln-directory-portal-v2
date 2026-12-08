import type { Metadata } from 'next';
import { RedirectType, notFound, redirect } from 'next/navigation';

import { TeamViewersMessage, TeamViewersView } from '@/components/page/team-details/TeamViewers';
import { TeamPageViewRecorder } from '@/components/page/team-details/TeamPageViewRecorder';
import { signInReturnLink } from '@/components/page/team-details/utils/signInReturnLink';
import { SHOW_TEAM_VIEWERS } from '@/services/teams/constants';
import { getTeamViewers } from '@/services/teams/team-viewers.service';
import { getTeamProfileLookup } from '@/services/teams/teamProfileLookup';
import { PAGE_ROUTES } from '@/utils/constants';
import { getCookiesFromHeaders } from '@/utils/next-helpers';

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * Who viewed a team (LAB-3504, LAB-3534). The page says "the last 2 weeks". Opened from the
 * F1 email's "See who viewed {Team}" link.
 *
 * An unknown team never reaches this page: `app/teams/[id]/layout.tsx` answers
 * 404 first. Who may see the list (the team's members and directory admins, LAB-3534) is
 * the API's call, not the page's: the `userInfo` cookie often carries no
 * permissions, so a page-side check would turn admins away.
 *
 * Fetched on the server with the visitor's token: a 404 from the API (its own
 * switch off) is then a real 404, and the list is in the HTML only for a
 * visitor the API allowed.
 */
export default async function TeamViewersPage(props: PageProps) {
  const { id: teamId } = await props.params;

  if (!SHOW_TEAM_VIEWERS) {
    notFound();
  }

  const { isLoggedIn, authToken } = await getCookiesFromHeaders();
  if (!isLoggedIn) {
    const searchParams = await props.searchParams;
    redirect(
      signInReturnLink(`${PAGE_ROUTES.TEAMS}/${encodeURIComponent(teamId)}/viewers`, searchParams),
      RedirectType.replace,
    );
  }

  const result = await getTeamViewers(teamId, authToken);

  if (result.kind === 'not-found') {
    notFound();
  }

  if (result.kind === 'ok') {
    return (
      <>
        <TeamPageViewRecorder teamUid={teamId} />
        <TeamViewersView data={result.data} />
      </>
    );
  }

  /* The 403 and error bodies carry no team, and the header still names it. The layout already made this lookup;
     `cache` hands back the same answer. */
  const teamName = await getTeamName(teamId);
  return (
    <>
      <TeamPageViewRecorder teamUid={teamId} />
      <TeamViewersMessage teamUid={teamId} teamName={teamName} kind={result.kind} />
    </>
  );
}

async function getTeamName(teamId: string): Promise<string> {
  try {
    const response = await getTeamProfileLookup(teamId);
    return response?.data?.formatedData?.name || 'this team';
  } catch {
    return 'this team';
  }
}

/**
 * `noindex` and no share card: the page names the people who viewed a team.
 */
export async function generateMetadata(props: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await props.params;
  const response = await getTeamProfileLookup(id);
  const name = response?.error ? null : response?.data?.formatedData?.name;
  return {
    title: name ? `Who viewed ${name} | Protocol Labs Directory` : 'Who viewed this team | Protocol Labs Directory',
    robots: { index: false, follow: false },
  };
}
