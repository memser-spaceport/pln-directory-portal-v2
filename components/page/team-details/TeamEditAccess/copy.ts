import type { MyTeamAdminRequest, TeamAdminRequest } from '@/services/teams/team-admin-requests.service';

/** Every text of asking for Team Admin access and of its review (LAB-3817). */
type Review = Pick<MyTeamAdminRequest, 'reviewedBy' | 'reviewers'>;

function reviewerOf({ reviewedBy, reviewers }: Review): string {
  if (reviewedBy === 'DIRECTORY_ADMINS') return 'directory admin';
  const hasAdmin = reviewers.some(({ role }) => role === 'admin');
  if (!hasAdmin) return 'team lead';
  return reviewers.some(({ role }) => role !== 'admin') ? 'team lead or team admin' : 'team admin';
}

/** "Dec 30 at 5:12 PM", in the viewer's time zone. Only for texts that render in the browser. */
export function dateAndTime(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const day = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${day} at ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}

export const ACCESS_COPY = {
  badge: 'Edit access requested',
  requestedTitle: 'Edit access requested',
  cannotEditTitle: (team: string) => `You can’t edit ${team} yet`,
  whoEdits: 'Team Leads and Team Admins can edit the team.',
  whoReviews: 'Who reviews requests',
  noReviewers: 'This team has no lead or admin yet.',
  needsApproval: (review: Review) => `A ${reviewerOf(review)} needs to approve your request.`,
  waiting: (review: Review) => `Waiting for a ${reviewerOf(review)} to approve your request.`,
  tooSoon: (next: string | null) => {
    const when = next && dateAndTime(next);
    return when ? `You can ask again on ${when}.` : 'You can’t ask again yet. Try again tomorrow.';
  },
  ask: 'Request edit access',
  asking: 'Sending…',
  sent: (review: Review) => `Request sent. A ${reviewerOf(review)} will review it.`,
  alreadyEdits: (team: string) => `You can already edit ${team}.`,
  /** The API knows the new role and this page does not yet. */
  reloadToEdit: (team: string) => `You can already edit ${team}. Reload the page to start.`,
  sendFailed: 'We couldn’t send your request. Try again.',
};

const UNNAMED = 'This member';
export const memberName = (request: TeamAdminRequest) => request.member.name?.trim() || UNNAMED;

/** The month and the year, in UTC: the day of joining is the same for every reader. */
function joinedMonth(iso: string | null): string | null {
  const date = iso ? new Date(iso) : null;
  if (!date || Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export const REVIEW_COPY = {
  title: 'Edit access requests',
  joined: (iso: string | null) => {
    const month = joinedMonth(iso);
    return month && `On the team since ${month}`;
  },
  caution: (request: TeamAdminRequest) => {
    const first = request.member.name?.trim().split(/\s+/)[0];
    return `Anyone can add themselves to a team. Approve only if you know ${first ? `${first} works` : 'they work'} with you.`;
  },
  whatAdminsDo: 'A Team Admin can edit the team’s profile and members, and approve edit requests.',
  decline: 'Decline',
  approve: 'Make Team Admin',
  approved: (request: TeamAdminRequest, team: string) =>
    `${memberName(request)} is now a Team Admin and can edit ${team}.`,
  declined: (request: TeamAdminRequest) => `Request declined. ${memberName(request)} can ask again later.`,
  /** A request from the email's link, or one that somebody else answered first. */
  result: (request: TeamAdminRequest, viewerUid: string | undefined) => {
    if (request.status === 'CLOSED') return 'This request is no longer open.';
    const verb = request.status === 'APPROVED' ? 'approved' : 'declined';
    const { decidedBy } = request;
    const who = decidedBy?.uid === viewerUid ? 'You' : decidedBy?.name?.trim();
    const what = request.member.name?.trim() ? `${memberName(request)}’s request` : 'this request';
    return decidedBy && who ? `${who} ${verb} ${what}.` : `This request was ${verb}.`;
  },
  forbidden: 'You can’t review requests of this team.',
  notFound: 'This request was not found.',
  linkFailed: 'We couldn’t load this request. Reload the page to try again.',
  decideFailed: 'We couldn’t save your answer. Try again.',
};
