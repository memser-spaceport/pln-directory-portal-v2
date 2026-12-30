/** LAB-3817: a member asks for Team Admin access on the team page, and a reviewer answers. */
import '@testing-library/jest-dom';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const refresh = jest.fn();
const revalidate = jest.fn();
const customFetch = jest.fn();
const capture = jest.fn();
const toast = { success: jest.fn(), error: jest.fn(), info: jest.fn() };
jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));
jest.mock('next/navigation', () => {
  const router = { refresh: () => refresh(), push: jest.fn() };
  const search = new URLSearchParams();
  return { useRouter: () => router, usePathname: () => '/teams/t1', useSearchParams: () => search };
});
jest.mock('posthog-js/react', () => ({ usePostHog: () => ({ capture }) }));
jest.mock('@/utils/fetch-wrapper', () => ({ customFetch: (...args: unknown[]) => customFetch(...args) }));
jest.mock('@/app/actions/teams.actions', () => ({ revalidateTeamDetail: () => revalidate() }));
jest.mock('@/components/core/ToastContainer', () => ({
  toast: {
    success: (text: string) => toast.success(text),
    error: (text: string) => toast.error(text),
    info: (text: string) => toast.info(text),
  },
}));

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  EditAccessRequests,
  TeamEditAccessProvider,
  useTeamEditAccess,
} from '@/components/page/team-details/TeamEditAccess';
import { TeamContactInfoView } from '@/components/page/team-details/TeamContactInfo/components/TeamContactInfoView';
import { TeamMembersView } from '@/components/page/team-details/TeamMembers/components/TeamMembersView';
import { useCurrentUserStore } from '@/services/auth/store';
import { MembersQueryKeys } from '@/services/members/constants';
import type { IMember } from '@/types/members.types';
import type { ITeam } from '@/types/teams.types';

const team = { id: 't1', name: 'Northfield' } as ITeam;
const member = (id: string, name: string, marks = {}) =>
  ({ id, name, skills: [], teams: [{ id: 't1', role: 'Engineer', ...marks }] }) as unknown as IMember;
/** The page's data also has the mark on the member, for the flag on the photo. */
const withFlag = (m: IMember) => ({ ...m, teamLead: !!m.teams?.[0]?.teamLead }) as IMember;
const MEMBERS = [
  member('mia', 'Mia Member'),
  member('ben', 'Ben Builder'),
  member('lena', 'Lena Lead', { teamLead: true }),
  member('adam', 'Adam Admin', { teamAdmin: true }),
];

const WHAT_ADMINS_DO = 'A Team Admin can edit the team’s profile and members, and approve edit requests.';

const MAY_ASK = {
  canRequest: true,
  reason: null,
  nextRequestAt: null,
  reviewedBy: 'TEAM_LEADS',
  reviewers: [
    { uid: 'lena', name: 'Lena Lead' },
    { uid: 'gone', name: null },
  ],
};
const ASKED = { ...MAY_ASK, canRequest: false, reason: 'ALREADY_ASKED' };
const request = (uid: string, name: string | null, more = {}) => ({
  uid,
  status: 'OPEN',
  decidedBy: null,
  member: { uid: `m-${uid}`, name, imageUrl: null, role: 'Engineer', joinedAt: null },
  ...more,
});

/** Answers by "METHOD path-after-admin-requests"; a missing one is the 404 of a backend without the endpoint. */
let api: Record<string, { status?: number; body?: unknown }>;
const calls = () =>
  customFetch.mock.calls.map(([url, options]) => `${options.method} ${String(url).split('/admin-requests')[1]}`);

let client: QueryClient;
const signIn = (uid: string, user = {}, permissions: { code: string }[] = [], status = 'APPROVED') =>
  useCurrentUserStore.setState({
    currentUser: {
      uid,
      leadingTeams: [],
      adminTeams: [],
      rbac: { status, policies: [], effectivePermissions: permissions },
      ...user,
    } as never,
  });

function Page({ members = MEMBERS, linked = null }: { members?: IMember[]; linked?: string | null }) {
  const { currentUser } = useCurrentUserStore();
  return (
    <QueryClientProvider client={client}>
      <TeamEditAccessProvider teamUid="t1" teamName="Northfield" members={members}>
        <Badge />
        <TeamContactInfoView team={team} userInfo={currentUser} toggleIsEditMode={jest.fn()} />
        <EditAccessRequests teamUid="t1" teamName="Northfield" members={members} linkedRequestUid={linked} />
        <TeamMembersView
          team={team}
          members={members}
          userInfo={currentUser}
          isLoggedIn={!!currentUser}
          toggleIsEditMode={jest.fn()}
          onEditMember={jest.fn()}
        />
      </TeamEditAccessProvider>
    </QueryClientProvider>
  );
}
const Badge = () => <output>{useTeamEditAccess().isRequested ? 'requested' : 'not requested'}</output>;

const settle = (ms = 20) => act(async () => void (await new Promise((resolve) => setTimeout(resolve, ms))));
const editButton = () => screen.queryByRole('button', { name: 'Edit' });

beforeEach(() => {
  jest.clearAllMocks();
  Element.prototype.scrollIntoView = jest.fn();
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  api = { 'GET /mine': { body: MAY_ASK } };
  customFetch.mockImplementation(async (url: string, options: { method: string }) => {
    const { status = 200, body = {} } = api[`${options.method} ${url.split('/admin-requests')[1]}`] ?? { status: 404 };
    return { ok: status < 400, status, json: async () => body };
  });
  revalidate.mockResolvedValue(undefined);
  signIn('mia');
});

/** An answer that waits until the test lets it go. */
const holdAnswer = (key: string, answer: { status?: number; body?: unknown }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  const answerNow = customFetch.getMockImplementation()!;
  customFetch.mockImplementation(async (url: string, options: { method: string }) => {
    if (`${options.method} ${url.split('/admin-requests')[1]}` !== key) return answerNow(url, options);
    await held;
    api[key] = answer;
    return answerNow(url, options);
  });
  return () => act(async () => release());
};

describe('a member without edit rights', () => {
  it('sees the edit controls, and a press opens the question with the reviewers that have a name', async () => {
    render(<Page />);
    expect(editButton()).toBeNull();
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }));

    const dialog = await screen.findByRole('dialog', { name: 'You can’t edit Northfield yet' });
    expect(within(dialog).getAllByRole('listitem')).toHaveLength(1);
    expect(within(dialog).getByRole('listitem')).toHaveTextContent('Lena Lead');
    expect(within(dialog).getByText('A team lead needs to approve your request.')).toBeInTheDocument();
    expect(screen.getByText('Add New')).toBeInTheDocument();
    expect(screen.queryByText('Invite team member')).toBeNull();
  });

  it('gets pencils on the rows that a Team Admin may edit, and they open the question', async () => {
    render(<Page />);
    await screen.findByRole('button', { name: 'Edit' });
    const pencils = document.querySelectorAll<HTMLButtonElement>('a button');
    const rows = [...pencils].map((pencil) => pencil.closest('a')?.getAttribute('href'));
    expect(new Set(rows)).toEqual(new Set(['/members/ben']));
    pencils.forEach((pencil) => expect(pencil).toHaveAccessibleName('Edit Ben Builder'));

    await userEvent.click(pencils[0]);
    expect(await screen.findByRole('dialog', { name: /can’t edit/ })).toBeInTheDocument();
  });

  it('sends the request once, closes the dialog and shows that it waits', async () => {
    api['POST '] = { status: 201, body: ASKED };
    render(<Page />);
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Request edit access' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const [, options] = customFetch.mock.calls.find(([, o]) => o.method === 'POST')!;
    expect(options.body).toBe('{}');
    expect(options.headers['Content-Type']).toBe('application/json');
    expect(toast.success).toHaveBeenCalledWith('Request sent. A team lead will review it.');
    expect(screen.getByRole('status')).toHaveTextContent(/^requested$/);
    const [event, properties] = capture.mock.calls.find(([name]) => name === 'team-admin-request-sent')!;
    expect(event).toBe('team-admin-request-sent');
    expect(Object.keys(properties).filter((key) => !key.startsWith('loggedInUser'))).toEqual(['teamUid']);

    await userEvent.click(screen.getByText('Add New'));
    const dialog = await screen.findByRole('dialog', { name: 'Edit access requested' });
    expect(within(dialog).queryByRole('button', { name: 'Request edit access' })).toBeNull();
  });

  it('keeps the dialog open and says so when the request is already there', async () => {
    api['POST '] = { status: 409, body: { message: 'x', reason: 'ALREADY_ASKED' } };
    render(<Page />);
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    api['GET /mine'] = { body: ASKED };
    await userEvent.click(await screen.findByRole('button', { name: 'Request edit access' }));

    expect(await screen.findByRole('dialog', { name: 'Edit access requested' })).toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('keeps the dialog open when the request could not be sent', async () => {
    api['POST '] = { status: 500 };
    render(<Page />);
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Request edit access' }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('We couldn’t send your request. Try again.'));
    /* Longer than the dialog takes to leave. */
    await settle(600);
    expect(screen.getByRole('button', { name: 'Request edit access' })).toBeEnabled();
  });

  it('is told when they can ask again', async () => {
    const next = new Date(2026, 11, 31, 15, 12);
    api['GET /mine'] = {
      body: { ...MAY_ASK, canRequest: false, reason: 'TOO_SOON', nextRequestAt: next.toISOString() },
    };
    render(<Page />);
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }));

    expect(await screen.findByText(/You can ask again on Dec 31 at 3:12\sPM\./)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Request edit access' })).toBeNull();
  });

  it.each([
    [['admin'], 'team admin'],
    [['lead', 'admin'], 'team lead or team admin'],
    [['lead'], 'team lead'],
    /* A backend that names no roles has only leads as reviewers. */
    [[undefined], 'team lead'],
  ])('is told who reviews, with the role of each: %j', async (roles, words) => {
    const reviewers = roles.map((role, i) => ({ uid: `u${i}`, name: `Person ${i}`, role }));
    api['GET /mine'] = { body: { ...MAY_ASK, reviewers } };
    api['POST '] = { status: 201, body: { ...ASKED, reviewers } };
    render(<Page />);
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }));

    const dialog = await screen.findByRole('dialog', { name: /can’t edit/ });
    expect(within(dialog).getByText(`A ${words} needs to approve your request.`)).toBeInTheDocument();
    expect(
      within(dialog)
        .getAllByRole('listitem')
        .map((row) => row.textContent),
    ).toEqual(roles.map((role, i) => `Person ${i}${role === 'admin' ? 'Team Admin' : 'Team Lead'}`));

    await userEvent.click(within(dialog).getByRole('button', { name: 'Request edit access' }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith(`Request sent. A ${words} will review it.`));
    await userEvent.click(screen.getByText('Add New'));
    expect(await screen.findByText(`Waiting for a ${words} to approve your request.`)).toBeInTheDocument();
  });

  it('is told that Directory Admins review when the team has no lead and no Team Admin', async () => {
    api['GET /mine'] = { body: { ...MAY_ASK, reviewedBy: 'DIRECTORY_ADMINS', reviewers: [] } };
    render(<Page />);
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }));

    expect(
      await screen.findByText(/This team has no lead or admin yet. A directory admin needs to/),
    ).toBeInTheDocument();
  });

  it.each([
    ['the backend has no requests yet', { status: 404 }],
    ['the read fails', { status: 500 }],
    ['the API says that they are not approved', { body: { ...MAY_ASK, canRequest: false, reason: 'NOT_APPROVED' } }],
  ])('sees the page as before when %s', async (_case, answer) => {
    api['GET /mine'] = answer;
    render(<Page />);
    await settle();
    expect(calls()).toEqual(['GET /mine']);
    expect(editButton()).toBeNull();
    expect(screen.queryByText('Add New')).toBeNull();
    expect(document.querySelectorAll('a button')).toHaveLength(0);
  });

  it('sees the edit controls also with the status VERIFIED', async () => {
    signIn('mia', {}, [], 'VERIFIED');
    render(<Page />);
    expect(await screen.findByRole('button', { name: 'Edit' })).toBeInTheDocument();
  });

  it('gets the focus back on the pressed control when the dialog closes', async () => {
    render(<Page />);
    const edit = await screen.findByRole('button', { name: 'Edit' });
    await userEvent.click(edit);
    await screen.findByRole('dialog');
    /* What `inert` does to the page behind the dialog in a browser; jsdom does not. */
    act(() => edit.blur());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(edit).toHaveFocus());
  });

  it('can ask from the same page once the wait is over', async () => {
    const tooSoon = { ...MAY_ASK, canRequest: false, reason: 'TOO_SOON', nextRequestAt: '2026-12-31T00:00:00.000Z' };
    api['GET /mine'] = { body: tooSoon };
    render(<Page />);
    const edit = await screen.findByRole('button', { name: 'Edit' });
    api['GET /mine'] = { body: MAY_ASK };
    await userEvent.click(edit);
    expect(await screen.findByRole('button', { name: 'Request edit access' })).toBeInTheDocument();
  });

  it('does not see the answer of another member who used the same browser', async () => {
    api['GET /mine'] = { body: ASKED };
    render(<Page />);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/^requested$/));
    holdAnswer('GET /mine', { body: MAY_ASK });
    act(() => signIn('ben'));
    expect(screen.getByRole('status')).toHaveTextContent(/^not requested$/);
  });

  it('has their user info read again once for each answer that the role is there', async () => {
    const mineKey = ['GET_TEAM_ADMIN_REQUESTS', 't1', 'mia', 'mine'];
    const alreadyEdits = () => ({ ...MAY_ASK, canRequest: false, reason: 'ALREADY_EDITS' });
    const answeredAt = Date.now() + 1000;
    api['GET /mine'] = { body: alreadyEdits() };
    const invalidate = jest.spyOn(client, 'invalidateQueries');
    const { rerender } = render(<Page />);
    await settle();
    /* The info did not follow yet: the same answer must not make the page ask again and again. */
    rerender(<Page />);
    await settle();
    expect(invalidate.mock.calls).toEqual([[{ queryKey: [MembersQueryKeys.GET_MEMBER, 'mia'] }]]);

    /* The same words in a later answer, as after a role that was taken away and given again (LAB-3833). */
    act(() => void client.setQueryData(mineKey, alreadyEdits(), { updatedAt: answeredAt }));
    await settle();
    expect(invalidate).toHaveBeenCalledTimes(2);

    act(() => void client.setQueryData(mineKey, MAY_ASK, { updatedAt: answeredAt + 1 }));
    await settle();
    expect(invalidate).toHaveBeenCalledTimes(2);
  });

  it('does not read it again for the old answer when the role was taken away', async () => {
    api['GET /mine'] = { body: { ...MAY_ASK, canRequest: false, reason: 'ALREADY_EDITS' } };
    const invalidate = jest.spyOn(client, 'invalidateQueries');
    render(<Page />);
    await settle();
    act(() => signIn('mia', { adminTeams: ['t1'] }));
    await settle();
    api['GET /mine'] = { body: MAY_ASK };
    act(() => signIn('mia'));
    await settle();
    expect(invalidate).toHaveBeenCalledTimes(1);
  });

  it('keeps the edit controls while the page does not know the new role, and a press reads it again (LAB-3833)', async () => {
    api['GET /mine'] = { body: { ...MAY_ASK, canRequest: false, reason: 'ALREADY_EDITS' } };
    render(<Page />);
    const edit = await screen.findByRole('button', { name: 'Edit' });
    const invalidate = jest.spyOn(client, 'invalidateQueries');
    await userEvent.click(edit);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: [MembersQueryKeys.GET_MEMBER, 'mia'] });
    expect(toast.info).toHaveBeenCalledWith('You can already edit Northfield. Reload the page to start.');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('asks again when the window gets the focus, once for one return (LAB-3833)', async () => {
    render(<Page />);
    await screen.findByRole('button', { name: 'Edit' });
    const before = calls().length;
    // Both come when a hidden tab is opened, one after the other; two windows side by side send only the second.
    const answer = holdAnswer('GET /mine', { body: MAY_ASK });
    act(() => void document.dispatchEvent(new Event('visibilitychange', { bubbles: true })));
    await settle();
    act(() => void window.dispatchEvent(new Event('focus')));
    await settle();
    await answer();
    await settle();
    expect(calls().slice(before)).toEqual(['GET /mine']);

    act(() => void window.dispatchEvent(new Event('focus')));
    await settle();
    expect(calls().slice(before)).toEqual(['GET /mine', 'GET /mine']);
  });

  it('does not ask on focus for a Team Admin (LAB-3833)', async () => {
    signIn('adam', { adminTeams: ['t1'] });
    render(<Page />);
    act(() => void window.dispatchEvent(new Event('focus')));
    await settle();
    /* Only the list of the requests that they review. */
    expect(calls()).toEqual(['GET ']);
  });
});

it.each([
  ['a visitor', () => useCurrentUserStore.setState({ currentUser: null })],
  ['a member of another team', () => signIn('nora')],
  ['a member who is not approved', () => signIn('mia', {}, [], 'PENDING')],
  ['a Team Admin', () => signIn('adam', { adminTeams: ['t1'] })],
  ['a lead', () => signIn('lena', { leadingTeams: ['t1'] })],
  ['a Directory Admin on the team', () => signIn('mia', {}, [{ code: 'directory.admin.full' }])],
  ['someone whose permissions are not known yet', () => signIn('mia', { rbac: { status: 'APPROVED' } })],
])('does not ask the API whether %s can request access', async (_who, signInAs) => {
  signInAs();
  render(<Page />);
  await settle();
  expect(calls()).not.toContain('GET /mine');
});

describe('a reviewer', () => {
  const MIA = request('r1', 'Mia Member', {
    member: { uid: 'mia', name: 'Mia Member', imageUrl: null, role: 'Engineer', joinedAt: '2026-10-01T00:00:00.000Z' },
  });
  const BEN = request('r2', 'Ben Builder');

  beforeEach(() => {
    signIn('lena', { leadingTeams: ['t1'] });
    api['GET '] = { body: { total: 2, items: [MIA, BEN] } };
  });

  it('sees who asks, and since when they are on the team only when it is known', async () => {
    render(<Page />);
    const row = (await screen.findByRole('button', { name: 'Decline Mia Member' })).closest('li')!;
    expect(row).toHaveTextContent('On the team since October 2026');
    expect(row).toHaveTextContent('Approve only if you know Mia works with you.');
    const other = screen.getByRole('button', { name: 'Decline Ben Builder' }).closest('li')!;
    expect(other).not.toHaveTextContent('On the team since');
    // One line for the whole block, not one per request.
    expect(screen.getAllByText(WHAT_ADMINS_DO)).toHaveLength(1);
  });

  it.each([
    ['approve', 'Make Team Admin: Mia Member', 'Mia Member is now a Team Admin and can edit Northfield.', 1],
    ['decline', 'Decline Mia Member', 'Request declined. Mia Member can ask again later.', 0],
  ])('can %s: the request goes, and the member list is read again when it changed', async (...row) => {
    const [decision, button, text, refreshes] = row;
    api['POST /r1/decision'] = { body: { ...MIA, status: decision === 'approve' ? 'APPROVED' : 'DECLINED' } };
    render(<Page />);
    await userEvent.click(await screen.findByRole('button', { name: button }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith(text));
    await settle();
    const [, options] = customFetch.mock.calls.find(([, o]) => o.method === 'POST')!;
    expect(JSON.parse(options.body)).toEqual({ decision });
    expect(screen.queryByRole('button', { name: button })).toBeNull();
    expect(screen.getByRole('button', { name: 'Decline Ben Builder' })).toBeEnabled();
    expect(refresh).toHaveBeenCalledTimes(refreshes);
    const sent = capture.mock.calls.filter(([name]) => name.startsWith('team-admin-request'));
    expect(sent).toHaveLength(1);
    expect(sent[0][0]).toBe(`team-admin-request-${decision === 'approve' ? 'approved' : 'declined'}`);
    expect(Object.keys(sent[0][1]).filter((key) => !key.startsWith('loggedInUser'))).toEqual(['teamUid']);
  });

  it.each([
    ['the link', 'r1'],
    ['the list', null],
  ])('is told who answered a request from %s first', async (_from, linked) => {
    api['GET /r1'] = { body: MIA };
    api['POST /r1/decision'] = { status: 409, body: { reason: 'ALREADY_DECIDED' } };
    render(<Page linked={linked} />);
    const approve = await screen.findByRole('button', { name: 'Make Team Admin: Mia Member' });
    api['GET /r1'] = { body: { ...MIA, status: 'DECLINED', decidedBy: { uid: 'omar', name: 'Omar Second' } } };
    api['GET '] = { body: { total: 1, items: [BEN] } };
    await userEvent.click(approve);

    expect(await screen.findByText('Omar Second declined Mia Member’s request.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Make Team Admin: Mia Member' })).toBeNull();
    expect(capture.mock.calls.some(([name]) => name.startsWith('team-admin-request'))).toBe(false);
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
  });

  it('no longer sees a request from the link after answering it', async () => {
    api['GET '] = { body: { total: 1, items: [MIA] } };
    api['GET /r1'] = { body: MIA };
    api['POST /r1/decision'] = { body: { ...MIA, status: 'DECLINED' } };
    render(<Page linked="r1" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Decline Mia Member' }));
    await waitFor(() => expect(screen.queryByText('Edit access requests')).toBeNull());
  });

  it.each([
    ['saved', { body: MIA }, 'Mia Member is now a Team Admin and can edit Northfield.'],
    ['too late', { status: 409, body: { reason: 'ALREADY_DECIDED' } }, null],
  ])('reads no error when the answer was %s and only the page could not be read again', async (...row) => {
    const [, answer, text] = row;
    revalidate.mockRejectedValue(new Error('Failed to fetch'));
    api['POST /r1/decision'] = answer;
    render(<Page />);
    await userEvent.click(await screen.findByRole('button', { name: 'Make Team Admin: Mia Member' }));
    await waitFor(() => expect(revalidate).toHaveBeenCalledTimes(1));
    await settle();
    expect(toast.success.mock.calls).toEqual(text ? [[text]] : []);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('can be a Team Admin of this team', async () => {
    signIn('adam', { adminTeams: ['t1'] });
    api['POST /r1/decision'] = { body: { ...MIA, status: 'APPROVED' } };
    render(<Page />);
    await userEvent.click(await screen.findByRole('button', { name: 'Make Team Admin: Mia Member' }));
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('Mia Member is now a Team Admin and can edit Northfield.'),
    );
  });

  it('has their user info read again when the API no longer lets them review', async () => {
    signIn('adam', { adminTeams: ['t1'] });
    const invalidate = jest.spyOn(client, 'invalidateQueries');
    api['POST /r1/decision'] = { status: 403 };
    render(<Page />);
    const approve = await screen.findByRole('button', { name: 'Make Team Admin: Mia Member' });
    api['GET '] = { status: 403 };
    await userEvent.click(approve);

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('You can’t review requests of this team.'));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: [MembersQueryKeys.GET_MEMBER, 'adam'] });
    expect(screen.queryByText('Edit access requests')).toBeNull();
  });

  it('can press nothing while an answer is being saved', async () => {
    const release = holdAnswer('POST /r1/decision', { body: { ...MIA, status: 'DECLINED' } });
    render(<Page />);
    await userEvent.click(await screen.findByRole('button', { name: 'Decline Mia Member' }));
    const buttons = screen.getAllByRole('button', { name: /^(Decline|Make Team Admin)/ });
    expect(buttons).toHaveLength(4);
    buttons.forEach((button) => expect(button).toBeDisabled());
    await release();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Decline Ben Builder' })).toBeEnabled());
  });

  it.each([
    [403, 'You can’t review requests of this team.'],
    [404, 'This request was not found.'],
  ])('is told why an answer was refused with %s', async (status, text) => {
    api['POST /r1/decision'] = { status };
    render(<Page />);
    await userEvent.click(await screen.findByRole('button', { name: 'Decline Mia Member' }));
    await waitFor(() => expect(toast.error.mock.calls).toEqual([[text]]));
  });

  it('keeps the request when the answer could not be saved', async () => {
    api['POST /r1/decision'] = { status: 500 };
    render(<Page />);
    await userEvent.click(await screen.findByRole('button', { name: 'Decline Mia Member' }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('We couldn’t save your answer. Try again.'));
    expect(screen.getByRole('button', { name: 'Decline Mia Member' })).toBeEnabled();
  });

  it('reads the requests again when the member list changes', async () => {
    const { rerender } = render(<Page />);
    await screen.findByRole('button', { name: 'Decline Mia Member' });
    api['GET '] = { body: { total: 1, items: [BEN] } };
    rerender(<Page members={[...MEMBERS]} />);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Decline Mia Member' })).toBeNull());
  });

  it('sees a new role in the list of all members without opening the page again', async () => {
    const { rerender } = render(<Page />);
    await settle();
    const dialog = document.querySelector('dialog')!;
    expect(within(dialog).getAllByText('Team Admin')).toHaveLength(1);
    rerender(<Page members={MEMBERS.map((m) => (m.id === 'ben' ? member('ben', m.name, { teamAdmin: true }) : m))} />);
    expect(within(dialog).getAllByText('Team Admin')).toHaveLength(2);
  });
});

describe('the member rows', () => {
  const inAllMembers = () => within(document.querySelector('dialog')!);

  it('say "Team Lead" once to a visitor, in Members and in all members (LAB-3832)', () => {
    useCurrentUserStore.setState({ currentUser: null });
    render(<Page members={[member('lena', 'Lena Lead', { teamLead: true }), ...MEMBERS.slice(0, 2)].map(withFlag)} />);
    expect(screen.getAllByText('Team Lead')).toHaveLength(2);
    expect(inAllMembers().getAllByText('Team Lead')).toHaveLength(1);
    expect(document.querySelectorAll('img[src*="team-lead"]')).toHaveLength(2);
    expect(screen.queryByAltText(/team lead/i)).toBeNull();
  });

  it('leave out the default job title only, and keep a real one (LAB-3831)', () => {
    const titles = ['Contributor', ' contributor ', 'CONTRIBUTOR', 'Core Contributor'];
    render(<Page members={titles.map((role, i) => member(`m${i}`, `Person ${i}`, { role }))} />);
    const rows = inAllMembers()
      .getAllByRole('link', { hidden: true })
      .map((row) => row.textContent);
    expect(rows).toEqual(['Person 0', 'Person 1', 'Person 2', 'Person 3Core Contributor']);
  });
});

describe('the link from the email', () => {
  it('shows an open request that is not in the list, once', async () => {
    signIn('lena', { leadingTeams: ['t1'] });
    api['GET '] = { body: { total: 1, items: [request('r1', 'Mia Member')] } };
    api['GET /r2'] = { body: request('r2', 'Ben Builder') };
    render(<Page linked="r2" />);
    expect(await screen.findAllByRole('button', { name: 'Decline Ben Builder' })).toHaveLength(1);
    expect(await screen.findAllByRole('button', { name: 'Decline Mia Member' })).toHaveLength(1);
  });

  it.each(['mine', '.', '..', 'r1/decision', 'r1?x=1'])('does not send "%s" to the API', async (uid) => {
    signIn('lena', { leadingTeams: ['t1'] });
    render(<Page linked={uid} />);
    expect(await screen.findByText('This request was not found.')).toBeInTheDocument();
    expect(calls()).toEqual(['GET ']);
  });

  it('does not take another answer for a request', async () => {
    signIn('lena', { leadingTeams: ['t1'] });
    api['GET /r2'] = { body: MAY_ASK };
    render(<Page linked="r2" />);
    expect(await screen.findByText('This request was not found.')).toBeInTheDocument();
  });

  it('goes to the open request', async () => {
    signIn('lena', { leadingTeams: ['t1'] });
    api['GET '] = { body: { total: 1, items: [request('r2', 'Ben Builder')] } };
    api['GET /r2'] = { body: request('r2', 'Ben Builder') };
    render(<Page linked="r2" />);
    await waitFor(() => expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1));
    const [target] = (Element.prototype.scrollIntoView as jest.Mock).mock.contexts;
    expect(target).toHaveTextContent('Ben Builder');
  });

  it.each([
    [
      'was approved',
      { body: request('r2', 'Ben Builder', { status: 'APPROVED', decidedBy: { uid: 'x', name: 'Omar' } }) },
      'Omar approved Ben Builder’s request.',
    ],
    [
      'was answered by the reader',
      { body: request('r2', 'Ben Builder', { status: 'DECLINED', decidedBy: { uid: 'lena', name: 'Lena' } }) },
      'You declined Ben Builder’s request.',
    ],
    [
      'was answered by someone with no name',
      { body: request('r2', null, { status: 'APPROVED' }) },
      'This request was approved.',
    ],
    ['is closed', { body: request('r2', 'Ben Builder', { status: 'CLOSED' }) }, 'This request is no longer open.'],
    ['is not for the reader', { status: 403 }, 'You can’t review requests of this team.'],
    ['is not there', { status: 404 }, 'This request was not found.'],
    ['could not be read', { status: 500 }, 'We couldn’t load this request. Reload the page to try again.'],
  ])('says so when the request %s', async (_case, answer, text) => {
    signIn('lena', { leadingTeams: ['t1'] });
    api['GET /r2'] = answer;
    render(<Page linked="r2" />);
    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Make Team Admin/ })).toBeNull();
    expect(screen.queryByText(WHAT_ADMINS_DO)).toBeNull();
  });
});

it('shows no requests to a Directory Admin while the team has a lead', async () => {
  signIn('dora', {}, [{ code: 'directory.admin.full' }]);
  client = new QueryClient({ defaultOptions: { queries: { retry: 2, retryDelay: 1 } } });
  api['GET '] = { status: 403 };
  render(<Page />);
  await settle();
  expect(calls()).toEqual(['GET ']);
  expect(screen.queryByText('Edit access requests')).toBeNull();
});

it('does not ask for the requests as a Team Admin of another team', async () => {
  signIn('nils', { adminTeams: ['t2'] });
  render(<Page />);
  await settle();
  expect(calls()).toEqual([]);
});

it('shows no block to a Team Admin whom the API does not let review yet', async () => {
  signIn('adam', { adminTeams: ['t1'] });
  api['GET '] = { status: 403 };
  render(<Page />);
  await settle();
  expect(calls()).toEqual(['GET ']);
  expect(screen.queryByText('Edit access requests')).toBeNull();
});
