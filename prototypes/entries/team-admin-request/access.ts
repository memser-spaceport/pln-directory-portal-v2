// Pure logic for the team edit access prototype, kept apart from the UI.
// There is no Team Lead (Polina, 2026-12-29): a team has members and team admins.

import type { Viewer } from './mocks';

/** Team admins and Directory admins edit the team and its members. */
export function canEditTeam(viewer: Viewer): boolean {
  return viewer === 'approved' || viewer === 'team-admin' || viewer === 'directory-admin';
}

/** On the team without edit rights: sees every Edit, and each one opens the request modal. */
export function mustAskToEdit(viewer: Viewer): boolean {
  return viewer === 'member' || viewer === 'pending';
}

/** Who reviews a request: a team admin or a Directory admin, whoever answers first. */
export function reviewsRequests(viewer: Viewer): boolean {
  return viewer === 'team-admin' || viewer === 'directory-admin';
}

const reviewerOf = (teamHasAdmin: boolean) => (teamHasAdmin ? 'team admin or a directory admin' : 'directory admin');

/** The toast, once the request is sent. */
export function reviewerLine(teamHasAdmin: boolean): string {
  return `A ${reviewerOf(teamHasAdmin)} will review it.`;
}

/** The modal's line about who has to say yes. */
export function approverLine(teamHasAdmin: boolean, pending: boolean): string {
  return pending
    ? `Waiting for a ${reviewerOf(teamHasAdmin)} to approve your request.`
    : `A ${reviewerOf(teamHasAdmin)} needs to approve your request.`;
}

export function parseViewer(value: string | null): Viewer {
  const all: Viewer[] = ['member', 'pending', 'approved', 'team-admin', 'directory-admin'];
  return all.includes(value as Viewer) ? (value as Viewer) : 'member';
}
