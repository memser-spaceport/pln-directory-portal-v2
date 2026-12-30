import { IMemberInactiveTeam, IMemberListOptions } from '@/types/members.types';
import { getHeader } from '@/utils/common.utils';
import { PRIVACY_CONSTANTS } from '@/utils/constants';
import {
  hidePreferences,
  parseMemberDetails,
  getUniqueFilters,
  handleHostAndSpeaker,
  parseMemberDetailsForTeams,
  getVisibleSocialHandles,
} from '@/utils/member.utils';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { isAdminUser } from '@/utils/user/isAdminUser';
import { USE_ACCESS_CONTROL_V2 } from '@/utils/feature-flags';
import { getCookiesFromClient } from '@/utils/third-party.helper';
import { isJobSearchStatus } from '@/services/jobs/job-board-viewer';

export const MEMBER_PROFILE_VISIBLE = 'member.profile.visible';

const resolveAuthToken = (authToken?: string) => {
  if (authToken) return authToken;
  if (typeof window !== 'undefined') {
    return getCookiesFromClient().authToken || '';
  }
  return '';
};

export const getFilterValuesForQuery = async (options?: IMemberListOptions | null, authToken?: string) => {
  handleHostAndSpeaker(options);
  const response = await fetch(
    `${process.env.DIRECTORY_API_URL}/v1/members/filters${options ? '?' : ''}${options ? new URLSearchParams(options as any) : ''}`,
    {
      cache: 'force-cache',
      method: 'GET',
      next: { tags: ['member-filters'] },
      headers: getHeader(authToken ?? ''),
    },
  );

  if (!response.ok) {
    return { isError: true, error: { status: response.status, statusText: response.statusText } };
  }
  const result = await response.json();
  return result;
};

export const getMembers = async (
  options: IMemberListOptions,
  teamId: string,
  currentPage: number,
  limit: number,
  isLoggedIn: boolean,
  authToken?: string,
) => {
  handleHostAndSpeaker(options);
  const token = resolveAuthToken(authToken);
  const response = await fetch(
    `${process.env.DIRECTORY_API_URL}/v1/members?page=${currentPage}&limit=${limit}&${new URLSearchParams(options as any)}`,
    {
      method: 'GET',
      headers: getHeader(token),
      ...(token ? { cache: 'no-store' as RequestCache } : { next: { tags: ['member-list'] } }),
    },
  );

  if (!response?.ok) {
    return { error: { status: response?.status, statusText: response?.statusText } };
  }
  const result = await response?.json();

  const formattedData: any = parseMemberDetails(result.members, teamId, isLoggedIn);
  return { data: { formattedData, status: response?.status } };
};

export const getMembersFilters = async (options: IMemberListOptions, isUserLoggedIn: boolean) => {
  handleHostAndSpeaker(options);
  const [valuesByFilter, availableValuesByFilter] = await Promise.all([
    getMembersFiltersValues({ plnFriend: false }, isUserLoggedIn),
    getMembersFiltersValues(options, isUserLoggedIn),
  ]);

  if (valuesByFilter?.error || availableValuesByFilter?.error) {
    return { error: {} };
  }
  const parsedValuesByFilter = getUniqueFilters(valuesByFilter.data?.formattedData);
  const parsedAvailableValuesByFilter = getUniqueFilters(availableValuesByFilter?.data?.formattedData);
  return { parsedValuesByFilter, parsedAvailableValuesByFilter };
};

const getMembersFiltersValues = async (options: IMemberListOptions = {}, isUserLoggedIn: boolean) => {
  return await getMembers(
    {
      ...options,
      pagination: false,
      select: 'skills.title,location.metroArea,location.city,location.continent,location.country',
    },
    '',
    0,
    0,
    isUserLoggedIn,
  );
};

export const getMemberUidByAirtableId = async (id: string) => {
  const requestOPtions: RequestInit = {
    method: 'GET',
    headers: getHeader(''),
    cache: 'force-cache',
    next: { tags: ['member-airtable'] },
  };
  const query = { airtableRecId: id, select: 'uid' };
  const response = await fetch(
    `${process.env.DIRECTORY_API_URL}/v1/members?${new URLSearchParams(query)}`,
    requestOPtions,
  );
  const result = await response?.json();
  if (!response?.ok) {
    return { error: { statusText: response?.statusText } };
  }
  return result;
};

export const getMemberRepositories = async (id: string, options = {}) => {
  const requestOPtions: RequestInit = {
    method: 'GET',
    headers: getHeader(''),
    cache: 'force-cache',
    next: { tags: ['member-repositories'] },
    ...options,
  };
  const response = await fetch(`${process.env.DIRECTORY_API_URL}/v1/members/${id}/git-projects`, requestOPtions);
  if (!response?.ok) {
    return { error: { status: response?.status, statusText: response?.statusText } };
  }
  const result = await response?.json();
  return result;
};

export const getMember = async (
  id: string,
  query: any,
  isLoggedIn?: boolean,
  userInfo?: any,
  isHidePref: boolean = true,
  fetchNew?: boolean,
  authToken?: string,
) => {
  const token = resolveAuthToken(authToken);
  const requestOPtions: RequestInit = { method: 'GET', headers: getHeader(token) };
  if (fetchNew || token) {
    requestOPtions.cache = 'no-store';
  } else {
    requestOPtions.cache = 'force-cache';
    requestOPtions.next = { tags: ['member-detail'] };
  }
  const memberResponse = await fetch(
    `${process.env.DIRECTORY_API_URL}/v1/members/${id}?${new URLSearchParams(query)}`,
    requestOPtions,
  );
  // let memberRepository;
  let member;

  if (!memberResponse?.ok) {
    return { error: { status: memberResponse?.status, statusText: memberResponse?.statusText } };
  }

  const result = await memberResponse?.json();

  const teamAndRoles: { teamTitle: any; role: any; teamUid: any }[] = [];
  const teams =
    result.teamMemberRoles?.map((teamMemberRole: any) => {
      teamAndRoles.push({
        teamTitle: teamMemberRole.team?.name,
        role: teamMemberRole.role,
        teamUid: teamMemberRole.team?.uid,
      });

      return {
        id: teamMemberRole?.team?.uid || '',
        name: teamMemberRole?.team?.name || '',
        role: teamMemberRole?.role || '',
        teamLead: !!teamMemberRole?.teamLead,
        mainTeam: !!teamMemberRole?.mainTeam,
        logo: teamMemberRole?.team?.logo?.url ?? '',
        isFund: teamMemberRole?.team?.isFund,
        investmentTeam: teamMemberRole.investmentTeam,
        investorProfile: teamMemberRole?.team?.investorProfile,
        website: teamMemberRole?.team?.website,
      };
    }) || [];

  const inactiveTeams: IMemberInactiveTeam[] = (result.inactiveTeamMemberRoles ?? []).map(
    (item: { teamUid: string; role: string | null; team: { name: string; logo: { url: string } | null } }) => ({
      id: item.teamUid,
      name: item.team.name,
      role: item.role ?? '',
      logo: item.team.logo?.url ?? '',
    }),
  );

  const mainTeam = teams.find((team: any) => team?.mainTeam);
  const teamLead = teams.some((team: any) => team?.teamLead);

  member = {
    id: result.uid,
    name: result.name,
    role: result.role,
    email: result.email,
    bio: result.bio,
    imageUid: result.image?.uid,
    profile: result.image?.url,
    githubHandle: result.githubHandler || null,
    discordHandle: result.discordHandler || null,
    telegramHandle: result.telegramHandler || null,
    twitter: result.twitterHandler || null,
    blueskyHandle: result.blueskyHandler || null,
    officeHours: result.officeHours || null,
    scheduleMeetingCount: result.scheduleMeetingCount || 0,
    location: result?.location,
    skills: result.skills || [],
    customSkills: result.customSkills ?? [],
    teamLead,
    projectContributions: result.projectContributions ?? null,
    teams,
    inactiveTeams,
    mainTeam,
    openToWork: result.openToWork || false,
    linkedinHandle: result.linkedinHandler,
    repositories: [],
    teamAndRoles: teamAndRoles,
    preferences: result.preferences ?? null,
    isSubscribedToNewsletter: result?.isSubscribedToNewsletter ?? false,
    isVerified: result?.isVerified,
    eventGuests: result?.eventGuests ?? [],
    linkedinProfile: result?.linkedinProfile,
    accessLevel: result?.accessLevel,
    ohInterest: result.ohInterest,
    ohHelpWith: result.ohHelpWith,
    ohStatus: result.ohStatus,
    investorProfile: result.investorProfile,
    signUpSource: result.signUpSource,
    /** Optional profile text. The job-board application snapshot reads
     *  `currentCompany ?? main team name`, so anything quoting the applicant's
     *  company should prefer this to stay in step with what is actually sent. */
    currentCompany: result.currentCompany ?? null,
    /**
     * PL-Team-only. The API omits this field entirely for anyone but the member
     * themselves (or an admin) — absent, not null — so its presence here is
     * already the permission check having passed. Validated rather than passed
     * through so an unknown value surfaces instead of quietly failing the
     * apply gate; this mapping is explicit field by field, and a field left out
     * of it is a field that silently never arrives.
     */
    jobSearchStatus: isJobSearchStatus(result.jobSearchStatus) ? result.jobSearchStatus : null,

    rbac: {
      status: result.memberState,
      policies: result.policies,
      effectivePermissions: result.effectivePermissions,
      roles: result.roles,
    },
  };

  const hasEditAccess = isAdminUser(userInfo) || userInfo?.uid === member?.id;
  // The API enforces directory visibility server-side and strips memberState/effectivePermissions
  // for non-self/non-admin viewers, returning `isDirectoryVisible: true` (or 404 when hidden).
  const isDirectoryVisible =
    result.isDirectoryVisible === true ||
    member?.rbac?.status === 'APPROVED' ||
    member?.rbac?.effectivePermissions?.some((p: { code: string }) => p.code === MEMBER_PROFILE_VISIBLE);

  if (USE_ACCESS_CONTROL_V2) {
    if (!hasEditAccess && !isDirectoryVisible) {
      return { error: { status: 404, statusText: 'Member not found' } };
    }
  } else {
    if (!hasEditAccess && ['Rejected', 'L0', 'L1'].includes(member?.accessLevel)) {
      return { error: { status: 404, statusText: 'Member not found' } };
    }
  }

  if (isLoggedIn) {
    const respositorymemberResponse = await getMemberRepositories(member?.id);
    member = { ...member, repositories: respositorymemberResponse };
  }

  if (isLoggedIn && !hasEditAccess) {
    let memberPreferences = member?.preferences;
    let preferences;

    if (!memberPreferences) {
      preferences = JSON.parse(JSON.stringify(PRIVACY_CONSTANTS.DEFAULT_SETTINGS));
    } else {
      preferences = memberPreferences;
    }

    if (isHidePref) {
      hidePreferences(preferences, member);
    }
  }

  const visibleHandles = getVisibleSocialHandles(member);
  member = {
    ...member,
    visibleHandles: visibleHandles,
  };

  if (!isLoggedIn) {
    member = {
      ...member,
      discordHandle: null,
      email: null,
      githubHandle: null,
      twitter: null,
      blueskyHandle: null,
      repositories: [],
      officeHours: result.officeHours,
      telegramHandle: null,
      linkedinHandle: null,
      location: null,
    };
  }

  return { data: { formattedData: member, status: memberResponse?.status } };
};

export const findRoleByName = async (params: any) => {
  const result = await fetch(
    `${process.env.DIRECTORY_API_URL}/v1/members/roles?${new URLSearchParams(params.params as any)}`,
    params,
  );
  const response = await result.json();
  return response;
};

export const getMemberRoles = async (options: IMemberListOptions) => {
  handleHostAndSpeaker(options);
  const response = await fetch(
    `${process.env.DIRECTORY_API_URL}/v1/members/roles?${new URLSearchParams(options as any)}`,
    {
      cache: 'force-cache',
      method: 'GET',
      headers: getHeader(''),
      next: { tags: ['members-roles'] },
    },
  );

  if (!response.ok) {
    return { isError: true, error: { status: response.status, statusText: response.statusText } };
  }

  return await response.json();
};

export const getMembersForProjectForm = async (teamId = null) => {
  let response;
  if (teamId) {
    response = await fetch(
      `${process.env.DIRECTORY_API_URL}/v1/members?teamMemberRoles.team.uid=${teamId}&&select=uid,name,image.url,preferences,teamMemberRoles.teamLead,isVerified,teamMemberRoles.mainTeam,teamMemberRoles.team,teamMemberRoles.role,hasInactiveEmail&&pagination=false&&orderBy=name,asc&isVerified=all`,
      {
        method: 'GET',
        cache: 'no-store',
      },
    );
  } else {
    response = await fetch(
      `${process.env.DIRECTORY_API_URL}/v1/members?select=uid,name,image.url,preferences,teamMemberRoles.teamLead,teamMemberRoles.mainTeam,isVerified,teamMemberRoles.team,teamMemberRoles.role,hasInactiveEmail&&pagination=false&orderBy=name,asc&isVerified=all`,
      {
        method: 'GET',
        cache: 'no-store',
      },
    );
  }

  if (!response.ok) {
    return { isError: true, message: response.statusText };
  }
  const result = await response.json();
  const formattedData = result?.members?.map((member: any) => {
    const mainTeam = member?.teamMemberRoles?.find((team: any) => team?.mainTeam) || null;
    const teamLead = member?.teamMemberRoles?.some((team: any) => team?.teamLead);
    const teams =
      member?.teamMemberRoles?.map((teamMemberRole: any) => ({
        id: teamMemberRole.team?.uid ?? '',
        name: teamMemberRole.team?.name ?? '',
        logo: teamMemberRole?.team?.logo?.url ?? '',
      })) || [];
    return {
      uid: member.uid,
      name: member.name,
      logo: member.image?.url ? member.image?.url : null,
      teamMemberRoles: member?.teamMemberRoles,
      mainTeam: mainTeam,
      teamLead,
      teams,
      preferences: member?.preferences,
      isVerified: member.isVerified,
    };
  });

  return { data: formattedData };
};

export const getMembersForAttendeeForm = async () => {
  const response = await fetch(
    `${process.env.DIRECTORY_API_URL}/v1/members?select=uid,name,image.url,isVerified&pagination=false&orderBy=name,asc&isVerified=all`,
    {
      method: 'GET',
      cache: 'no-store',
    },
  );

  if (!response.ok) {
    return { isError: true, message: response.statusText };
  }
  const result = await response.json();
  const formattedData = result?.members?.map((member: any) => {
    const mainTeam = member?.teamMemberRoles?.find((team: any) => team?.mainTeam) || null;
    const teamLead = member?.teamMemberRoles?.some((team: any) => team?.teamLead);
    const teams =
      member?.teamMemberRoles?.map((teamMemberRole: any) => ({
        id: teamMemberRole.team?.uid ?? '',
        name: teamMemberRole.team?.name ?? '',
        logo: teamMemberRole?.team?.logo?.url ?? '',
      })) || [];
    return {
      uid: member.uid,
      name: member.name,
      logo: member.image?.url ? member.image?.url : null,
      teamMemberRoles: member?.teamMemberRoles,
      mainTeam: mainTeam,
      teamLead,
      teams,
      preferences: member?.preferences,
      isVerified: member?.isVerified,
    };
  });
  return { data: formattedData };
};

export const getMemberInfo = async (memberUid: string, authToken?: string) => {
  const token = resolveAuthToken(authToken);
  const response = await fetch(
    `${process.env.DIRECTORY_API_URL}/v1/members/${memberUid}?${new URLSearchParams({ with: 'image,skills,location,teamMemberRoles.team,memberRoles' })}`,
    {
      cache: 'no-store',
      method: 'GET',
      headers: getHeader(token),
    },
  );
  if (!response?.ok) {
    return { isError: true, status: response.status, message: response.statusText };
  }

  const result = await response?.json();
  const teamMemberRoles = result.teamMemberRoles.map((tm: any) => {
    return {
      teamTitle: tm.team.name,
      teamUid: tm.teamUid,
      role: tm.role,
      team: tm.team,
      investmentTeam: tm.investmentTeam,
      mainTeam: tm.mainTeam,
      teamLead: tm.teamLead,
      teamAdmin: tm.teamAdmin,
      endDate: tm.endDate,
    };
  });

  const skills = result.skills.map((sk: any) => {
    return {
      id: sk.uid,
      name: sk.title,
    };
  });

  const projectContributions = result.projectContributions.map((pc: any) => {
    return {
      uid: pc.uid,
      role: pc?.role,
      projectName: pc?.project?.name ?? '',
      projectUid: pc?.project?.uid,
      startDate: pc?.startDate,
      endDate: pc?.endDate,
      description: pc?.description ?? '',
      currentProject: pc?.currentProject ?? false,
    };
  });

  const formatted = {
    ...result,
    imageUrl: result?.image?.url,
    moreDetails: result.moreDetails ?? '',
    openToWork: result.openToWork ?? false,
    officeHours: result.officeHours ?? '',
    projectContributions: projectContributions,
    teamMemberRoles: teamMemberRoles,
    skills: skills,
    rbac: {
      status: result.memberState,
      policies: result.policies,
      effectivePermissions: result.effectivePermissions,
      roles: result.roles,
    },
  };

  return { data: formatted };
};

export const updateUserDirectoryEmail = async (payload: any, uid: string, header: any) => {
  const result = await fetch(`${process.env.DIRECTORY_API_URL}/v1/members/${uid}/email`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
    headers: header,
  });

  if (!result.ok) {
    // Rejections carry a reason in the body ("email already in use", and so on). Read it
    // defensively — not every failure answers with JSON — so callers can name the cause
    // instead of showing a bare status.
    let errorData: any;

    try {
      errorData = await result.json();
    } catch {
      errorData = undefined;
    }

    return {
      isError: true,
      status: result.status,
      message: errorData?.message || result.statusText,
      errorData,
    };
  }

  const output = await result.json();
  return output;
};

export const getMembersInfoForDp = async (isVerifiedFlag: string = 'all') => {
  const response = await fetch(
    `${process.env.DIRECTORY_API_URL}/v1/members?pagination=false&isVerified=${isVerifiedFlag}&select=uid,name,image`,
    {
      cache: 'no-store',
      method: 'GET',
      headers: getHeader(''),
    },
  );
  if (!response?.ok) {
    return { error: { status: response?.status, statusText: response?.statusText } };
  }
  const result = await response?.json();
  const formattedData: any = result?.members
    ?.map((info: any) => {
      const defaultAvatar = getDefaultAvatar(info.name);

      return {
        id: info.uid,
        name: info.name,
        image: info?.image?.url ?? defaultAvatar,
        imageUrl: info?.image?.url ?? defaultAvatar,
      };
    })
    .sort((a: any, b: any) => a.name.localeCompare(b.name));
  return { data: formattedData };
};

export const updateMember = async (uid: string, payload: any, authToken: string) => {
  const result = await fetch(`${process.env.DIRECTORY_API_URL}/v1/member/${uid}`, {
    cache: 'no-store',
    method: 'PUT',
    body: JSON.stringify(payload),
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  });

  if (!result.ok) {
    const errorData = await result.json();
    return {
      isError: true,
      errorData,
      errorMessage: result.statusText,
      status: result.status,
    };
  }

  const output = await result.json();

  return {
    data: output,
  };
};

export const updateMemberBio = async (uid: string, payload: any, authToken: string) => {
  const result = await fetch(`${process.env.DIRECTORY_API_URL}/v1/members/${uid}`, {
    cache: 'no-store',
    method: 'PATCH',
    body: JSON.stringify(payload),
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  });

  if (!result.ok) {
    const errorData = await result.json();
    return {
      isError: true,
      errorData,
      errorMessage: result.statusText,
      status: result.status,
    };
  }

  const output = await result.json();

  return {
    data: output,
  };
};

export const updateInvestorProfile = async (memberUid: string, payload: any, authToken: string) => {
  const result = await fetch(`${process.env.DIRECTORY_API_URL}/v1/members/${memberUid}/investor-profile`, {
    method: 'PUT',
    body: JSON.stringify(payload),
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
  });

  if (!result.ok) {
    return {
      isError: true,
      errorMessage: result.statusText,
      status: result.status,
    };
  }

  const output = await result.json();

  return {
    data: output,
  };
};

/** The members of a team as Manage Teams reads them. A backend without `teamAdmin` leaves the field out. */
export const manageTeamMembersQuery = (teamUid: string): IMemberListOptions => ({
  'teamMemberRoles.team.uid': teamUid,
  isVerified: 'all',
  select:
    'uid,name,isVerified,image.url,teamMemberRoles.team.uid,teamMemberRoles.team.name,teamMemberRoles.role,teamMemberRoles.teamLead,teamMemberRoles.teamAdmin,teamMemberRoles.mainTeam',
  pagination: false,
});

export const getMemberRolesForTeam = async (options: IMemberListOptions, teamId: string) => {
  const response = await fetch(`${process.env.DIRECTORY_API_URL}/v1/members?${new URLSearchParams(options as any)}`, {
    method: 'GET',
    cache: 'no-store',
    headers: getHeader(''),
  });

  if (!response?.ok) {
    return { error: { status: response?.status, statusText: response?.statusText } };
  }
  const result = await response?.json();
  const formattedData: any = parseMemberDetailsForTeams(result.members, teamId);
  return { data: { formattedData, status: response?.status } };
};

// Fetches member role information for adding a new member to the team
export const getMembersWithRoles = async () => {
  const response = await fetch(
    `${process.env.DIRECTORY_API_URL}/v1/members?select=uid,name,image.url,teamMemberRoles,isVerified,&&pagination=false&orderBy=name,asc&isVerified=all`,
    {
      cache: 'no-store',
      method: 'GET',
      headers: getHeader(''),
    },
  );
  if (!response?.ok) {
    return { error: { status: response?.status, statusText: response?.statusText } };
  }
  const result = await response?.json();
  const formattedData = result?.members?.map((member: any) => ({
    uid: member.uid,
    name: member.name,
    profile: member.image?.url,
    teamMemberRoles: member.teamMemberRoles,
    isVerified: member.isVerified,
  }));
  return { data: formattedData };
};
