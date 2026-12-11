import { MOCK_TEAMS, type MockJob, type MockTeam } from './mocks';

/*
 * The access rules this prototype draws. They follow the written Goal (LAB-2427):
 * an approved member of a team sees that team's jobs in review, and a Directory
 * Admin sees all of them. The prototype never widens these rules. Mock only.
 */

export type ViewerKey = 'multi' | 'single' | 'outsider' | 'signed-out' | 'admin';

export interface MockViewer {
  key: ViewerKey;
  label: string;
  signedIn: boolean;
  isAdmin: boolean;
  /** Teams where the viewer is an approved member. */
  teamUids: string[];
  /** The member's primary team, when it is set. */
  primaryTeamUid: string | null;
}

export const VIEWERS: MockViewer[] = [
  {
    key: 'multi',
    label: 'Approved member, 2 teams',
    signedIn: true,
    isAdmin: false,
    teamUids: ['team-alpha', 'team-beta'],
    primaryTeamUid: 'team-beta',
  },
  {
    key: 'single',
    label: 'Approved member, other team',
    signedIn: true,
    isAdmin: false,
    teamUids: ['team-gamma'],
    primaryTeamUid: 'team-gamma',
  },
  {
    key: 'outsider',
    label: 'Signed in, no team',
    signedIn: true,
    isAdmin: false,
    teamUids: [],
    primaryTeamUid: null,
  },
  { key: 'signed-out', label: 'Signed out', signedIn: false, isAdmin: false, teamUids: [], primaryTeamUid: null },
  { key: 'admin', label: 'Directory Admin', signedIn: true, isAdmin: true, teamUids: [], primaryTeamUid: null },
];

export function viewerFor(key: string | null): MockViewer {
  return VIEWERS.find((viewer) => viewer.key === key) ?? VIEWERS[0];
}

export function teamFor(uid: string): MockTeam {
  return MOCK_TEAMS.find((team) => team.uid === uid) ?? MOCK_TEAMS[0];
}

/** Teams the viewer can submit for. Admins can submit for any team. */
export function eligibleTeams(viewer: MockViewer): MockTeam[] {
  if (!viewer.signedIn) return [];
  if (viewer.isAdmin) return MOCK_TEAMS;
  return MOCK_TEAMS.filter((team) => viewer.teamUids.includes(team.uid));
}

export function canSubmit(viewer: MockViewer): boolean {
  return eligibleTeams(viewer).length > 0;
}

export function canSubmitFor(viewer: MockViewer, teamUid: string): boolean {
  return eligibleTeams(viewer).some((team) => team.uid === teamUid);
}

/**
 * The Job Board form's default team (R2). The eligible primary team wins.
 * With no eligible primary team, the default is TBD on the ticket: the prototype
 * leaves the field empty, so the member must choose.
 */
export function defaultTeamUid(viewer: MockViewer, ignorePrimary: boolean): string | null {
  const teams = eligibleTeams(viewer);
  if (viewer.isAdmin) return null;
  if (teams.length === 1) return teams[0].uid;
  if (!ignorePrimary && viewer.primaryTeamUid && teams.some((team) => team.uid === viewer.primaryTeamUid)) {
    return viewer.primaryTeamUid;
  }
  return null;
}

/** R8 and R11: jobs in review are visible only to the team's approved members and Directory Admins. */
export function canSeeReview(viewer: MockViewer, teamUid: string): boolean {
  if (!viewer.signedIn) return false;
  return viewer.isAdmin || viewer.teamUids.includes(teamUid);
}

export function visibleJobs(viewer: MockViewer, jobs: MockJob[]): MockJob[] {
  return jobs.filter((job) => job.status === 'LIVE' || canSeeReview(viewer, job.teamUid));
}
