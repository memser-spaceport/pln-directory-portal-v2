/** The shared list of teams the member follows: Home, the job drawer and the suggestions card read one cache (LAB-3731). */
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));

const mockGetFollowedTeams = jest.fn();
jest.mock('@/services/follow/follow.service', () => ({
  getFollowedTeams: (page: number) => mockGetFollowedTeams(page),
}));

import {
  followedTeamUidsQueryKey,
  useFollowedTeamUids,
  useRememberTeamFollowed,
} from '@/services/follow/hooks/useFollowedTeamUids';

const KEY = followedTeamUidsQueryKey('me');
let client: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

/** A page of the walk; `total` above 2 makes it a walk of several pages. */
const page = (uids: string[], total = uids.length) => ({
  page: 1,
  limit: 2,
  total,
  items: uids.map((uid) => ({ uid })),
});
/** A page that answers when the test says so. */
function heldPage() {
  let answer!: (value: ReturnType<typeof page> | null) => void;
  mockGetFollowedTeams.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  return (value: ReturnType<typeof page> | null) => act(async () => answer(value));
}
const cached = () => client.getQueryData<string[]>(KEY);
const flush = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 0))));
/** The walk is over and the hook has rendered its result. A retry (1 s and more) would fail this. */
async function walkEnded() {
  await waitFor(() => {
    expect(mockGetFollowedTeams).toHaveBeenCalled();
    expect(client.isFetching()).toBe(0);
  });
  await flush();
}

const setup = (refetchOnMount?: 'always') =>
  renderHook(
    () => ({
      ...useFollowedTeamUids({ memberUid: 'me', enabled: true, refetchOnMount }),
      remember: useRememberTeamFollowed('me'),
    }),
    { wrapper },
  );
const uidsOf = (hook: ReturnType<typeof setup>) => [...hook.result.current.followedTeamUids].sort();

beforeEach(() => {
  mockGetFollowedTeams.mockReset();
  // The app's client has default options, retries included.
  client = new QueryClient();
});
afterEach(() => client.clear());

describe('asking again', () => {
  beforeEach(() => client.setQueryData(KEY, ['a', 'b', 'c']));

  it('keeps the known list when the first page fails', async () => {
    mockGetFollowedTeams.mockResolvedValue(null);
    const hook = setup('always');
    await walkEnded();

    expect(mockGetFollowedTeams).toHaveBeenCalledTimes(1);
    expect(uidsOf(hook)).toEqual(['a', 'b', 'c']);
    expect(hook.result.current.isSettled).toBe(true);
  });

  it('keeps the known list and adds what was read when a later page fails', async () => {
    mockGetFollowedTeams.mockResolvedValueOnce(page(['new', 'a'], 4)).mockResolvedValueOnce(null);
    const hook = setup('always');
    await walkEnded();

    expect(mockGetFollowedTeams.mock.calls).toEqual([[1], [2]]);
    expect(uidsOf(hook)).toEqual(['a', 'b', 'c', 'new']);
  });

  it('takes a complete answer as it is: a team unfollowed elsewhere leaves', async () => {
    mockGetFollowedTeams.mockResolvedValueOnce(page(['a', 'b'], 3)).mockResolvedValueOnce(page(['d'], 3));
    const hook = setup('always');
    await walkEnded();

    expect(uidsOf(hook)).toEqual(['a', 'b', 'd']);
  });

  it('keeps a follow made while the answer is on its way', async () => {
    const answer = heldPage();
    const hook = setup('always');
    act(() => hook.result.current.remember('x'));
    await flush();
    expect(uidsOf(hook)).toEqual(['a', 'b', 'c', 'x']);
    expect(hook.result.current.isSettled).toBe(true);

    await answer(page(['a', 'b']));
    await walkEnded();

    expect(uidsOf(hook)).toEqual(['a', 'b', 'x']);
    expect(mockGetFollowedTeams).toHaveBeenCalledTimes(1);
  });

  it('keeps a follow made while the answer is on its way, and that answer fails', async () => {
    const answer = heldPage();
    const hook = setup('always');
    act(() => hook.result.current.remember('x'));
    await answer(null);
    await walkEnded();

    expect(uidsOf(hook)).toEqual(['a', 'b', 'c', 'x']);
  });
});

describe('the first read', () => {
  it('settles with an empty list on a failure, without retries: Home and the job drawer wait for it', async () => {
    mockGetFollowedTeams.mockResolvedValue(null);
    const hook = setup();
    expect(hook.result.current.isSettled).toBe(false);
    await walkEnded();

    expect(hook.result.current.isSettled).toBe(true);
    expect(uidsOf(hook)).toEqual([]);
    expect(mockGetFollowedTeams).toHaveBeenCalledTimes(1);
  });

  it('keeps a follow made before it answers, and still settles', async () => {
    const answer = heldPage();
    const hook = setup();
    act(() => hook.result.current.remember('x'));
    await flush();
    // Not `['x']` yet: that would pass for the whole list.
    expect(cached()).toBeUndefined();
    expect(hook.result.current.isSettled).toBe(false);

    await answer(page(['a', 'b']));
    await waitFor(() => expect(hook.result.current.isSettled).toBe(true));

    expect(uidsOf(hook)).toEqual(['a', 'b', 'x']);
    expect(mockGetFollowedTeams).toHaveBeenCalledTimes(1);
  });

  it('counts a team once when the answer already has the follow', async () => {
    const answer = heldPage();
    const hook = setup();
    act(() => hook.result.current.remember('a'));
    await answer(page(['a', 'b']));
    await walkEnded();

    expect(cached()).toEqual(['a', 'b']);
  });
});

it('writes no list of one when nothing was read and nothing is being read', async () => {
  const hook = renderHook(() => useRememberTeamFollowed('me'), { wrapper });
  act(() => hook.result.current('x'));
  await flush();

  expect(cached()).toBeUndefined();
});

it('an unfollow that asks for a fresh list wins over a follow remembered during the older read', async () => {
  client.setQueryData(KEY, ['a']);
  heldPage();
  const hook = setup('always');
  act(() => hook.result.current.remember('x'));

  // News preferences unfollows x and invalidates the list.
  mockGetFollowedTeams.mockResolvedValue(page(['a']));
  await act(async () => void (await client.invalidateQueries({ queryKey: KEY })));
  await waitFor(() => expect(uidsOf(hook)).toEqual(['a']));
});
