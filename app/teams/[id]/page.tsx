import Error from '@/components/core/error';
import { TeamContactInfo } from '@/components/page/team-details/TeamContactInfo';
import { TeamProjects } from '@/components/page/team-details/TeamProjects';
import { AiGeneratedTeamProfileBanner } from '@/components/page/team-details/AiGeneratedTeamProfileBanner';
import { UnsavedEditsPageGuard } from '@/components/common/profile/UnsavedEdits';
import { TeamDetails } from '@/components/page/team-details/TeamDetails';
import { TeamMembers } from '@/components/page/team-details/TeamMembers';
import { getMembers } from '@/services/members.service';
import { getAllTeams, getTeam, getTeamUIDByAirtableId } from '@/services/teams.service';
import { getTeamProfileLookup } from '@/services/teams/teamProfileLookup';
import { IMember } from '@/types/members.types';
import { IFormatedTeamProject, ITeam, ITeamDetailParams } from '@/types/teams.types';
import { hasProjectEditAccess, sortMemberByRole } from '@/utils/common.utils';
import { teamRoleOpens } from '@/utils/team/teamRights';
import { AIRTABLE_REGEX, PAGE_ROUTES, SOCIAL_IMAGE_URL } from '@/utils/constants';
import { getCookiesFromHeaders } from '@/utils/next-helpers';
import { absoluteUrl, htmlToPlainSnippet, PROFILE_ERROR_ROBOTS } from '@/utils/seo';
import { Metadata, ResolvingMetadata } from 'next';
import { RedirectType, notFound, redirect } from 'next/navigation';
import styles from './page.module.css';
import { getFocusAreas } from '@/services/common.service';
import { IFocusArea } from '@/types/shared.types';
import SelectedFocusAreas from '@/components/core/selected-focus-area';
import TeamIrlContributions from '@/components/page/team-details/team-irl-contributions';
import { TeamProfileEvents } from '@/components/page/team-details/TeamEventsSection';
import { getTeamEventsPublic, type TeamEvents } from '@/services/events/profile-events.service';
import {
  startTeamSuggestions,
  type SuggestedItem,
  type SuggestionsRead,
} from '@/services/profile-suggestions/profile-suggestions.service';
import { SHOW_EVENT_DRAWER } from '@/utils/event-drawer';
import { BackButton } from '@/components/ui/BackButton';
import React from 'react';
import clsx from 'clsx';
import { TeamInvestorDetails } from '@/components/page/team-details/TeamInvestorDetails';
import { TeamMembershipSource, TeamCommunitiesSection } from '@/components/page/team-details/TeamsTagsListSection';
import { isAdminUser } from '@/utils/user/isAdminUser';
import { TeamFocusAreas } from '@/components/page/team-details/TeamFocusAreas';
import { TeamNewsRail } from '@/components/page/team-details/TeamNews';
import { fetchTeamNewsByTeam } from '@/services/team-news/team-news.service';
import { TEAM_NEWS_PREVIEW_LIMIT } from '@/services/team-news/constants';
import { hasTeamNewsItems } from '@/services/team-news/team-news.utils';
import { canPostTeamNews } from '@/components/page/team-details/TeamNews/canPostTeamNews';
import type { ITeamNewsByTeamResponse } from '@/types/team-news.types';
import { getTeamFollowers } from '@/services/follow/follow.service';
import type { ITeamFollowersResponse } from '@/types/follow.types';
import { TeamOpenRolesSection } from '@/components/page/team-details/TeamOpenRoles';
import { selectTeamOpenRoles } from '@/components/page/team-details/TeamOpenRoles/selectTeamOpenRoles';
import { getJobsList } from '@/app/actions/jobs.actions';
import type { IJobTeamGroup } from '@/types/jobs.types';
import layoutStyles from './TeamProfileLayout.module.scss';
import { JsonLdScript } from '@/components/core/json-ld/JsonLdScript';
import { buildTeamJsonLd } from '@/services/seo/entity-jsonld';
import { MemberSignalViewTracker } from '@/components/core/MemberSignalViewTracker';
import { signInReturnLink } from '@/components/page/team-details/utils/signInReturnLink';
import { EDIT_PROFILE_PARAM } from '@/components/page/team-details/TeamDetails/utils/openEditFromLink';
import { POST_NEWS_PARAM } from '@/components/page/team-details/TeamNews/openPostFromLink';
import { EditAccessRequests, TeamEditAccessProvider } from '@/components/page/team-details/TeamEditAccess';
import { ACCESS_REQUEST_PARAM } from '@/components/page/team-details/TeamEditAccess/accessRequestLink';
import { TeamPageViewRecorder } from '@/components/page/team-details/TeamPageViewRecorder';

async function Page(props: {
  params: Promise<ITeamDetailParams>;
  searchParams: Promise<{ backTo?: string; edit?: string | string[] } & Record<string, string | string[] | undefined>>;
}) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const teamId: string = params?.id;
  const backTo = searchParams?.backTo || '/teams';

  /* `?edit=profile` opens the team's edit form (LAB-3504: the F1 email's "Keep your team profile up to date").
     Signed out, sign in first and come back to the same link; who may edit is decided in `TeamDetails`, where the
     user store knows directory admins. `?post=news` opens the news post form the same way (LAB-3534: the F1 email's
     "Post team updates"); who may post is decided in `TeamNewsRail`. `?accessRequest=<uid>` shows a request for
     Team Admin access (LAB-3817, the email to a reviewer); the API decides who may see it. */
  const openEditOnLoad = searchParams?.edit === EDIT_PROFILE_PARAM;
  const openPostOnLoad = searchParams?.post === POST_NEWS_PARAM;
  const accessRequest = searchParams?.[ACCESS_REQUEST_PARAM];
  const linkedRequestUid = (typeof accessRequest === 'string' && accessRequest) || null;
  if (openEditOnLoad || openPostOnLoad || linkedRequestUid) {
    const { isLoggedIn: signedIn } = await getCookiesFromHeaders();
    if (!signedIn) {
      redirect(
        signInReturnLink(`${PAGE_ROUTES.TEAMS}/${encodeURIComponent(teamId)}`, searchParams, [
          'edit',
          'post',
          ACCESS_REQUEST_PARAM,
        ]),
        RedirectType.replace,
      );
    }
  }
  const {
    team,
    members,
    focusAreas,
    isLoggedIn,
    userInfo,
    teamProjectList,
    hasProjectsEditAccess = false,
    redirectTeamUid,
    isError,
    isNotFound,
    hasEditAsksAccess,
    teamNews,
    followers,
    openRoles,
    teamEvents,
    suggestedTeams = [],
  } = await getPageData(teamId);

  if (redirectTeamUid) {
    redirect(`/teams/${redirectTeamUid}`, RedirectType.replace);
  }

  // A real 404 only when the API says the team does not exist (LAB-2922) or is hidden from this visitor (LAB-3087);
  // any other failure keeps the error page.
  if (isNotFound) {
    notFound();
  }

  if (isError) {
    return <Error />;
  }

  function hasInvestorData() {
    return (
      team.investorProfile?.investmentFocus?.length ||
      team.investorProfile?.investInStartupStages?.length ||
      team.investorProfile?.investInFundTypes?.length ||
      team.investorProfile?.typicalCheckSize
    );
  }

  const showAiGeneratedTeamProfileBanner =
    teamRoleOpens(userInfo, team.id, 'editTeam') &&
    !!team?.dataEnrichment?.isAIGenerated &&
    team?.dataEnrichment?.status !== 'Reviewed';

  const isCurrentUserTeamMember = !!(isLoggedIn && members?.some((m) => m.id === userInfo?.uid));

  // Mount for logged-in viewers even when the SSR cookie lacks rbac yet —
  // TeamNewsRail recomputes canPost from the client store (UserInfoChecker).
  const canPost = canPostTeamNews(team, userInfo, isCurrentUserTeamMember);
  const showNewsRail = hasTeamNewsItems(teamNews) || canPost || !!isLoggedIn;

  const teamDetailContent = (
    /* Leaving with a section still open and edited asks first — the same guard
       the member profile uses, and it needs nothing from the sections: the two
       controls components every edit form is built from register themselves.
       A client boundary inside a server component, with these children passed
       through as a slot.

       Around the content rather than either return branch, because both render
       it. The interception is a document-level listener, so what it covers does
       not depend on where this sits. */
    <UnsavedEditsPageGuard>
      <JsonLdScript data={buildTeamJsonLd({ ...team, id: team.id || teamId, name: team.name ?? '' })} />
      <MemberSignalViewTracker entityType="team" entityId={team.id || teamId} />
      <TeamPageViewRecorder teamUid={team.id || teamId} />
      <TeamEditAccessProvider teamUid={team.id || teamId} teamName={team.name || 'this team'} members={members ?? []}>
        <BackButton to={backTo} />
        <div className={styles?.teamDetail__container}>
          {/* Details */}
          <div className={styles?.teamDetail__Container__details}>
            {showAiGeneratedTeamProfileBanner && <AiGeneratedTeamProfileBanner team={team} />}
            <TeamDetails
              team={team}
              initialFollowers={followers}
              isCurrentUserTeamMember={isCurrentUserTeamMember}
              openEditOnLoad={openEditOnLoad}
            />
          </div>

          {isLoggedIn && team?.isFund && <TeamInvestorDetails team={team} isLoggedIn={isLoggedIn} />}

          {/* contact */}
          <div className={styles?.teamDetail__container__contact}>
            <TeamContactInfo team={team} />
          </div>

          <TeamMembershipSource team={team} />
          <TeamCommunitiesSection team={team} />

          {/* Events (LAB-3219): what the team's members are going to and its past events, Demo Day first, in place of
              the Contributions tiles behind the event drawer flag. Past events come from the server without a token
              (design D5); a signed-in viewer's upcoming events load on the client. */}
          {SHOW_EVENT_DRAWER && (
            <TeamProfileEvents
              teamUid={team.id || teamId}
              teamName={team.name || 'This team'}
              serverEvents={teamEvents}
              isLoggedIn={!!isLoggedIn}
            />
          )}

          {/* Irl Contribuions */}
          {!SHOW_EVENT_DRAWER && (team.eventGuests?.length > 0 || team.associations?.length > 0) && (
            <div className={styles?.teamDetail__irlContributions}>
              <TeamIrlContributions team={team} members={members} teamId={teamId} />
            </div>
          )}
          {!!isLoggedIn && (
            <EditAccessRequests
              teamUid={team.id || teamId}
              teamName={team.name || 'this team'}
              members={members ?? []}
              linkedRequestUid={linkedRequestUid}
            />
          )}
          {/* Member */}
          <div className={styles?.teamDetail__container__member}>
            <TeamMembers team={team} members={members} isLoggedIn={!!isLoggedIn} />
          </div>

          {/* Who the team is looking for, next to who's already there. Absent, not empty,
              when the team isn't hiring — but the host mounts either way, because the
              apply drawer it owns must outlive the list. See `TeamOpenRolesSection`. */}
          {/* `!!` like the jobs page does: `isLoggedIn` comes from a parsed header
              and is `any`, so logged out it is an empty string rather than false. */}
          <TeamOpenRolesSection
            group={openRoles ?? null}
            teamUid={team.id || teamId}
            teamName={team.name || 'This team'}
            isLoggedIn={!!isLoggedIn}
            userInfo={userInfo}
          />

          <TeamFocusAreas team={team} focusAreas={focusAreas || []} teamFocusAreas={team?.teamFocusAreas || []} />

          <TeamProjects
            isLoggedIn={!!isLoggedIn}
            projects={teamProjectList}
            team={team}
            hasProjectsEditAccess={hasProjectsEditAccess}
          />
        </div>
      </TeamEditAccessProvider>
    </UnsavedEditsPageGuard>
  );

  // Suggestions open the rail on their own; `TeamNewsRail` then draws only their card.
  if (showNewsRail || suggestedTeams.length > 0) {
    const railData: ITeamNewsByTeamResponse = teamNews ?? {
      teamUid: teamId,
      teamName: team.name ?? 'This team',
      page: 1,
      limit: TEAM_NEWS_PREVIEW_LIMIT,
      total: 0,
      items: [],
    };

    return (
      <div className={clsx(layoutStyles.layout, suggestedTeams.length > 0 && layoutStyles.withSuggestions)}>
        <div className={`${styles?.teamDetail} ${layoutStyles.mainCol}`}>{teamDetailContent}</div>
        <TeamNewsRail
          teamUid={teamId}
          teamName={team.name ?? railData.teamName}
          initialData={railData}
          canPost={canPost}
          isCurrentUserTeamMember={!!isCurrentUserTeamMember}
          teamStatus={team.status}
          memberUid={userInfo?.uid}
          openPostOnLoad={openPostOnLoad}
          suggestedTeams={suggestedTeams}
        />
      </div>
    );
  }

  return <div className={styles?.teamDetail}>{teamDetailContent}</div>;
}

export default Page;

async function getPageData(teamId: string) {
  let teamNews: ITeamNewsByTeamResponse | null = null;
  const { userInfo, authToken, isLoggedIn } = await getCookiesFromHeaders();

  let team: ITeam = {
    id: '',
    name: '',
    logo: '',
    logoUid: '',
    shortDescription: '',
    website: '',
    twitter: '',
    contactMethod: '',
    linkedinHandle: '',
    longDescription: null,
    fundingStage: { title: '' },
    membershipSources: [],
    industryTags: [],
    technologies: [],
    role: '',
    maintainingProjects: [],
    contributingProjects: [],
    officeHours: '',
    teamFocusAreas: [],
    asks: [],
  };
  let members: IMember[] = [];
  let focusAreas: IFocusArea[] = [];
  let hasProjectsEditAccess = false;
  let teamProjectList: IFormatedTeamProject[] = [];
  let isError = false;
  let isNotFound = false;
  let memberTeams: never[] = [];
  let hasEditAsksAccess: boolean = false;
  let followers: ITeamFollowersResponse | null = null;
  let openRoles: IJobTeamGroup | null = null;
  let teamEvents: TeamEvents | null = null;
  let suggestions: SuggestionsRead | undefined;

  try {
    if (AIRTABLE_REGEX.test(teamId)) {
      const teamUidResponse = await getTeamUIDByAirtableId(teamId);
      if (teamUidResponse?.error || teamUidResponse?.length === 0) {
        isError = true;
        return { isError, team, userInfo };
      }
      const redirectTeamUid = teamUidResponse[0]?.uid;
      return { redirectTeamUid, team, members, hasProjectsEditAccess, teamProjectList, userInfo };
    }

    // "Teams you might like" (LAB-3731), without a token. Read beside everything below and taken last.
    suggestions = startTeamSuggestions(teamId);

    const [
      teamResponse,
      teamMembersResponse,
      focusAreaResponse,
      teamNewsResponse,
      followersResponse,
      jobsResponse,
      teamEventsResponse,
    ] = await Promise.all([
      getTeam(
        teamId,
        {
          with: 'logo,technologies,membershipSources,industryTags,fundingStage,teamMemberRoles.member,asks',
        },
        authToken,
      ),
      getMembers(
        {
          'teamMemberRoles.team.uid': teamId,
          isVerified: 'all',
          select:
            'uid,name,isVerified,image.url,officeHours,ohStatus,skills.title,customSkills,teamMemberRoles.team.uid,projectContributions,teamMemberRoles.team.name,teamMemberRoles.role,teamMemberRoles.teamLead,teamMemberRoles.teamAdmin,teamMemberRoles.mainTeam',
          pagination: false,
        },
        teamId,
        0,
        0,
        isLoggedIn,
        authToken,
      ),
      getFocusAreas('Team', {}),
      fetchTeamNewsByTeam(teamId, { page: 1, limit: TEAM_NEWS_PREVIEW_LIMIT }, authToken),
      isLoggedIn ? getTeamFollowers(teamId, { authToken }) : Promise.resolve(null),
      // `limit` pages teams, not roles, so one group carries all of this team's
      // postings. `getJobsList` resolves an error object rather than throwing, which
      // matters here: the catch below turns any throw into a 404 for the whole
      // profile, and a jobs-API blip must not take the team page down with it.
      getJobsList(`teamUid=${encodeURIComponent(teamId)}&limit=1`),
      // The Events section's past events, without a token (LAB-3219, design D5). Resolves `null` on any failure
      // rather than throwing, for the same reason as the jobs read above.
      SHOW_EVENT_DRAWER ? getTeamEventsPublic(teamId) : Promise.resolve(null),
    ]);
    // The API answers a team with 403 only when it is hidden (`L0`) from this viewer: "Team is inactive" when logged
    // out, "Requestor does not have permission…" when logged in but neither the team's lead nor an admin. Either way
    // the team does not exist for them, so it is the not-found page rather than "Oh snap" (LAB-3087).
    if (teamResponse?.error?.status === 404 || teamResponse?.error?.status === 403) {
      isNotFound = true;
      return { isNotFound, team, userInfo };
    }

    teamNews = teamNewsResponse;
    followers = followersResponse;
    openRoles = selectTeamOpenRoles(jobsResponse, teamId);
    teamEvents = teamEventsResponse;

    if (isLoggedIn) {
      const allTeams = await getAllTeams(
        authToken,
        {
          'teamMemberRoles.member.uid': userInfo.uid,
          select: 'uid,name,logo.url,industryTags.title,teamMemberRoles.role,teamMemberRoles.mainTeam,officeHours',
          pagination: false,
        },
        0,
        0,
      );
      if (!allTeams?.error) {
        memberTeams = allTeams?.data?.formattedData ?? [];
      }
    }

    if (teamResponse?.error || teamMembersResponse?.error || focusAreaResponse?.error) {
      isError = true;
      return { isError, team, userInfo };
    }

    team = teamResponse?.data?.formatedData;
    if (!isLoggedIn && team['officeHours']) {
      delete team['officeHours'];
    }

    members = teamMembersResponse?.data?.formattedData?.sort(sortMemberByRole);
    hasEditAsksAccess =
      members.some((member: any) => member.id === userInfo.uid) ||
      (Array.isArray(userInfo?.roles) ? isAdminUser(userInfo) : false);
    focusAreas = focusAreaResponse.data;
    focusAreas = focusAreas.filter((data: IFocusArea) => !data.parentUid);
    const maintainingProjects = team?.maintainingProjects?.map((project: any) => {
      return {
        ...project,
        teamUid: project?.maintainingTeamUid,
        isMaintainingProject: true,
      };
    });

    const contributingProjects = team?.contributingProjects ?? [];
    for (const mem of members) {
      if (mem.id === userInfo?.uid && authToken) {
        hasProjectsEditAccess = true;
        break;
      }
    }
    teamProjectList = [...maintainingProjects, ...contributingProjects];
    teamProjectList = teamProjectList
      ?.filter((project) => !project.isDeleted)
      .map((project: any) => {
        return {
          ...project,
          hasEditAccess: hasProjectEditAccess(userInfo, project, isLoggedIn, memberTeams),
        };
      });
    if (isAdminUser(userInfo) && authToken) {
      hasProjectsEditAccess = true;
    }
    if (hasProjectsEditAccess) {
      team.logoUid = team.logoUid;
    }
    // Only the wait beyond the reads above is limited; an empty list on any failure, never a throw.
    const suggestedTeams = await suggestions.take();
    return {
      team,
      members,
      focusAreas,
      isLoggedIn,
      userInfo,
      teamProjectList,
      hasProjectsEditAccess,
      hasEditAsksAccess,
      teamNews,
      followers,
      openRoles,
      teamEvents,
      suggestedTeams,
    };
  } catch (error: any) {
    console.error(error);
    // A thrown lookup is a failure, not a missing team: it keeps the error page and its 200 (LAB-2922).
    isError = true;
    return { isError, team, isLoggedIn };
  } finally {
    // An error or a missing team returned above without the suggestions: end their request.
    suggestions?.drop();
  }
}

type IGenerateMetadata = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export async function generateMetadata(props: IGenerateMetadata, parent: ResolvingMetadata): Promise<Metadata> {
  const params = await props.params;
  const teamId = params.id;
  // Shared with the layout's not-found check, so the two make one request (LAB-2922).
  const teamResonse = await getTeamProfileLookup(teamId);
  if (teamResonse?.error) {
    return {
      title: 'Protocol Labs Directory',
      robots: PROFILE_ERROR_ROBOTS,
      description:
        'The Protocol Labs Directory helps network members orient themselves within the network by making it easy to learn about other teams and members, including their roles, capabilities, and experiences.',
      openGraph: {
        images: [
          {
            url: SOCIAL_IMAGE_URL,
            width: 1280,
            height: 640,
            alt: 'Protocol Labs Directory',
            type: 'image/jpeg',
          },
        ],
      },
      twitter: {
        card: 'summary_large_image',
        images: [SOCIAL_IMAGE_URL],
      },
    };
  }
  const team = teamResonse?.data?.formatedData;
  const previousImages = (await parent).openGraph?.images || [];
  const logo = team?.logo || SOCIAL_IMAGE_URL;
  // Through absoluteUrl, which drops a trailing slash on the base: joined by hand, a base ending in "/" gave a
  // canonical of "https://host//teams/…" (LAB-2924).
  const pageUrl = absoluteUrl(`${PAGE_ROUTES.TEAMS}/${teamId}`);
  // The team's own words, so each profile has a description of its own rather than one template (LAB-2923).
  const description =
    htmlToPlainSnippet(team?.shortDescription) ||
    htmlToPlainSnippet(team?.longDescription) ||
    (team?.name ? `${team.name} on Protocol Labs Directory` : 'Explore teams across the Protocol Labs network.');
  return {
    title: `${team?.name} | Protocol Labs Directory`,
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      type: 'website',
      url: pageUrl,
      description,
      images: [logo, ...previousImages],
    },
    twitter: { description },
  };
}
