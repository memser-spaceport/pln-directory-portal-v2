import { canEditTeamMember, hasTeamRight, teamRoleOpens, type TeamRight } from '@/utils/team/teamRights';
import { knowsTeamAdmin, marksForRole, teamRoleOf, withPendingChanges, withRole } from '@/utils/team/teamRoles';
import type { IUserInfo } from '@/types/shared.types';

/** LAB-3816: what each role on a team opens, and what a role change sends. */

const RIGHTS: TeamRight[] = [
  'editTeam',
  'manageMembers',
  'manageAttendance',
  'manageJobs',
  'giveTeamAdmin',
  'changeRoles',
  'setApplicantEmail',
];
const opened = (user: IUserInfo | null) => RIGHTS.filter((right) => hasTeamRight(user, 't1', right));

const teamAdmin: IUserInfo = { uid: 'u2', leadingTeams: [], adminTeams: ['t1'] };
const directoryAdmin = {
  uid: 'u3',
  rbac: { effectivePermissions: [{ code: 'directory.admin.full' }] },
} as unknown as IUserInfo;

describe('team rights', () => {
  it('gives a lead and a directory admin every right, and a Team Admin all but changing roles and the applicant address', () => {
    expect(opened({ uid: 'u1', leadingTeams: ['t1'] })).toEqual(RIGHTS);
    expect(opened(directoryAdmin)).toEqual(RIGHTS);
    expect(opened(teamAdmin)).toEqual(['editTeam', 'manageMembers', 'manageAttendance', 'manageJobs', 'giveTeamAdmin']);
  });

  it('gives nothing to a member, to a role on another team, to a session without adminTeams, or signed out', () => {
    expect(opened({ uid: 'u4', leadingTeams: ['t2'], adminTeams: ['t3'] })).toEqual([]);
    expect(opened({ uid: 'u4' })).toEqual([]);
    expect(opened(null)).toEqual([]);
    expect(hasTeamRight(teamAdmin, undefined, 'editTeam')).toBe(false);
  });

  it('does not count a directory admin in a check of the team role only', () => {
    expect(teamRoleOpens(directoryAdmin, 't1', 'editTeam')).toBe(false);
  });

  it('lets a Team Admin edit ordinary members only', () => {
    expect(canEditTeamMember(teamAdmin, 't1', { teamLead: false, teamAdmin: false })).toBe(true);
    expect(canEditTeamMember(teamAdmin, 't1', { teamLead: true })).toBe(false);
    expect(canEditTeamMember(teamAdmin, 't1', { teamAdmin: true })).toBe(false);
    expect(canEditTeamMember({ uid: 'u1', leadingTeams: ['t1'] }, 't1', { teamLead: true })).toBe(true);
    expect(canEditTeamMember({ uid: 'u4' }, 't1', {})).toBe(false);
  });
});

describe('team roles', () => {
  it('sends one mark at most, and clears the stored admin mark', () => {
    const stored = { teamLead: false, teamAdmin: true };
    expect(marksForRole('lead', stored)).toEqual({ teamLead: true, teamAdmin: false });
    expect(marksForRole('member', stored)).toEqual({ teamLead: false, teamAdmin: false });
    expect(marksForRole('admin', { teamLead: true, teamAdmin: false })).toEqual({ teamLead: false, teamAdmin: true });
    expect(teamRoleOf({ teamLead: true, teamAdmin: true })).toBe('lead');
  });

  it('never sends teamAdmin to a backend that does not store it', () => {
    expect(marksForRole('lead', { teamLead: false })).toEqual({ teamLead: true });
    expect(withRole({ teamLead: true, teamAdmin: undefined }, 'member', 'Update')).toEqual({
      teamLead: false,
      status: 'Update',
    });
    expect(knowsTeamAdmin([{ teamLead: true }, undefined])).toBe(false);
    expect(knowsTeamAdmin([{ teamLead: true, teamAdmin: false }])).toBe(true);
  });

  it('puts unsaved changes on the list read again, without people who left or were added meanwhile', () => {
    const member = (id: string, teams: object) => ({ id, teams: teams as { status?: string; teamLead?: boolean } });
    const result = withPendingChanges(
      [member('kept', { teamLead: false }), member('changed', { teamLead: false }), member('joined', {})],
      [
        member('kept', { teamLead: true }),
        member('changed', { teamLead: true, status: 'Update' }),
        member('left', { status: 'Update' }),
        member('joined', { status: 'Add' }),
        member('new', { status: 'Add' }),
      ],
    );

    expect(result).toEqual([
      member('new', { status: 'Add' }),
      member('kept', { teamLead: false }),
      member('changed', { teamLead: true, status: 'Update' }),
      member('joined', {}),
    ]);
  });
});
