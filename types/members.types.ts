import { IListOptions } from './shared.types';
import { ITeam, ITeamResponse } from './teams.types';
import type { JobSearchStatus } from '@/services/jobs/job-board-viewer';

export type IMemberListOptions = IListOptions & {
  officeHours__not?: 'null';
  'skills.title__with'?: string;
  'location.continent__with'?: string;
  'location.country__with'?: string;
  'location.metroarea__with'?: string;
  'teamMemberRoles.team.uid'?: string | string[];
  plnFriend?: boolean;
  openToWork?: boolean;
  isRecent?: boolean;
  includeUnVerified?: string;
  isHost?: boolean;
  isSpeaker?: boolean;
  isHostAndSpeaker?: boolean;
  isVerified?: string;
};

export interface IMemberResponse {
  uid: string;
  name: string;
  image: { url: string };
  isVerified: boolean;
  skills: [{ title: string }];
  customSkills?: string[];
  teamMemberRoles: ITeamMemberRole[];
  projectContributions: [];
  location: IMemberLocation;
  email: string;
  githubHandler: string;
  discordHandler: string;
  telegramHandler: string;
  twitterHandler: string;
  blueskyHandler: string;
  officeHours: string;
  ohStatus: null | 'NOT_FOUND' | 'BROKEN' | 'OK';
  teamLead: boolean;
  teams: ITeamResponse;
  mainTeam: IMemberTeam;
  openToWork: boolean;
  linkedinHandler: string;
  repositories: [];
  preferences: {};
  createdAt: string;
  bio?: string;
  /** Lists only, and only for a directory admin viewer; absent otherwise. */
  isJobAspirant?: boolean;
}

/** A closed team the member has a role in. The profile shows it as a disabled item. */
export interface IMemberInactiveTeam {
  id: string;
  name: string;
  role: string;
  logo: string;
}

export interface IProjectContribution {
  currentProject: boolean;
  description: string;
  endDate: string;
  memberUid: string;
  project: {
    contactEmail: string;
    createdAt: string;
    createdBy: string;
    description: string;
    isDeleted: boolean;
    isFeatured: boolean;
    logoUid: string;
    lookingForFunding: boolean;
    maintainingTeamUid: string;
    name: string;
    osoProjectName: string;
    kpis: { key: string; value: string }[];
    logo: {
      cid: string;
      createdAt: string;
      filename: string;
      height: number;
      size: number;
      thumbnailToUid: null;
      type: string;
      uid: string;
      updatedAt: string;
      url: string;
      version: string;
      width: number;
    };
    projectLinks: {
      url: string;
      name: string;
    }[];
    readMe: string;
    tagline: string;
    score: number;
    status?: 'ACTIVE' | 'INACTIVE';
    tags: string[];
    uid: string;
    updatedAt: string;
  };
  projectUid: string;
  role: string;
  startDate: string;
  uid: string;
}

export interface ILinkedinProfile {
  uid: string;
  memberUid: string;
  linkedinProfileId: string;
  linkedinHandler: null;
  profileData: {
    sub: string;
    name: string;
    email: string;
    locale: {
      country: string;
      language: string;
    };
    picture: string;
    given_name: string;
    family_name: string;
    email_verified: boolean;
  };
  isVerified: boolean;
  verifiedAt: string;
  createdAt: string;
  updatedAt: string;
}

export type InvestorProfileType = 'ANGEL' | 'FUND' | 'ANGEL_AND_FUND';

export interface IMember {
  role?: string | null;
  /** Optional free-text company. The job application snapshot prefers this
   *  over the main team name, so read-backs should too. */
  currentCompany?: string | null;
  /** PL-Team-only: the API omits it for anyone but the member or an admin, so
   *  it is `undefined` rather than `null` on other people's profiles. Never
   *  render it publicly or in an application read-back. */
  jobSearchStatus?: JobSearchStatus | null;
  profile?: string | null;
  id: string;
  name: string;
  skills: [{ uid: string; title: string }];
  customSkills?: string[];
  teamMemberRoles?: ITeamMemberRole[];
  projectContributions: IProjectContribution[];
  location: IMemberLocation;
  email?: string | null;
  githubHandle?: string | null;
  discordHandle?: string | null;
  telegramHandle?: string | null;
  twitter?: string | null;
  blueskyHandle?: string | null;
  accessLevel: 'L0' | 'L1' | 'L2' | 'L3' | 'L4' | 'Rejected' | 'L5' | 'L6';
  officeHours: string | null;
  ohInterest?: string[] | null;
  ohHelpWith?: string[] | null;
  ohStatus?: null | 'NOT_FOUND' | 'BROKEN' | 'OK';
  scheduleMeetingCount: number | undefined | null;
  teamLead: boolean;
  teams: ITeam[];
  /** Kept out of `teams`, so the header, the primary team and the edit forms never see a closed team. */
  inactiveTeams?: IMemberInactiveTeam[];
  mainTeam: IMemberTeam | null;
  openToWork: boolean;
  linkedinHandle?: string | null;
  repositories?:
    | {
        createdAt: string;
        description: null;
        name: string;
        updatedAt: string;
        url: string;
      }[]
    | { statusCode: number; message: string };
  preferences: IMemberPreferences;
  bio?: string;
  isVerified?: boolean;
  eventGuests?: [];
  visibleHandles?: string[];
  linkedinProfile: ILinkedinProfile;
  investorProfile?: {
    type: InvestorProfileType;
    investInStartupStages: string[];
    investInFundTypes: string[];
    typicalCheckSize: string;
    investmentFocus: string[];
    secRulesAccepted: boolean;
    isInvestViaFund: boolean;
  };
  signUpSource?: string;
  /** Lists only, and only for a directory admin viewer; absent otherwise. */
  isJobAspirant?: boolean;
  rbac: {
    status: 'PENDING' | 'VERIFIED' | 'APPROVED' | 'REJECTED';
    policies: {
      uid: string;
      code: string;
      name: string;
      description: null;
      role: string;
      group: string;
    }[];
    effectivePermissions: {
      uid: string;
      code: string;
      description: string;
    }[];
    roles: {
      uid: string;
      code: string;
      name: string;
      description: string;
    }[];
  };
}

export interface ILoggedoutMember {}

export interface ILoggedinMember {}

export interface ITeamMemberRole {
  team: ITeamResponse;
  role: string;
  uid: string;
  teamLead: boolean;
  /** Absent when the backend does not know the mark yet (LAB-3816). */
  teamAdmin?: boolean;
  member: IMemberResponse;
  mainTeam: IMemberTeam;
}

export interface IMemberLocation {
  metroArea: string;
  city: string;
  country: string;
  region: string;
  continent: string;
}

export interface IMemberTeam {
  id?: string;
  name?: string;
  role?: string;
  teamLead?: boolean;
  teamAdmin?: boolean;
  mainTeam?: boolean;
  logo?: string;
}

export type TMembersFiltersValues = {
  skills: string[];
  region: string[];
  country: string[];
  metroArea: string[];
  technology: string[];
};

export interface IMemberFilterSelectedItem {
  selected: boolean;
  value: string;
  disabled: boolean;
}

export interface IMemberFilterSelectedItems {
  skills: { selected: boolean; value: string; disabled: boolean }[];
  region: { selected: boolean; value: string; disabled: boolean }[];
  country: { selected: boolean; value: string; disabled: boolean }[];
  metroArea: { selected: boolean; value: string; disabled: boolean }[];
}

export interface IMembersSearchParams {
  searchBy?: string;
  sort?: string;
  skills: string;
  region: string;
  country: string;
  metroArea: string;
  includeFriends: string;
  viewType?: string;
  openToWork: string;
  hasOfficeHours: string;
  memberRoles: string;
  isRecent: string;
  includeUnVerified: string;
  isHost: string;
  isSpeaker: string;
  isSponsor: string;
  isHostAndSpeakerAndSponsor: string;
}

export interface IMemberDetailParams {
  id: string;
}

export interface IMemberPreferences {
  showEmail: boolean;
  showDiscord: boolean;
  showTwitter: boolean;
  showLinkedin: boolean;
  showTelegram: boolean;
  showGithub?: boolean;
  showGithubHandle: boolean;
  showGithubProjects: boolean;
  showBluesky?: boolean;
  showOfficeHoursDialog?: boolean;
}

export interface IMemberRepository {
  name: string;
  description: string;
  url: string;
}

export interface IAnalyticsMemberInfo {
  id: string;
  name: string;
}

/**
 * Raw member record returned by `GET /v1/members/{uid}` and held in `memberData.memberInfo`.
 * Distinct from `IMemberResponse`, which describes the list endpoints.
 */
export interface IMemberUpdateSource {
  imageUid?: string | null;
  name?: string;
  email?: string;
  plnStartDate?: string | null;
  location?: Partial<Pick<IMemberLocation, 'city' | 'region' | 'country'>> | null;
  teamOrProjectURL?: string | null;
  linkedinHandler?: string | null;
  discordHandler?: string | null;
  twitterHandler?: string | null;
  blueskyHandler?: string | null;
  githubHandler?: string | null;
  telegramHandler?: string | null;
  officeHours?: string | null;
  moreDetails?: string | null;
  openToWork?: boolean;
  plnFriend?: boolean;
  teamMemberRoles?: any[];
  projectContributions?: any[];
  skills?: { id?: string; name?: string }[];
  customSkills?: string[];
  bio?: string | null;
  currentCompany?: string | null;
  jobSearchStatus?: JobSearchStatus | null;
}

/** Shape of `newData` accepted by `PUT /v1/member/{uid}`. */
export interface IMemberUpdatePayload {
  imageUid?: string | null;
  name?: string;
  email?: string;
  plnStartDate?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  teamOrProjectURL?: string | null;
  linkedinHandler?: string | null;
  discordHandler?: string | null;
  twitterHandler?: string | null;
  blueskyHandler?: string | null;
  githubHandler?: string | null;
  telegramHandler?: string | null;
  officeHours?: string | null;
  moreDetails?: string | null;
  openToWork?: boolean;
  plnFriend?: boolean;
  teamAndRoles?: any[];
  projectContributions?: any[];
  skills?: { title?: string; uid?: string }[];
  customSkills?: string[];
  bio?: string | null;
  currentCompany?: string | null;
  jobSearchStatus?: JobSearchStatus | null;
}
