import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

/* LAB-3603 R8: who gets the team page's In review view, and what `?jobs=in-review` does. Membership comes
   from the member profile, not from the submit check, so an approved Job Aspirant reads the queue. */

jest.mock('@/services/jobs/constants', () => ({
  ...jest.requireActual('@/services/jobs/constants'),
  SHOW_JOB_BOARD_APPLY: false,
  SHOW_TEAM_APPLICANTS: false,
}));
jest.mock('@/components/page/jobs/hooks/useJobApplySurface', () => ({
  useJobApplySurface: () => ({ viewer: {}, flow: {}, applyProps: undefined, controller: null }),
}));
jest.mock('@/components/page/jobs/SubmitRoleModal/SubmitRoleModal', () => ({ SubmitRoleModal: () => null }));
jest.mock('@/services/jobs/hooks/useTeamApplicants', () => ({ useApplicantCounts: () => ({ data: undefined }) }));

let storeUser: unknown = null;
jest.mock('@/services/auth/store', () => ({ useCurrentUserStore: () => ({ currentUser: storeUser }) }));

let memberTeams = new Set<string>();
const memberUidCalls: (string | undefined)[] = [];
jest.mock('@/components/page/jobs/hooks/useMemberTeamUids', () => ({
  useMemberTeamUids: (uid: string | undefined) => {
    memberUidCalls.push(uid);
    return uid ? memberTeams : new Set();
  },
}));

const reviewCalls: unknown[][] = [];
let submissions = { data: [] as unknown[], isSuccess: true, isError: false };
let canSubmit = false;
jest.mock('@/services/jobs/hooks/useJobSubmissions', () => ({
  useJobSubmissions: () => ({ data: [], isSuccess: true, isError: false }),
  // LAB-3603: the team In review read (status=IN_REVIEW, teamUid) drives the tab state.
  useReviewSubmissions: (...args: unknown[]) => {
    reviewCalls.push(args);
    return submissions;
  },
  useCanSubmitRole: () => ({ canSubmit, canSeeSubmissions: false, teams: [], isAdmin: false, primaryTeamUid: null }),
}));

type Review = { requestedInReview: boolean; status: string } | undefined;
jest.mock('@/components/page/team-details/TeamOpenRoles/TeamOpenRoles', () => ({
  TeamOpenRoles: ({ review }: { review?: Review }) => (
    <div data-testid="roles" data-review={review ? `${review.status}:${review.requestedInReview}` : 'none'} />
  ),
}));

import { TeamOpenRolesSection } from '@/components/page/team-details/TeamOpenRoles/TeamOpenRolesSection';
import type { IJobTeamGroup } from '@/types/jobs.types';

const GROUP = {
  team: { uid: 'team-1', name: 'Acme', logoUrl: null, focusAreas: [], subFocusAreas: [] },
  totalRoles: 0,
  roles: [],
} as IJobTeamGroup;

const approved = (policies: string[] = []) =>
  ({ uid: 'm1', rbac: { status: 'APPROVED', policies: policies.map((code) => ({ code })) } }) as any;

const review = () => screen.queryByTestId('roles')?.getAttribute('data-review');

beforeEach(() => {
  storeUser = null;
  memberTeams = new Set();
  memberUidCalls.length = 0;
  submissions = { data: [], isSuccess: true, isError: false };
  canSubmit = false;
  window.history.replaceState(null, '', '/teams/team-1?jobs=in-review');
});

describe('TeamOpenRolesSection review access', () => {
  it('ignores the param signed out and asks for no member profile', () => {
    render(<TeamOpenRolesSection group={GROUP} teamUid="team-1" isLoggedIn={false} userInfo={undefined} />);

    expect(review()).toBe('none');
    expect(memberUidCalls.every((uid) => uid === undefined)).toBe(true);
  });

  it('opens In review for an approved member of the team', () => {
    memberTeams = new Set(['team-1']);
    render(<TeamOpenRolesSection group={GROUP} teamUid="team-1" isLoggedIn userInfo={approved()} />);

    expect(review()).toBe('ready:true');
  });

  it('gives an approved Job Aspirant read access although they cannot submit', () => {
    memberTeams = new Set(['team-1']);
    canSubmit = false;
    render(<TeamOpenRolesSection group={GROUP} teamUid="team-1" isLoggedIn userInfo={approved(['job_aspirant'])} />);

    expect(review()).toBe('ready:true');
  });

  it('ignores the param for an approved member of another team', () => {
    memberTeams = new Set(['team-2']);
    const roles = { ...GROUP, roles: [{ uid: 'r1' }] } as unknown as IJobTeamGroup;
    render(<TeamOpenRolesSection group={roles} teamUid="team-1" isLoggedIn userInfo={approved()} />);

    expect(review()).toBe('none');
  });

  it('opens In review for a Directory Admin the store knows about', () => {
    storeUser = { uid: 'm1', roles: ['DIRECTORYADMIN'] };
    render(<TeamOpenRolesSection group={GROUP} teamUid="team-1" isLoggedIn userInfo={{ uid: 'm1' } as any} />);

    expect(review()).toBe('ready:true');
  });

  it('passes the loading and error states of the private list', () => {
    memberTeams = new Set(['team-1']);
    submissions = { data: [], isSuccess: false, isError: false };
    const { rerender } = render(
      <TeamOpenRolesSection group={GROUP} teamUid="team-1" isLoggedIn userInfo={approved()} />,
    );
    expect(review()).toBe('loading:true');

    submissions = { data: [], isSuccess: false, isError: true };
    rerender(<TeamOpenRolesSection group={GROUP} teamUid="team-1" isLoggedIn userInfo={approved()} />);
    expect(review()).toBe('error:true');
  });

  it('asks the In review read with status and teamUid only for a viewer with access', () => {
    reviewCalls.length = 0;
    render(<TeamOpenRolesSection group={GROUP} teamUid="team-1" isLoggedIn userInfo={approved()} />);
    expect(reviewCalls.at(-1)).toEqual([true, { teamUid: 'team-1', enabled: false }]);

    memberTeams = new Set(['team-1']);
    render(<TeamOpenRolesSection group={GROUP} teamUid="team-1" isLoggedIn userInfo={approved()} />);
    expect(reviewCalls.at(-1)).toEqual([true, { teamUid: 'team-1', enabled: true }]);
  });

  it('keeps Open Jobs first without the param', () => {
    window.history.replaceState(null, '', '/teams/team-1');
    memberTeams = new Set(['team-1']);
    render(<TeamOpenRolesSection group={GROUP} teamUid="team-1" isLoggedIn userInfo={approved()} />);

    expect(review()).toBe('ready:false');
  });
});
