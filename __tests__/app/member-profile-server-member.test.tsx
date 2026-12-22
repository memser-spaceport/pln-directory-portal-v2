/**
 * @jest-environment node
 */
/**
 * The public member in the server HTML renders as a signed-out visitor sees it, so it is handed over only to a
 * signed-out visitor. A signed-in viewer gets the loader until their own fetch lands, never the signed-out view.
 */
let mockIsLoggedIn = false;
jest.mock('@/utils/next-helpers', () => ({
  getCookiesFromHeaders: async () => ({ isLoggedIn: mockIsLoggedIn }),
}));

const mockGetMember = jest.fn();
jest.mock('@/services/members.service', () => ({ getMember: (...args: unknown[]) => mockGetMember(...args) }));

jest.mock('@/components/page/member-details/MemberDetailsPage', () => ({ __esModule: true, default: () => null }));

const flag = { on: false };
jest.mock('@/utils/event-drawer', () => ({
  get SHOW_EVENT_DRAWER() {
    return flag.on;
  },
}));
const mockFetch = jest.fn();

const mockGetMemberSuggestions = jest.fn();
jest.mock('@/services/profile-suggestions/profile-suggestions.service', () => ({
  startMemberSuggestions: (...args: unknown[]) => ({ take: () => mockGetMemberSuggestions(...args), drop: () => {} }),
}));

import type { ReactElement } from 'react';
import MemberPage from '@/app/members/[id]/page';
import MemberDetailsPage from '@/components/page/member-details/MemberDetailsPage';
import { JsonLdScript } from '@/components/core/json-ld/JsonLdScript';
import { MemberProfileViewRecorder } from '@/components/page/member-details/MemberProfileViewRecorder';

/** The elements the page renders at its top level, inside its fragment if it has one. */
const topLevel = (page: ReactElement<any>): ReactElement<any>[] =>
  [page.props.children ?? page].flat().filter(Boolean) as ReactElement<any>[];
const detailsProps = (page: ReactElement<any>) =>
  topLevel(page).find((element) => element.type === MemberDetailsPage)?.props;
const jsonLd = (page: ReactElement<any>) => topLevel(page).find((element) => element.type === JsonLdScript);
const viewRecorders = (page: ReactElement<any>) =>
  topLevel(page).filter((element) => element.type === MemberProfileViewRecorder);

const props = { params: Promise.resolve({ id: 'member-1' }) };
const MEMBER = { data: { formattedData: { name: 'Ada' } } };

beforeEach(() => {
  mockGetMember.mockReset();
  mockFetch.mockReset();
  mockGetMemberSuggestions.mockReset();
  mockGetMemberSuggestions.mockResolvedValue([]);
  global.fetch = mockFetch;
  mockIsLoggedIn = false;
  flag.on = false;
});

it('passes the public member to a signed-out visitor', async () => {
  mockGetMember.mockResolvedValue(MEMBER);

  const page = await MemberPage(props);

  expect(detailsProps(page)).toEqual({ memberId: 'member-1', serverMember: MEMBER, suggestedMembers: [] });
  // LAB-3090: the same public member as structured data.
  expect(jsonLd(page)?.props.data['@graph'][1]).toMatchObject({ '@type': 'Person', name: 'Ada' });
});

it('passes no public member to a signed-in viewer', async () => {
  mockIsLoggedIn = true;

  const page = await MemberPage(props);

  expect(mockGetMember).not.toHaveBeenCalled();
  expect(detailsProps(page)).toEqual({ memberId: 'member-1', suggestedMembers: [] });
  expect(jsonLd(page)).toBeUndefined();
});

it('carries no structured data when the public member could not be loaded', async () => {
  mockGetMember.mockResolvedValue({ error: { status: 500 } });

  const page = await MemberPage(props);

  expect(detailsProps(page)).toEqual({ memberId: 'member-1', serverMember: undefined, suggestedMembers: [] });
  expect(jsonLd(page)).toBeUndefined();
});

describe('the profile view recorder (LAB-3546, LAB-3572)', () => {
  it('records the visit of a signed-out visitor: one recorder for the profile uid', async () => {
    mockGetMember.mockResolvedValue(MEMBER);

    const page = await MemberPage(props);

    expect(viewRecorders(page).map((element) => element.props)).toEqual([{ profileUid: 'member-1' }]);
  });

  it('records the visit of a signed-out visitor even when the public member could not be loaded', async () => {
    mockGetMember.mockResolvedValue({ error: { status: 500 } });

    const page = await MemberPage(props);

    expect(viewRecorders(page).map((element) => element.props)).toEqual([{ profileUid: 'member-1' }]);
  });

  it('records the visit of a signed-in viewer: one recorder for the profile uid', async () => {
    mockIsLoggedIn = true;

    const page = await MemberPage(props);

    expect(viewRecorders(page).map((element) => element.props)).toEqual([{ profileUid: 'member-1' }]);
  });
});

describe('the Events section’s past events (LAB-3217, design D5)', () => {
  const event = (uid: string) => ({ uid, name: uid, startDate: '2026-03-12T00:00:00.000Z', roles: [] });

  it('Signed-out visitor: the server fetches past events without a token, so the HTML has no upcoming events', async () => {
    flag.on = true;
    mockGetMember.mockResolvedValue(MEMBER);
    // Even if the endpoint answered with plans, the server keeps none.
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        upcoming: { total: 1, items: [event('up-1')] },
        past: { total: 1, items: [event('past-1')] },
      }),
    });

    const page = await MemberPage(props);

    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toMatch(/\/v1\/members\/member-1\/events\?group=past&limit=50$/);
    expect(init?.headers).toBeUndefined();
    const { serverMemberEvents } = detailsProps(page);
    expect(serverMemberEvents.upcoming).toBeNull();
    expect(serverMemberEvents.past.items.map((e: { uid: string }) => e.uid)).toEqual(['past-1']);
  });

  it('fetches nothing with the flag off, nor for a signed-in viewer', async () => {
    mockGetMember.mockResolvedValue(MEMBER);
    await MemberPage(props);

    flag.on = true;
    mockIsLoggedIn = true;
    const page = await MemberPage(props);

    expect(mockFetch).not.toHaveBeenCalled();
    expect(detailsProps(page)).toEqual({ memberId: 'member-1', suggestedMembers: [] });
  });

  it('passes nothing when the request fails, and the profile still renders', async () => {
    flag.on = true;
    mockGetMember.mockResolvedValue(MEMBER);
    mockFetch.mockRejectedValue(new Error('offline'));

    const page = await MemberPage(props);

    expect(detailsProps(page)).toMatchObject({ memberId: 'member-1', serverMember: MEMBER, serverMemberEvents: null });
  });
});

describe('"Profiles you might like" (LAB-3731)', () => {
  const SUGGESTED = [{ uid: 'member-2', name: 'Bo', image: null, subtitle: 'CTO · Acme' }];

  it.each([
    ['signed-out visitor', false],
    ['signed-in viewer', true],
  ])('a %s gets the list from the server', async (_who, isLoggedIn) => {
    mockIsLoggedIn = isLoggedIn;
    mockGetMember.mockResolvedValue(MEMBER);
    mockGetMemberSuggestions.mockResolvedValue(SUGGESTED);

    const page = await MemberPage(props);

    expect(mockGetMemberSuggestions.mock.calls).toEqual([['member-1']]);
    expect(detailsProps(page).suggestedMembers).toEqual(SUGGESTED);
  });
});
