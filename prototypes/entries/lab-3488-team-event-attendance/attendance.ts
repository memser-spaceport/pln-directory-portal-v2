// Pure logic for the prototype, kept apart from the UI so __tests__/ can run it without a browser.

import type { IUserInfo } from '@/types/shared.types';
import { isTeamLeaderOrAdmin } from '@/components/page/team-details/utils/isTeamLeaderOrAdmin';

import { MOCK_ADMIN, MOCK_SELF, MOCK_TEAM, MOCK_TEAM_MEMBERS, type MockEvent, type MockPerson } from './mocks';

export type View = 'team' | 'profile' | 'submit';
export type Viewer = 'lead' | 'admin' | 'member' | 'signed-out';
/** Where the submit form was opened from. It decides the host team default and the step after submit. */
export type SubmitEntry = 'team' | 'profile';

export const VIEWS: [View, string][] = [
  ['team', 'Team profile'],
  ['profile', 'Own member profile'],
  ['submit', 'Submit event form'],
];

export const VIEWERS: [Viewer, string][] = [
  ['lead', 'Team lead'],
  ['admin', 'LabOS admin'],
  ['member', 'Team member'],
  ['signed-out', 'Signed out'],
];

export const SUBMIT_ENTRIES: [SubmitEntry, string][] = [
  ['team', 'From team profile'],
  ['profile', 'From own profile'],
];

const pick = <T extends string>(options: [T, string][], value: string | null, fallback: T): T =>
  options.some(([key]) => key === value) ? (value as T) : fallback;

export const parseView = (value: string | null) => pick(VIEWS, value, 'team');
export const parseViewer = (value: string | null) => pick(VIEWERS, value, 'lead');
export const parseEntry = (value: string | null) => pick(SUBMIT_ENTRIES, value, 'team');

/**
 * The mocked user info per viewer, in production's IUserInfo terms: an admin holds `directory.admin.full`
 * (utils/user/isAdminUser.ts), a lead has the team in `leadingTeams`.
 */
export function userInfoFor(viewer: Viewer): IUserInfo | null {
  if (viewer === 'signed-out') return null;
  if (viewer === 'admin') {
    return {
      uid: MOCK_ADMIN.uid,
      leadingTeams: [],
      rbac: { effectivePermissions: [{ code: 'directory.admin.full' }] },
    } as unknown as IUserInfo;
  }
  if (viewer === 'lead') return { uid: MOCK_TEAM_MEMBERS[0].uid, leadingTeams: [MOCK_TEAM.id] } as IUserInfo;
  return { uid: MOCK_SELF.uid, leadingTeams: [] } as IUserInfo;
}

/** The person behind a signed-in viewer. */
export function personFor(viewer: Viewer): MockPerson | null {
  if (viewer === 'signed-out') return null;
  if (viewer === 'admin') return MOCK_ADMIN;
  if (viewer === 'lead') return MOCK_TEAM_MEMBERS[0];
  return MOCK_SELF;
}

/**
 * LAB-3488 R1/R3 and LAB-3511 R1: the team profile's Submit event, Add event and the card's "Manage attendance" use
 * production's own gate, so the prototype cannot drift from it.
 */
export function canManageTeamEvents(viewer: Viewer, teamId: string = MOCK_TEAM.id): boolean {
  return isTeamLeaderOrAdmin(userInfoFor(viewer), teamId);
}

/** The picker's rows: upcoming events not excluded, filtered by event name or city. */
export function pickerRows(events: MockEvent[], excludeUids: ReadonlySet<string>, query: string): MockEvent[] {
  const addable = events.filter((event) => !excludeUids.has(event.uid));
  const needle = query.trim().toLowerCase();
  if (!needle) return addable;
  return addable.filter((event) => `${event.name} ${event.location}`.toLowerCase().includes(needle));
}

/** What a save changes: the members added and removed, compared with the event's list before. */
export function diffGoing(before: readonly string[], after: readonly string[]) {
  const was = new Set(before);
  const now = new Set(after);
  return {
    added: after.filter((uid) => !was.has(uid)),
    removed: before.filter((uid) => !now.has(uid)),
  };
}

export const hasChanges = (before: readonly string[], after: readonly string[]) => {
  const { added, removed } = diffGoing(before, after);
  return added.length + removed.length > 0;
};

const people = (count: number) => (count === 1 ? '1 person' : `${count} people`);

/** The toast after a save, in production's "Removed <event>." voice. */
export function savedText(eventName: string, before: readonly string[], after: readonly string[]): string {
  const { added, removed } = diffGoing(before, after);
  if (added.length && removed.length)
    return `Added ${people(added.length)} and removed ${people(removed.length)} on ${eventName}.`;
  if (removed.length) return `Removed ${people(removed.length)} from ${eventName}.`;
  return `Added ${people(added.length)} to ${eventName}.`;
}

/** The failed save keeps the selection (LAB-3511 R5). */
export const SAVE_ERROR_TEXT = "We couldn't save who's going. Your selection is kept. Try again.";

export interface HostDefaults {
  hostName: string;
  hostEmail: string;
  /** Proposed third host value (LAB-3512 R1). The form and API have no team field today. */
  hostTeam: string;
}

/**
 * LAB-3512 R1/R2: a signed-in submit fills the host from the member's own values, and each stays editable. Signed
 * out, the page asks to sign in, as today. The team is the team the form was opened from; from the member's own
 * profile it is their team. The default for a member with more than one team is TBD.
 */
export function hostDefaults(viewer: Viewer, entry: SubmitEntry): HostDefaults | null {
  const person = personFor(viewer);
  if (!person) return null;
  const onTeam = MOCK_TEAM_MEMBERS.some((member) => member.uid === person.uid);
  const hostTeam = entry === 'team' || onTeam ? MOCK_TEAM.name : '';
  return { hostName: person.name, hostEmail: person.email, hostTeam };
}
