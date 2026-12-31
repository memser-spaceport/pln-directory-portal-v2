import type { IUserInfo } from '@/types/shared.types';

import { isAdminUser } from '@/utils/user/isAdminUser';

/**
 * LAB-3816: what a role on a team opens, with the names of the backend's list (`team-rights.ts`). Ask for a right here,
 * not for `leadingTeams` or `adminTeams`. This only shows or hides controls: the API decides.
 *
 * Lead-only and not in the list: applicants, suggested candidates, Candidates, deleting a project, Manage Teams, lead
 * emails. They keep asking `isTeamLeaderOrAdmin`.
 */
export type TeamRight =
  | 'editTeam'
  | 'manageMembers'
  | 'manageAttendance'
  | 'manageJobs'
  /** To make an ordinary or a new member a Team Admin, by hand or by approving their request. */
  | 'giveTeamAdmin'
  /** Every other change of a role: Team Lead, and taking a role away. */
  | 'changeRoles'
  | 'setApplicantEmail';

const RIGHTS_OF_TEAM_ADMIN: readonly TeamRight[] = [
  'editTeam',
  'manageMembers',
  'manageAttendance',
  'manageJobs',
  'giveTeamAdmin',
];

type TeamUser = Pick<IUserInfo, 'leadingTeams' | 'adminTeams'> | null | undefined;

/** Whether the viewer's role on this team opens the right. A lead has every right. Directory Admins are not counted. */
export function teamRoleOpens(user: TeamUser, teamUid: string | null | undefined, right: TeamRight): boolean {
  if (!teamUid) return false;
  if (user?.leadingTeams?.includes(teamUid)) return true;
  return RIGHTS_OF_TEAM_ADMIN.includes(right) && !!user?.adminTeams?.includes(teamUid);
}

/** `teamRoleOpens`, or the viewer is a Directory Admin. */
export function hasTeamRight(
  user: IUserInfo | null | undefined,
  teamUid: string | null | undefined,
  right: TeamRight,
): boolean {
  return isAdminUser(user) || teamRoleOpens(user, teamUid, right);
}

/** Whether the viewer may edit or remove this member: a Team Admin only an ordinary one, so never themselves. */
export function canEditTeamMember(
  user: IUserInfo | null | undefined,
  teamUid: string | null | undefined,
  marks: { teamLead?: boolean; teamAdmin?: boolean } | null | undefined,
): boolean {
  if (hasTeamRight(user, teamUid, 'changeRoles')) return true;
  return hasTeamRight(user, teamUid, 'manageMembers') && !marks?.teamLead && !marks?.teamAdmin;
}
