/**
 * LAB-3504: `/teams/{uid}/viewers`, the server page. Flag, sign-in, and the API's answer decide what renders.
 * The page is an async server component, so its returned element is inspected rather than rendered.
 */
import type { ReactElement } from 'react';

const flag = { on: true };
jest.mock('@/services/teams/constants', () => ({
  get SHOW_TEAM_VIEWERS() {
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

const mockGetTeamViewers = jest.fn();
jest.mock('@/services/teams/team-viewers.service', () => ({
  getTeamViewers: (...args: unknown[]) => mockGetTeamViewers(...args),
}));

const mockLookup = jest.fn();
jest.mock('@/services/teams/teamProfileLookup', () => ({
  getTeamProfileLookup: (...args: unknown[]) => mockLookup(...args),
}));

jest.mock('@/components/page/team-details/TeamViewers', () => ({
  TeamViewersView: function TeamViewersView() {
    return null;
  },
  TeamViewersMessage: function TeamViewersMessage() {
    return null;
  },
}));

import Page, { generateMetadata } from '@/app/teams/[id]/viewers/page';
import { TeamViewersMessage, TeamViewersView } from '@/components/page/team-details/TeamViewers';
import { TeamPageViewRecorder } from '@/components/page/team-details/TeamPageViewRecorder';

const SIGNED_IN = { isLoggedIn: true, authToken: 'token-1', userInfo: { uid: 'u1' } };
const SIGNED_OUT = { isLoggedIn: '', authToken: undefined, userInfo: {} };
const DATA = { team: { uid: 'team-acme', name: 'Acme', logoUrl: null }, viewers: [] };

const page = async (searchParams: Record<string, string | string[]> = {}) =>
  (await Page({
    params: Promise.resolve({ id: 'team-acme' }),
    searchParams: Promise.resolve(searchParams),
  })) as ReactElement<{ children: ReactElement<Record<string, unknown>>[] }>;

/* A shown page mounts the view recorder (LAB-3507) next to the view; `open` returns the view or the message. */
const open = async (searchParams: Record<string, string | string[]> = {}) => {
  const children = [].concat((await page(searchParams)).props.children as never) as ReactElement<
    Record<string, unknown>
  >[];
  expect(children.some((child) => child.type === TeamPageViewRecorder)).toBe(true);
  return children.find((child) => child.type !== TeamPageViewRecorder) as ReactElement<Record<string, unknown>>;
};

beforeEach(() => {
  flag.on = true;
  mockRedirect.mockClear();
  mockNotFound.mockClear();
  mockCookies.mockReturnValue(SIGNED_IN);
  mockGetTeamViewers.mockReset();
  mockLookup.mockResolvedValue({ data: { formatedData: { id: 'team-acme', name: 'Acme' } } });
});

describe('Team viewers page gate (LAB-3504)', () => {
  it('is not found while the flag is off, before any fetch', async () => {
    flag.on = false;

    await expect(open()).rejects.toThrow('NEXT_NOT_FOUND');
    expect(mockGetTeamViewers).not.toHaveBeenCalled();
  });

  it('sends a signed-out visitor to sign-in and back, keeping only the utm fields', async () => {
    mockCookies.mockReturnValue(SIGNED_OUT);

    await expect(
      open({ utm_source: 'activation_email', utm_medium: 'email', utm_campaign: 'f1', backlink: '//evil' }),
    ).rejects.toThrow('NEXT_REDIRECT');

    expect(mockRedirect).toHaveBeenCalledWith(
      `/members?backlink=${encodeURIComponent(
        '/teams/team-acme/viewers?utm_source=activation_email&utm_medium=email&utm_campaign=f1',
      )}#login`,
    );
    expect(mockGetTeamViewers).not.toHaveBeenCalled();
  });

  it('shows the list the API returned, fetched with the visitor’s token', async () => {
    mockGetTeamViewers.mockResolvedValue({ kind: 'ok', data: DATA });

    const element = await open();

    expect(mockGetTeamViewers).toHaveBeenCalledWith('team-acme', 'token-1');
    expect(element.type).toBe(TeamViewersView);
    expect(element.props.data).toBe(DATA);
  });

  it('shows the "only team members" message, with the team name, when the API refuses the visitor', async () => {
    mockGetTeamViewers.mockResolvedValue({ kind: 'forbidden' });

    const element = await open();

    expect(element.type).toBe(TeamViewersMessage);
    expect(element.props).toEqual({ teamUid: 'team-acme', teamName: 'Acme', kind: 'forbidden' });
  });

  it('shows the error state when the API fails', async () => {
    mockGetTeamViewers.mockResolvedValue({ kind: 'error' });

    const element = await open();

    expect(element.type).toBe(TeamViewersMessage);
    expect(element.props.kind).toBe('error');
  });

  it('is not found when the API says so (its own switch off)', async () => {
    mockGetTeamViewers.mockResolvedValue({ kind: 'not-found' });

    await expect(open()).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('keeps the page out of search engines', async () => {
    const metadata = await generateMetadata({ params: Promise.resolve({ id: 'team-acme' }) });

    expect(metadata.title).toBe('Who viewed Acme | Protocol Labs Directory');
    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(metadata.openGraph).toBeUndefined();
  });
});
