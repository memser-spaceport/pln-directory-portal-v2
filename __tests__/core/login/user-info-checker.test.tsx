import React from 'react';
import { render, waitFor } from '@testing-library/react';
import Cookies from 'js-cookie';

import { UserInfoChecker, compactRbac } from '@/components/core/login/components/UserInfoChecker';
import StoreInitializer from '@/providers/StoreInitializer';
import { useCurrentUserStore } from '@/services/auth/store';

const mockRouter = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn(), prefetch: jest.fn() };
jest.mock('next/navigation', () => ({ useRouter: () => mockRouter }));
jest.mock('posthog-js/react', () => ({ usePostHog: () => ({ reset: jest.fn() }) }));

let mockMemberInfo: Record<string, unknown> | undefined;
jest.mock('@/services/members/hooks/useMember', () => ({
  useMember: () => ({ data: mockMemberInfo ? { memberInfo: mockMemberInfo } : undefined }),
}));

const UID = 'member-1';
const cookieUser = {
  uid: UID,
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  roles: ['DIRECTORYADMIN'],
  leadingTeams: [],
  profileImageUrl: 'https://img/ada.png',
};

// What GET /v1/members/{uid} returns for a member with many permissions: every
// entry carries a name and a description, which is what overflowed the cookie.
const permission = (n: number) => ({
  uid: `perm-uid-${n}`,
  code: `scope_${n}.read`,
  description: `Lets the member read everything in scope ${n}, including the parts only admins usually see.`,
});
const fullRbac = {
  status: 'APPROVED',
  policies: [{ uid: 'p1', code: 'pl_internal', name: 'PL internal', description: null, role: 'admin', group: 'pl' }],
  effectivePermissions: Array.from({ length: 60 }, (_, n) => permission(n)),
  roles: [{ uid: 'r1', code: 'admin', name: 'Admin', description: 'Directory administrator' }],
};
const member = (rbac: unknown) => ({
  uid: UID,
  name: cookieUser.name,
  imageUrl: cookieUser.profileImageUrl,
  memberRoles: [{ name: 'DIRECTORYADMIN' }],
  teamMemberRoles: [],
  rbac,
});

const readCookie = () => JSON.parse(Cookies.get('userInfo') as string);

beforeEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
  Cookies.remove('userInfo');
  useCurrentUserStore.setState({ currentUser: null, isEnrichedByApi: false } as any);
});

describe('compactRbac', () => {
  it('keeps the status and the codes only', () => {
    expect(compactRbac(fullRbac)).toEqual({
      status: 'APPROVED',
      policies: [{ code: 'pl_internal' }],
      effectivePermissions: fullRbac.effectivePermissions.map(({ code }) => ({ code })),
      roles: [{ code: 'admin' }],
    });
  });

  it('stores missing lists as empty ones', () => {
    expect(compactRbac({ status: 'PENDING' })).toEqual({
      status: 'PENDING',
      policies: [],
      effectivePermissions: [],
      roles: [],
    });
  });
});

describe('UserInfoChecker (LAB-2956)', () => {
  it('fills the cookie with the compact rbac and refreshes once', async () => {
    Cookies.set('userInfo', JSON.stringify(cookieUser));
    mockMemberInfo = member(fullRbac);

    render(<UserInfoChecker uid={UID} />);

    await waitFor(() => expect(mockRouter.refresh).toHaveBeenCalledTimes(1));
    const stored = readCookie();
    expect(stored.rbac).toEqual(compactRbac(fullRbac));
    expect(Cookies.get('userInfo')).not.toContain('description');
    // The full API rbac would not have fit; the compact one does.
    expect(encodeURIComponent(JSON.stringify({ ...cookieUser, rbac: fullRbac })).length).toBeGreaterThan(4096);
    expect(encodeURIComponent(Cookies.get('userInfo') as string).length).toBeLessThan(4096);
    expect(useCurrentUserStore.getState().currentUser?.rbac?.status).toBe('APPROVED');
  });

  it('does not refresh when the browser drops the cookie write', async () => {
    Cookies.set('userInfo', JSON.stringify(cookieUser));
    // From here on the browser refuses every write, as it does for a cookie
    // over the size cap: the refresh can't pick the change up, and on a 404
    // page it would reload the page forever.
    jest.spyOn(Document.prototype, 'cookie', 'set').mockImplementation(() => undefined);
    mockMemberInfo = member(fullRbac);

    render(<UserInfoChecker uid={UID} />);

    // The client store still gets the API's answer.
    await waitFor(() => expect(useCurrentUserStore.getState().currentUser?.rbac?.status).toBe('APPROVED'));
    expect(readCookie().rbac).toBeUndefined();
    expect(mockRouter.refresh).not.toHaveBeenCalled();
  });

  it('leaves a matching cookie alone when the API sends no permission list', async () => {
    // compactRbac stored [] for the missing list; a missing list must count as equal.
    Cookies.set('userInfo', JSON.stringify({ ...cookieUser, rbac: compactRbac({ status: 'APPROVED' }) }));
    const before = Cookies.get('userInfo');
    mockMemberInfo = member({ status: 'APPROVED' });
    const setSpy = jest.spyOn(Cookies, 'set');

    render(<UserInfoChecker uid={UID} />);

    // Give the effect its turn: the member data is there on the first render.
    await waitFor(() => expect(Cookies.get('userInfo')).toBe(before));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(setSpy).not.toHaveBeenCalled();
    expect(mockRouter.refresh).not.toHaveBeenCalled();
  });
});

describe('UserInfoChecker Team Admin (LAB-3816)', () => {
  const rbac = { status: 'APPROVED' };
  const role = (uid: string, marks: object) => ({ team: { uid }, ...marks });
  const session = { ...cookieUser, rbac: compactRbac(rbac) };
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

  it('stores the teams the member administers now, without led teams and ended memberships', async () => {
    Cookies.set('userInfo', JSON.stringify({ ...session, leadingTeams: ['t-was-lead'] }));
    mockMemberInfo = {
      ...member(rbac),
      teamMemberRoles: [
        role('t-was-lead', { teamLead: false, teamAdmin: true }),
        role('t-lead', { teamLead: true, teamAdmin: true }),
        role('t-ended', { teamAdmin: true, endDate: '2020-01-01T00:00:00.000Z' }),
        role('t-member', { teamAdmin: false }),
      ],
    };

    render(<UserInfoChecker uid={UID} />);

    await waitFor(() => expect(readCookie().adminTeams).toEqual(['t-was-lead']));
    expect(readCookie().leadingTeams).toEqual(['t-lead']);
    expect(useCurrentUserStore.getState().currentUser?.adminTeams).toEqual(['t-was-lead']);
  });

  it('takes the access away when the mark is gone', async () => {
    Cookies.set('userInfo', JSON.stringify({ ...session, adminTeams: ['t1'] }));
    mockMemberInfo = { ...member(rbac), teamMemberRoles: [role('t1', { teamAdmin: false })] };

    render(<UserInfoChecker uid={UID} />);

    await waitFor(() => expect(readCookie().adminTeams).toEqual([]));
  });

  it('leaves a session with no adminTeams alone when the backend does not know the mark', async () => {
    Cookies.set('userInfo', JSON.stringify(session));
    mockMemberInfo = { ...member(rbac), teamMemberRoles: [role('t1', { teamLead: false })] };
    const setSpy = jest.spyOn(Cookies, 'set');

    render(<UserInfoChecker uid={UID} />);

    await settle();
    expect(setSpy).not.toHaveBeenCalled();
    expect(mockRouter.refresh).not.toHaveBeenCalled();
  });
});

describe('A renewed session (LAB-3833)', () => {
  const rbac = { status: 'APPROVED', effectivePermissions: [{ code: 'team.read' }] };
  const page = (userInfo: any) => (
    <>
      <StoreInitializer userInfo={userInfo} />
      <UserInfoChecker uid={UID} />
    </>
  );
  const viewer = () => useCurrentUserStore.getState().currentUser;

  it('keeps the permissions and the teams that the API gave, though the renewed user info has none', () => {
    const session = { ...cookieUser, rbac: compactRbac(rbac), adminTeams: ['t1'] };
    Cookies.set('userInfo', JSON.stringify(session));
    mockMemberInfo = { ...member(rbac), teamMemberRoles: [{ team: { uid: 't1' }, teamAdmin: true }] };
    const setSpy = jest.spyOn(Cookies, 'set');
    const { rerender } = render(page(session));

    // The page is refreshed with what the auth service sends on a renewal: no rbac.
    rerender(page(cookieUser));
    expect(viewer()?.rbac?.effectivePermissions).toEqual([{ code: 'team.read' }]);
    expect(viewer()?.adminTeams).toEqual(['t1']);
    expect(setSpy).not.toHaveBeenCalled();
  });

  it.each([
    ['another account', { ...cookieUser, uid: 'member-2' }, 'member-2'],
    // What the layout passes for a signed-out request.
    ['a sign-out', '', undefined],
  ])('takes %s from the server', (_what, next, uid) => {
    const session = { ...cookieUser, rbac: compactRbac(rbac) };
    Cookies.set('userInfo', JSON.stringify(session));
    mockMemberInfo = member(rbac);
    const { rerender } = render(page(session));
    expect(useCurrentUserStore.getState().isEnrichedByApi).toBe(true);

    rerender(page(next));
    expect(viewer()?.uid).toBe(uid);
    expect(viewer()?.rbac).toBeUndefined();
  });
});
