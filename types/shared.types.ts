import { ITeam } from './teams.types';

export interface IUserInfo {
  isFirstTimeLogin?: boolean;
  name?: string;
  email?: string;
  profileImageUrl?: string;
  uid?: string;
  roles?: string[];
  leadingTeams?: string[];
  /** Teams the member is a Team Admin of, never one from `leadingTeams`. Absent in old sessions: none (LAB-3816). */
  adminTeams?: string[];
  accessLevel?: 'L0' | 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'Rejected';
  mainTeamName?: string;
  isTierViewer?: boolean;
  signUpSource?: string;
  /** In the cookie, entries carry only `code` (UserInfoChecker's compactRbac);
   *  the API's names and descriptions overflowed it. */
  rbac?: {
    status: 'PENDING' | 'VERIFIED' | 'APPROVED' | 'REJECTED';
    policies: {
      uid?: string;
      code: string;
      name?: string;
      description?: null;
      role?: string;
      group?: string;
    }[];
    effectivePermissions: {
      uid?: string;
      code: string;
      description?: string;
    }[];
    roles: {
      uid?: string;
      code: string;
      name?: string;
      description?: string;
    }[];
  } | null;
}

export interface Option {
  label: string;
  value: string;
}

export interface IAnalyticsUserInfo {
  name: string | undefined;
  email: string | undefined;
  roles: string[] | undefined;
}

export type IGetRequestOptions = {
  select?: string;
  with?: string;
};

export type IListOptions = IGetRequestOptions & {
  orderBy?: string;
  name__istartswith?: string;
  pagination?: boolean;
  query?: any;
};

export interface IFilterSelectedItem {
  selected: boolean;
  value: string;
  disabled: boolean;
}

export interface IFormatedFilterValues {
  tags?: { value: string; selected: boolean; disabled: boolean }[];
  membershipSources?: { value: string; selected: boolean; disabled: boolean }[];
  fundingStage?: { value: string; selected: boolean; disabled: boolean }[];
  technology?: { value: string; selected: boolean; disabled: boolean }[];
  skills?: { selected: boolean; value: string; disabled: boolean }[];
  region?: { selected: boolean; value: string; disabled: boolean }[];
  country?: { selected: boolean; value: string; disabled: boolean }[];
  metroArea?: { selected: boolean; value: string; disabled: boolean }[];
}

export type IFocusArea = {
  uid: string;
  title: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  parentUid: string;
  children: IFocusArea[];
  teamAncestorFocusAreas: ITeam[];
  projectAncestorFocusAreas: any;
};

export type IAnalyticsFocusArea = {
  id: string;
  title: string;
};

export interface IAnalyticsTeamInfo {
  name: string;
  shortDescription: string;
}

export interface IFormStepIndicatorProps {
  steps: any;
  defaultStep: string;
  uniqueKey: string;
  title: string;
  subTitle: string;
}
