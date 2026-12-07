/**
 * LAB-3547: `/members/{uid}/viewers`, the server page. Flag, sign-in, and the API's answer decide what renders.
 * The page is an async server component, so its returned element is inspected rather than rendered.
 */
import type { ReactElement } from 'react';

const flag = { on: true };
jest.mock('@/services/members/constants', () => ({
  get SHOW_MEMBER_VIEWERS() {
    return flag.on;
  },
}));

const mockRedirect = jest.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT ${url}`);
});
const mockNotFound = jest.fn(() => {
  throw new Error('NEXT_NOT_FOUND');
});
jest.mock('next/navigation', () => ({
  redirect: (url: string) => mockRedirect(url),
  notFound: () => mockNotFound(),
  RedirectType: { replace: 'replace', push: 'push' },
}));

const mockCookies = jest.fn();
jest.mock('@/utils/next-helpers', () => ({ getCookiesFromHeaders: async () => mockCookies() }));

const mockGetMemberViewers = jest.fn();
jest.mock('@/services/members/member-viewers.service', () => ({
  getMemberViewers: (...args: unknown[]) => mockGetMemberViewers(...args),
}));

const mockGetMember = jest.fn();
jest.mock('@/services/members.service', () => ({
  getMember: (...args: unknown[]) => mockGetMember(...args),
}));

jest.mock('@/components/page/member-details/MemberViewers', () => ({
  MemberViewersView: function MemberViewersView() {
    return null;
  },
  MemberViewersMessage: function MemberViewersMessage() {
    return null;
  },
}));

import Page, { generateMetadata } from '@/app/members/[id]/viewers/page';
import { MemberViewersMessage, MemberViewersView } from '@/components/page/member-details/MemberViewers';

const SIGNED_IN = { isLoggedIn: true, authToken: 'token-1', userInfo: { uid: 'm-alex' } };
const SIGNED_OUT = { isLoggedIn: '', authToken: undefined, userInfo: {} };
const DATA = { member: { uid: 'm-alex', name: 'Alex Kim' }, viewers: [] };

const open = async (searchParams: Record<string, string | string[]> = {}) =>
  (await Page({
    params: Promise.resolve({ id: 'm-alex' }),
    searchParams: Promise.resolve(searchParams),
  })) as ReactElement<Record<string, unknown>>;

beforeEach(() => {
  flag.on = true;
  mockRedirect.mockClear();
  mockNotFound.mockClear();
  mockCookies.mockReturnValue(SIGNED_IN);
  mockGetMemberViewers.mockReset();
  mockGetMember.mockReset();
  mockGetMember.mockResolvedValue({ data: { formattedData: { id: 'm-alex', name: 'Alex Kim' } } });
});

describe('Member viewers page gate (LAB-3547)', () => {
  it('is not found while the flag is off, before any fetch', async () => {
    flag.on = false;

    await expect(open()).rejects.toThrow('NEXT_NOT_FOUND');
    expect(mockGetMemberViewers).not.toHaveBeenCalled();
  });

  it('sends a signed-out visitor to sign-in and back, keeping only the utm fields', async () => {
    mockCookies.mockReturnValue(SIGNED_OUT);

    await expect(
      open({ utm_source: 'activation_email', utm_medium: 'email', utm_campaign: 'm1', backlink: '//evil' }),
    ).rejects.toThrow('NEXT_REDIRECT');

    expect(mockRedirect).toHaveBeenCalledWith(
      `/members?backlink=${encodeURIComponent(
        '/members/m-alex/viewers?utm_source=activation_email&utm_medium=email&utm_campaign=m1',
      )}#login`,
    );
    expect(mockGetMemberViewers).not.toHaveBeenCalled();
  });

  it('shows the list the API returned, fetched with the visitor’s token', async () => {
    mockGetMemberViewers.mockResolvedValue({ kind: 'ok', data: DATA });

    const element = await open();

    expect(mockGetMemberViewers).toHaveBeenCalledWith('m-alex', 'token-1');
    expect(element.type).toBe(MemberViewersView);
    expect(element.props.data).toBe(DATA);
  });

  it('shows the "only Alex" message, with the member’s name, when the API refuses the visitor', async () => {
    mockGetMemberViewers.mockResolvedValue({ kind: 'forbidden' });

    const element = await open();

    expect(element.type).toBe(MemberViewersMessage);
    expect(element.props).toEqual({ memberUid: 'm-alex', memberName: 'Alex Kim', kind: 'forbidden' });
  });

  it('gives the message no name when the member lookup fails', async () => {
    mockGetMemberViewers.mockResolvedValue({ kind: 'forbidden' });
    mockGetMember.mockResolvedValue({ error: { status: 404 } });

    const element = await open();

    expect(element.props).toEqual({ memberUid: 'm-alex', memberName: null, kind: 'forbidden' });
  });

  it('shows the error state when the API fails, without a member lookup', async () => {
    mockGetMemberViewers.mockResolvedValue({ kind: 'error' });

    const element = await open();

    expect(element.type).toBe(MemberViewersMessage);
    expect(element.props.kind).toBe('error');
    expect(mockGetMember).not.toHaveBeenCalled();
  });

  it('is not found when the API says so (its switch off, an unknown member)', async () => {
    mockGetMemberViewers.mockResolvedValue({ kind: 'not-found' });

    await expect(open()).rejects.toThrow('NEXT_NOT_FOUND');
  });
});

describe('Member viewers page metadata (LAB-3547)', () => {
  it('is not indexed and names no one', async () => {
    const metadata = await generateMetadata();

    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(metadata.title).toBe('Who viewed your profile | Protocol Labs Directory');
  });
});
