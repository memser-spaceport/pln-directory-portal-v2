import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

/**
 * LAB-3398: a signed-in sharer's job links (Copy link, LinkedIn, X) carry their invite code as `ref`.
 * Signed out, or with no code, the links stay as before.
 */

const onJobReferShared = jest.fn();
jest.mock('@/analytics/jobs.analytics', () => ({
  useJobsAnalytics: () => ({
    onJobReferShared: (...args: unknown[]) => onJobReferShared(...args),
    onJobReferShareMenuOpened: jest.fn(),
  }),
}));

type InviteState = { data?: { inviteCode: string; inviteUrl: string }; isLoading: boolean };
const mockInvite = jest.fn<InviteState, [string | undefined]>();
jest.mock('@/services/members/hooks/useMyInviteLink', () => ({
  useMyInviteLink: (uid: string | undefined) => mockInvite(uid),
}));

import { ReferMenu } from '@/components/page/jobs/TeamGroupCard/component/ReferRoleRow/components/ReferMenu';
import { RoleOwnerMenu } from '@/components/page/jobs/TeamGroupCard/component/ReferRoleRow/components/RoleOwnerMenu/RoleOwnerMenu';
import { jobBoardShareUrl, jobDetailShareUrl } from '@/services/jobs/job-detail-link';
import type { IJobRole } from '@/types/jobs.types';

const role: IJobRole = {
  uid: 'role-1',
  roleTitle: 'Protocol Engineer',
  roleCategory: 'Engineering',
  seniority: 'senior',
  location: ['Berlin'],
  workMode: 'remote',
  applyUrl: 'https://greenhouse.example/apply',
  lastUpdated: '2026-08-01T00:00:00.000Z',
  postedDate: '2026-08-01T00:00:00.000Z',
  detectionDate: null,
};

const CODE = 'Ab-c_9xYz012';
const settled = (code?: string): InviteState => ({
  data: code ? { inviteCode: code, inviteUrl: `https://app.example/sign-up?invite=${code}` } : undefined,
  isLoading: false,
});
/** The hook answers only when the menu passes a uid, as `enabled: !!uid` does. */
const answerWhenEnabled = (state: InviteState) => (uid: string | undefined) => (uid ? state : settled());

const BOARD = 'http://localhost/jobs?job=role-1&utm_source=job_refer_share&utm_medium=copy_link';
const OPENING = (channel: string) =>
  `http://localhost/jobs/openings/role-1?utm_source=job_refer_share&utm_medium=${channel}`;

const writeText = jest.fn().mockResolvedValue(undefined);
beforeAll(() => {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
});

let windowOpenSpy: jest.SpyInstance;
beforeEach(() => {
  jest.clearAllMocks();
  windowOpenSpy = jest.spyOn(window, 'open').mockImplementation(() => null);
});
afterEach(() => windowOpenSpy.mockRestore());

describe('share URL helpers', () => {
  it('add an encoded ref after the UTMs when there is a code', () => {
    expect(jobBoardShareUrl('role-1', 'copy_link', 'a b&c')).toBe(`${BOARD}&ref=a%20b%26c`);
    expect(jobDetailShareUrl('role-1', 'linkedin', CODE)).toBe(`${OPENING('linkedin')}&ref=${CODE}`);
  });

  it('keep the link as before without a code', () => {
    expect(jobBoardShareUrl('role-1', 'copy_link')).toBe(BOARD);
    expect(jobBoardShareUrl('role-1', 'copy_link', '  ')).toBe(BOARD);
    expect(jobDetailShareUrl('role-1', 'x', undefined)).toBe(OPENING('x'));
    expect(jobDetailShareUrl('role-1')).toBe('http://localhost/jobs/openings/role-1');
  });
});

const openMenu = () => fireEvent.click(document.querySelector('[aria-haspopup="menu"]') as HTMLElement);
const item = (name: string) => screen.getByRole('menuitem', { name });

describe('ReferMenu', () => {
  const renderMenu = (memberUid?: string) =>
    render(<ReferMenu role={role} teamId="team-1" teamName="Lattice" source="job-board" memberUid={memberUid} />);

  it('reads the code only after the menu opens', () => {
    mockInvite.mockImplementation(answerWhenEnabled(settled(CODE)));
    renderMenu('me');
    expect(mockInvite).toHaveBeenCalled();
    expect(mockInvite.mock.calls.every(([uid]) => uid === undefined)).toBe(true);

    openMenu();
    expect(mockInvite).toHaveBeenLastCalledWith('me');
  });

  it('adds the code to Copy link, LinkedIn and X', async () => {
    mockInvite.mockImplementation(answerWhenEnabled(settled(CODE)));
    renderMenu('me');
    openMenu();

    fireEvent.click(item('Copy link'));
    await act(async () => {});
    expect(writeText).toHaveBeenCalledWith(`${BOARD}&ref=${CODE}`);

    fireEvent.click(item('Share on LinkedIn'));
    expect(windowOpenSpy.mock.calls[0][0]).toContain(encodeURIComponent(`${OPENING('linkedin')}&ref=${CODE}`));

    openMenu();
    fireEvent.click(item('Share on X'));
    expect(windowOpenSpy.mock.calls[1][0]).toContain(encodeURIComponent(`${OPENING('x')}&ref=${CODE}`));
    expect(onJobReferShared).toHaveBeenCalledTimes(3);
  });

  it('signed out: makes no invite request and shares the links as before', async () => {
    mockInvite.mockImplementation(answerWhenEnabled(settled(CODE)));
    renderMenu(undefined);
    openMenu();
    expect(mockInvite.mock.calls.every(([uid]) => uid === undefined)).toBe(true);

    fireEvent.click(item('Copy link'));
    await act(async () => {});
    expect(writeText).toHaveBeenCalledWith(BOARD);

    fireEvent.click(item('Share on LinkedIn'));
    expect(windowOpenSpy.mock.calls[0][0]).toContain(encodeURIComponent(OPENING('linkedin')));
    expect(windowOpenSpy.mock.calls[0][0]).not.toContain('ref%3D');
  });

  it('while the code loads: disables the three items, so a fast press shares nothing', async () => {
    mockInvite.mockImplementation(answerWhenEnabled({ data: undefined, isLoading: true }));
    renderMenu('me');
    openMenu();

    for (const name of ['Share on LinkedIn', 'Share on X', 'Copy link']) {
      expect(item(name)).toBeDisabled();
      expect(item(name)).toHaveAttribute('aria-busy', 'true');
      fireEvent.click(item(name));
    }
    await act(async () => {});
    expect(writeText).not.toHaveBeenCalled();
    expect(windowOpenSpy).not.toHaveBeenCalled();
    expect(onJobReferShared).not.toHaveBeenCalled();
  });

  it('after a failed read: enables the items and shares the links without ref', async () => {
    mockInvite.mockImplementation(answerWhenEnabled(settled()));
    renderMenu('me');
    openMenu();

    expect(item('Copy link')).toBeEnabled();
    expect(item('Copy link')).not.toHaveAttribute('aria-busy');
    fireEvent.click(item('Copy link'));
    await act(async () => {});
    expect(writeText).toHaveBeenCalledWith(BOARD);

    fireEvent.click(item('Share on X'));
    expect(windowOpenSpy.mock.calls[0][0]).toContain(encodeURIComponent(OPENING('x')));
    expect(windowOpenSpy.mock.calls[0][0]).not.toContain('ref%3D');
  });
});

describe('RoleOwnerMenu share submenu', () => {
  const renderOwner = (memberUid?: string) =>
    render(
      <RoleOwnerMenu
        role={role}
        teamId="team-1"
        teamName="Lattice"
        source="team-profile"
        onRefer={jest.fn()}
        memberUid={memberUid}
      />,
    );

  const openShare = async () => {
    await userEvent.click(screen.getByRole('button', { name: /Actions for Protocol Engineer/ }));
    await userEvent.click(await screen.findByRole('menuitem', { name: /Share/ }));
    return screen.findByRole('menuitem', { name: 'Share on LinkedIn' });
  };

  it('adds the code to Copy link and LinkedIn', async () => {
    mockInvite.mockImplementation(answerWhenEnabled(settled(CODE)));
    renderOwner('me');
    await openShare();

    await userEvent.click(item('Copy link'));
    expect(writeText).toHaveBeenCalledWith(`${BOARD}&ref=${CODE}`);

    await userEvent.click(item('Share on LinkedIn'));
    expect(windowOpenSpy.mock.calls[0][0]).toContain(encodeURIComponent(`${OPENING('linkedin')}&ref=${CODE}`));
  });

  it('while the code loads: disables the share items', async () => {
    mockInvite.mockImplementation(answerWhenEnabled({ data: undefined, isLoading: true }));
    renderOwner('me');
    await openShare();

    for (const name of ['Share on LinkedIn', 'Share on X', 'Copy link']) {
      expect(item(name)).toHaveAttribute('data-disabled');
      fireEvent.click(item(name));
    }
    await act(async () => {});
    expect(writeText).not.toHaveBeenCalled();
    expect(windowOpenSpy).not.toHaveBeenCalled();
  });

  it('signed out: shares the links as before', async () => {
    mockInvite.mockImplementation(answerWhenEnabled(settled(CODE)));
    renderOwner(undefined);
    await openShare();

    await userEvent.click(item('Copy link'));
    expect(writeText).toHaveBeenCalledWith(BOARD);
  });
});
