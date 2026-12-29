/**
 * LAB-3731: "Teams you might like" on the team page. The page is an async server component, so its element tree is
 * inspected; the rail itself is rendered.
 */
import '@testing-library/jest-dom';
import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { act, render, screen } from '@testing-library/react';

jest.mock('@/components/page/events/EventDrawer', () => ({ EventDrawer: () => null, eventGoingToastText: () => '' }));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn() } }));
// Pulls in `next/server` (no `Request` in jsdom).
jest.mock('@/components/page/team-details/TeamDetails', () => ({ TeamDetails: () => null }));
jest.mock('@/components/page/team-details/TeamNews/TeamNewsModal', () => ({
  TeamNewsModal: () => <div data-testid="archive" />,
}));

let mockCookies: Record<string, unknown>;
jest.mock('@/utils/next-helpers', () => ({ getCookiesFromHeaders: async () => mockCookies }));

const mockTeam = { id: 'team-1', name: 'Lighthouse', maintainingProjects: [], contributingProjects: [] };
jest.mock('@/services/teams.service', () => ({
  getTeam: jest.fn(async () => ({ data: { formatedData: { ...mockTeam } } })),
  getAllTeams: jest.fn().mockResolvedValue({ data: { formattedData: [] } }),
  getTeamUIDByAirtableId: jest.fn(),
}));
jest.mock('@/services/members.service', () => ({
  getMembers: jest.fn().mockResolvedValue({ data: { formattedData: [] } }),
}));
jest.mock('@/services/common.service', () => ({ getFocusAreas: jest.fn().mockResolvedValue({ data: [] }) }));
let mockNews: unknown = null;
jest.mock('@/services/team-news/team-news.service', () => ({ fetchTeamNewsByTeam: async () => mockNews }));
jest.mock('@/services/follow/follow.service', () => ({ getTeamFollowers: jest.fn().mockResolvedValue(null) }));
jest.mock('@/app/actions/jobs.actions', () => ({ getJobsList: jest.fn().mockResolvedValue({ isError: true }) }));

import TeamPage from '@/app/teams/[id]/page';
import ErrorPage from '@/components/core/error';
import { TeamNewsRail } from '@/components/page/team-details/TeamNews';
import { useCurrentUserStore } from '@/services/auth/store';

const SIGNED_OUT = { userInfo: {}, isLoggedIn: '', authToken: '' };
const SIGNED_IN = { userInfo: { uid: 'viewer' }, isLoggedIn: true, authToken: 'token' };
const ITEMS = ['x', 'y'].map((uid) => ({ uid, name: `Team ${uid}`, image: null, subtitle: 'Storage' }));
const STORY = {
  uid: 'n1',
  teamUid: 'team-1',
  teamName: 'Lighthouse',
  teamLogoUrl: null,
  eventType: 'ANNOUNCEMENT',
  eventDate: '2026-06-01T00:00:00.000Z',
  title: 'Lighthouse ships',
  summary: null,
  sourceUrl: 'https://example.com/n1',
  sourceDomain: 'example.com',
  tags: [],
  focusAreas: [],
  subFocusAreas: [],
  createdAt: '2026-06-02T00:00:00.000Z',
  discussion: { count: 0, latestTopicUrl: null },
};
const NEWS = { teamUid: 'team-1', teamName: 'Lighthouse', page: 1, limit: 3, total: 1, items: [STORY] };

function find(node: ReactNode, type: unknown): ReactElement<any> | undefined {
  if (Array.isArray(node)) {
    for (const child of node) {
      const hit = find(child, type);
      if (hit) return hit;
    }
    return undefined;
  }
  if (!isValidElement<{ children?: ReactNode }>(node)) return undefined;
  return node.type === type ? (node as ReactElement<any>) : find(node.props.children, type);
}

const mockFetch = jest.fn();
const loadPage = async () =>
  (await (TeamPage as (p: unknown) => Promise<ReactNode>)({
    params: Promise.resolve({ id: 'team-1' }),
    searchParams: Promise.resolve({}),
  })) as ReactElement<any>;

beforeEach(() => {
  mockCookies = SIGNED_OUT;
  mockNews = null;
  mockFetch.mockReset();
  mockFetch.mockResolvedValue({ ok: true, json: async () => ({ items: ITEMS }) });
  global.fetch = mockFetch;
  useCurrentUserStore.setState({ currentUser: null, isHydrated: true, isEnrichedByApi: false });
});

const hrefs = () => screen.queryAllByRole('link').map((link) => link.getAttribute('href'));

it('signed out and no news: the rail opens with only the suggestions card', async () => {
  const page = await loadPage();

  // `withSuggestions` lets the main column shrink, or its left side is cut off below 1264px.
  expect(page.props.className).toBe('layout withSuggestions');
  const [url, init] = mockFetch.mock.calls[0];
  expect(url).toMatch(/\/v1\/teams\/team-1\/suggestions$/);
  expect(init.headers).toBeUndefined();

  const { container } = render(find(page, TeamNewsRail)!);
  expect(screen.getByRole('region', { name: 'Teams you might like' })).toBeInTheDocument();
  expect(hrefs()).toEqual(['/teams/x', '/teams/y']);
  expect(container.querySelector('.newsPanel')).toBeNull();
  // The archive opens from the panel's button only; without a panel it is not mounted.
  expect(screen.queryByTestId('archive')).not.toBeInTheDocument();
  expect(container.querySelector('.rail')).not.toHaveClass('newsOverCard');
});

it('with news: the card sits in the same rail, directly under the news panel', async () => {
  mockNews = NEWS;

  const { container } = render(find(await loadPage(), TeamNewsRail)!);

  const card = container.querySelector('.rail > .railBody > .suggestedCard');
  expect(card).toHaveAccessibleName('Teams you might like');
  expect(card?.previousElementSibling).toHaveClass('newsPanel');
  expect(screen.getByTestId('archive')).toBeInTheDocument();
  // Makes the rail scroll on its own in a low window.
  expect(container.querySelector('.rail')).toHaveClass('newsOverCard');
});

it.each([
  [1, false],
  [2, true],
])('with %i news stories the panel may shrink to its minimum height: %s', async (count, shrinks) => {
  const items = Array.from({ length: count }, (_, i) => ({ ...NEWS.items[0], uid: `story-${i}` }));
  mockNews = { ...NEWS, total: count, items };

  const { container } = render(find(await loadPage(), TeamNewsRail)!);

  // One story is lower than the minimum height, which would leave the panel half empty.
  expect(container.querySelector('.newsPanel')!.classList.contains('shrinkable')).toBe(shrinks);
});

it('posting rights that arrive after the first render bring the news panel in above the card, which stays', async () => {
  mockCookies = SIGNED_IN;
  useCurrentUserStore.setState({ currentUser: { uid: 'viewer' } as never });
  const { container } = render(find(await loadPage(), TeamNewsRail)!);
  const card = screen.getByRole('region', { name: 'Teams you might like' });
  expect(container.querySelector('.newsPanel')).toBeNull();

  // The login cookie had no roles; the API copy of the user says directory admin.
  const admin = {
    uid: 'viewer',
    rbac: { status: 'APPROVED', effectivePermissions: [{ code: 'directory.admin.full' }] },
  };
  act(() => useCurrentUserStore.setState({ currentUser: admin as never, isEnrichedByApi: true }));

  expect(card.previousElementSibling).toHaveClass('newsPanel');
  expect(screen.getByRole('region', { name: 'Teams you might like' })).toBe(card);
  expect(container.querySelector('.rail')).toHaveClass('newsOverCard');
  expect(screen.getByTestId('archive')).toBeInTheDocument();
});

it('signed in, no news and nothing to post: the news panel is absent, the card stays', async () => {
  mockCookies = SIGNED_IN;
  useCurrentUserStore.setState({ currentUser: { uid: 'viewer' } as never });

  const { container } = render(find(await loadPage(), TeamNewsRail)!);

  expect(container.querySelector('.newsPanel')).toBeNull();
  expect(hrefs()).toEqual(['/teams/x', '/teams/y']);
});

it('with news and no suggestions: the layout as before', async () => {
  mockNews = NEWS;
  mockFetch.mockResolvedValue({ ok: true, json: async () => ({ items: [] }) });

  const page = await loadPage();
  expect(page.props.className).toBe('layout');
  const { container } = render(find(page, TeamNewsRail)!);
  expect(container.querySelector('.rail')).not.toHaveClass('newsOverCard');
});

describe('an empty list', () => {
  beforeEach(() => mockFetch.mockResolvedValue({ ok: true, json: async () => ({ items: [] }) }));

  it('signed out and no news: the single column as before', async () => {
    const page = await loadPage();

    expect(page.props.className).toBe('teamDetail');
    expect(find(page, TeamNewsRail)).toBeUndefined();
  });

  it('signed in, no news and nothing to post: the rail draws nothing, as before', async () => {
    mockCookies = SIGNED_IN;
    useCurrentUserStore.setState({ currentUser: { uid: 'viewer' } as never });

    const { container } = render(find(await loadPage(), TeamNewsRail)!);

    expect(container).toBeEmptyDOMElement();
  });
});

it.each([
  ['fails', () => mockFetch.mockRejectedValue(new Error('offline'))],
  ['answers with another shape', () => mockFetch.mockResolvedValue({ ok: true, json: async () => 'nope' })],
])('the profile still renders, not the error page, when the read %s', async (_case, arrange) => {
  arrange();

  const page = await loadPage();

  expect(find(page, ErrorPage)).toBeUndefined();
  expect(page.props.className).toBe('teamDetail');
});
