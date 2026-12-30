/** LAB-3816: the roles of a member on a team. The texts are here only, for every place that shows them. */
export type TeamRole = 'member' | 'admin' | 'lead';

/** `teamAdmin` is undefined when the backend does not know the mark yet. */
export type TeamRoleMarks = { teamLead?: boolean; teamAdmin?: boolean };

export type TeamRoleOption = { value: TeamRole; label: string; description: string };

export const TEAM_ROLE_OPTIONS: readonly TeamRoleOption[] = [
  { value: 'member', label: 'Member', description: "Is listed on the team. Can't edit it." },
  {
    value: 'admin',
    label: 'Team Admin',
    description: 'Edits the team page, members, events and jobs, and approves edit requests.',
  },
  { value: 'lead', label: 'Team Lead', description: 'Leads the team. Also sees applicants and candidates.' },
];

export function teamRoleLabel(role: TeamRole): string {
  return TEAM_ROLE_OPTIONS.find((option) => option.value === role)!.label;
}

export function teamRoleOf(marks: TeamRoleMarks | null | undefined): TeamRole {
  if (marks?.teamLead) return 'lead';
  return marks?.teamAdmin ? 'admin' : 'member';
}

/**
 * The marks to send for a role the viewer chose. `teamAdmin: false` goes only when the stored row has the mark: the
 * backend before LAB-3814 stores a row as sent and fails the whole save on a field it does not know.
 */
export function marksForRole(role: TeamRole, stored?: TeamRoleMarks | null): TeamRoleMarks {
  if (role === 'admin') return { teamLead: false, teamAdmin: true };
  return { teamLead: role === 'lead', ...(stored?.teamAdmin !== undefined && { teamAdmin: false }) };
}

/** A settings row with the chosen role. `teamAdmin` goes away when it is not to be sent. */
export function withRole<T extends TeamRoleMarks>(row: T, role: TeamRole, status: string) {
  const { teamAdmin, ...rest } = row;
  return { ...rest, ...marksForRole(role, status === 'Add' ? null : { teamAdmin }), status };
}

/** False when the stored rows show that the backend does not know Team Admin, so the role is not offered. */
export function knowsTeamAdmin(rows: readonly (TeamRoleMarks | null | undefined)[]): boolean {
  return rows.length === 0 || rows.some((row) => row?.teamAdmin !== undefined);
}

type TeamFormMember = { id: string; teams: TeamRoleMarks & { status?: string } };

/** The team's members read again after a refused save, with the viewer's unsaved changes that still apply. */
export function withPendingChanges<T extends TeamFormMember>(fresh: readonly T[], pending: readonly T[]): T[] {
  const changes = new Map(pending.filter((member) => member.teams?.status).map((member) => [member.id, member]));
  const onTeam = new Set(fresh.map((member) => member.id));
  const added = pending.filter((member) => member.teams?.status === 'Add' && !onTeam.has(member.id));
  const kept = fresh.map((member) => {
    const change = changes.get(member.id);
    return change && change.teams.status !== 'Add' ? change : member;
  });
  return [...added, ...kept];
}

/** The job title that a member gets when nobody wrote one. It says nothing about the person (LAB-3831). */
export function isDefaultJobTitle(title: string | null | undefined): boolean {
  return title?.trim().toLowerCase() === 'contributor';
}
