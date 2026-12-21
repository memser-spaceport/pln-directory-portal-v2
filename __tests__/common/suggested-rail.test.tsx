/** LAB-3731: "Profiles you might like" and "Teams you might like". */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));

// The real Link in the browser prefetches unless told not to; here `prefetch` is readable on the anchor.
jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ prefetch, ...props }: { prefetch?: boolean }) => <a data-prefetch={String(prefetch)} {...props} />,
}));

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: mockPush }) }));

const mockFollowTeam = jest.fn();
const mockGetFollowedTeams = jest.fn();
jest.mock('@/services/follow/follow.service', () => ({
  followTeam: (...args: unknown[]) => mockFollowTeam(...args),
  unfollowTeam: jest.fn(),
  getFollowedTeams: (...args: unknown[]) => mockGetFollowedTeams(...args),
}));

const mockOnTeamFollowed = jest.fn();
const mockOnTeamFollowFailed = jest.fn();
jest.mock('@/analytics/follow.analytics', () => ({
  useFollowAnalytics: () => ({ onTeamFollowed: mockOnTeamFollowed, onTeamFollowFailed: mockOnTeamFollowFailed }),
}));

import { SuggestedRail } from '@/components/common/profile/SuggestedRail';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { useCurrentUserStore } from '@/services/auth/store';
import { followedTeamUidsQueryKey } from '@/services/follow/hooks/useFollowedTeamUids';
import type { SuggestedItem } from '@/services/profile-suggestions/profile-suggestions.service';

const item = (uid: string, over: Partial<SuggestedItem> = {}): SuggestedItem => ({
  uid,
  name: `Name ${uid}`,
  image: `https://img/${uid}.png`,
  subtitle: `Subtitle ${uid}`,
  ...over,
});
const ITEMS = [item('a'), item('b'), item('c')];

let client: QueryClient;
const renderRail = (kind: 'member' | 'team', items = ITEMS) =>
  render(
    <QueryClientProvider client={client}>
      <SuggestedRail kind={kind} items={items} />
    </QueryClientProvider>,
  );
const follows = (...uids: string[]) => ({
  page: 1,
  limit: 200,
  total: uids.length,
  items: uids.map((uid) => ({ uid })),
});

beforeEach(() => {
  jest.clearAllMocks();
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  mockGetFollowedTeams.mockResolvedValue(follows());
  mockFollowTeam.mockResolvedValue({ following: true, followerCount: 1 });
  useCurrentUserStore.setState({ currentUser: null, isHydrated: true });
});

describe('rows', () => {
  it.each([
    ['member', 'Profiles you might like', '/members/'],
    ['team', 'Teams you might like', '/teams/'],
  ] as const)('%s: titled, in the given order, each name a same-tab link to the profile', (kind, title, path) => {
    renderRail(kind);

    const card = screen.getByRole('region', { name: title });
    expect(within(card).getByRole('heading', { level: 2 }).textContent).toBe(title);
    const links = within(card).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([`${path}a`, `${path}b`, `${path}c`]);
    expect(links.map((link) => link.textContent)).toEqual(['Name a', 'Name b', 'Name c']);
    for (const link of links) expect(link).not.toHaveAttribute('target');
    for (const link of links) expect(link).toHaveAttribute('data-prefetch', 'false');
    expect(screen.getByText('Subtitle a')).toBeInTheDocument();
  });

  it.each(['member', 'team'] as const)('%s: an empty list draws nothing', (kind) => {
    const { container } = renderRail(kind, []);

    expect(container).toBeEmptyDOMElement();
  });

  it('leaves out the subtitle element when there is no subtitle', () => {
    const { container } = renderRail('member', [item('a', { subtitle: '' })]);

    expect(container.querySelector('.railName')).toBeInTheDocument();
    expect(container.querySelector('.railReason')).not.toBeInTheDocument();
  });

  it('a member without a photo gets the default avatar, in a round image', () => {
    const { container } = renderRail('member', [item('a', { image: null })]);

    const image = container.querySelector('img');
    expect(image).toHaveAttribute('src', getDefaultAvatar('Name a'));
    expect(image).toHaveClass('round');
  });

  it('a team without a logo gets its initials, and a logo stays square', () => {
    const { container } = renderRail('team', [item('a', { image: null, name: 'Lit Protocol' }), item('b')]);

    expect(container.querySelector('.railLogoFallback')?.textContent).toBe('LP');
    expect(container.querySelectorAll('img')).toHaveLength(1);
    expect(container.querySelector('img')).not.toHaveClass('round');
  });
});

describe('Follow', () => {
  it('member rows have no Follow and ask for no follows', () => {
    useCurrentUserStore.setState({ currentUser: { uid: 'me' } as never });
    renderRail('member');

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(mockGetFollowedTeams).not.toHaveBeenCalled();
  });

  it('signed out: opens login on this page, follows nothing and asks for no follows', () => {
    window.history.replaceState(null, '', '/teams/x?backTo=%2Fteams');
    renderRail('team');

    fireEvent.click(screen.getByRole('button', { name: 'Follow Name b' }));

    expect(mockPush).toHaveBeenCalledWith('/teams/x?backTo=%2Fteams#login', { scroll: false });
    expect(mockFollowTeam).not.toHaveBeenCalled();
    expect(mockGetFollowedTeams).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Follow Name b' })).toBeEnabled();
  });

  it('signed in: follows the pressed team, once, and reports the new source', async () => {
    useCurrentUserStore.setState({ currentUser: { uid: 'me' } as never });
    renderRail('team');
    await waitFor(() => expect(client.getQueryData(followedTeamUidsQueryKey('me'))).toEqual([]));

    fireEvent.click(screen.getByRole('button', { name: 'Follow Name b' }));

    const following = await screen.findByRole('button', { name: 'Following Name b' });
    expect(following).toBeDisabled();
    await waitFor(() =>
      expect(mockOnTeamFollowed).toHaveBeenCalledWith({
        teamUid: 'b',
        teamName: 'Name b',
        source: 'profile-suggestions',
        position: 1,
      }),
    );
    expect(mockFollowTeam.mock.calls).toEqual([['b']]);
    expect(screen.getByRole('button', { name: 'Follow Name a' })).toBeEnabled();
    // Remembered, so the next surface that asks answers without a refetch.
    expect(client.getQueryData(followedTeamUidsQueryKey('me'))).toEqual(['b']);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('reads Following at the press, before the API answers', async () => {
    useCurrentUserStore.setState({ currentUser: { uid: 'me' } as never });
    mockFollowTeam.mockReturnValue(new Promise(() => {}));
    renderRail('team');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Follow Name b' }));
    });

    expect(screen.getByRole('button', { name: 'Following Name b' })).toBeDisabled();
    expect(mockOnTeamFollowed).not.toHaveBeenCalled();
  });

  it('signed in: a team already followed shows Following, from one request for all rows', async () => {
    useCurrentUserStore.setState({ currentUser: { uid: 'me' } as never });
    mockGetFollowedTeams.mockResolvedValue(follows('c'));
    renderRail('team');

    expect(await screen.findByRole('button', { name: 'Following Name c' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Follow Name a' })).toBeEnabled();
    expect(mockGetFollowedTeams).toHaveBeenCalledTimes(1);
  });

  it('coming back after following a suggested team on its own page: the row shows Following', async () => {
    useCurrentUserStore.setState({ currentUser: { uid: 'me' } as never });
    const first = renderRail('team');
    await waitFor(() => expect(client.getQueryData(followedTeamUidsQueryKey('me'))).toEqual([]));
    first.unmount();

    mockGetFollowedTeams.mockResolvedValue(follows('a'));
    renderRail('team');

    expect(await screen.findByRole('button', { name: 'Following Name a' })).toBeInTheDocument();
  });

  it.each([
    ['the API refuses it', () => mockFollowTeam.mockResolvedValue(null), 0],
    ['the request fails', () => mockFollowTeam.mockRejectedValue(new Error('offline')), 1],
  ])('goes back to Follow when %s', async (_case, arrange, failures) => {
    arrange();
    useCurrentUserStore.setState({ currentUser: { uid: 'me' } as never });
    renderRail('team');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Follow Name a' }));
    });

    expect(await screen.findByRole('button', { name: 'Follow Name a' })).toBeEnabled();
    expect(mockOnTeamFollowed).not.toHaveBeenCalled();
    expect(mockOnTeamFollowFailed).toHaveBeenCalledTimes(failures);
  });
});
