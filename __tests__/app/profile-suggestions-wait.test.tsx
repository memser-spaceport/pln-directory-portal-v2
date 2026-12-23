/**
 * @jest-environment node
 */
/**
 * LAB-3731: how long a profile page waits for its suggestions. They may use the time the page spends on its other
 * reads; only the extra wait is limited. Both pages run whole, with the real suggestions service, on a fake clock.
 */
import { isValidElement, type ReactElement, type ReactNode } from 'react';

jest.mock('@/components/page/events/EventDrawer', () => ({ EventDrawer: () => null, eventGoingToastText: () => '' }));
jest.mock('@/components/page/team-details/TeamDetails', () => ({ TeamDetails: () => null }));
jest.mock('@/components/page/member-details/MemberDetailsPage', () => ({ __esModule: true, default: () => null }));

let mockCookies: Record<string, unknown>;
jest.mock('@/utils/next-helpers', () => ({ getCookiesFromHeaders: async () => mockCookies }));

const mockGetMember = jest.fn();
const mockGetTeam = jest.fn();
const mockGetAllTeams = jest.fn();
const mockGetTeamUid = jest.fn();
jest.mock('@/services/members.service', () => ({
  getMember: () => mockGetMember(),
  getMembers: async () => ({ data: { formattedData: [] } }),
}));
jest.mock('@/services/teams.service', () => ({
  getTeam: () => mockGetTeam(),
  getAllTeams: () => mockGetAllTeams(),
  getTeamUIDByAirtableId: () => mockGetTeamUid(),
}));
jest.mock('@/services/common.service', () => ({ getFocusAreas: async () => ({ data: [] }) }));
jest.mock('@/services/team-news/team-news.service', () => ({ fetchTeamNewsByTeam: async () => null }));
jest.mock('@/services/follow/follow.service', () => ({ getTeamFollowers: async () => null }));
jest.mock('@/app/actions/jobs.actions', () => ({ getJobsList: async () => ({ isError: true }) }));

import MemberPage from '@/app/members/[id]/page';
import TeamPage from '@/app/teams/[id]/page';

const SIGNED_OUT = { userInfo: {}, isLoggedIn: '', authToken: '' };
const SIGNED_IN = { userInfo: { uid: 'viewer' }, isLoggedIn: true, authToken: 'token' };
const ITEM = { uid: 'x', name: 'X', image: null, subtitle: 'Storage' };
const NEVER = Infinity;

const after = <T,>(ms: number, value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), ms));
const member = () => ({ data: { formattedData: { name: 'Ada' } } });
const team = () => ({
  data: { formatedData: { id: 'team-1', name: 'Lighthouse', maintainingProjects: [], contributingProjects: [] } },
});

const mockFetch = jest.fn();
let suggestionsSignal: AbortSignal | undefined;
/** As the real fetch does: the answer after `ms`, or a rejection the moment the signal aborts. */
const suggestionsAfter = (ms: number) =>
  mockFetch.mockImplementation((_url: string, init: RequestInit) => {
    suggestionsSignal = init.signal ?? undefined;
    return new Promise((resolve, reject) => {
      const answer = () => resolve({ ok: true, json: async () => ({ items: [ITEM] }) });
      const timer = ms === NEVER ? undefined : setTimeout(answer, ms);
      init.signal?.addEventListener('abort', () => {
        clearTimeout(timer);
        reject(init.signal?.reason);
      });
    });
  });

/** The uids on the card, wherever the page hands them over. */
function suggested(node: ReactNode): string[] {
  if (Array.isArray(node)) return node.flatMap(suggested);
  if (!isValidElement(node)) return [];
  const props = (node as ReactElement<any>).props;
  const items = props.suggestedMembers ?? props.suggestedTeams ?? [];
  return [...items.map((item: { uid: string }) => item.uid), ...suggested(props.children)];
}

type Page = (props: unknown) => Promise<ReactNode>;
const STEP = 10;
/** The reads fail at 300 ms; giving up on the suggestions may take a turn of the event loop, which is one step here. */
const NO_WAIT = 300 + STEP;

/** Runs the page to its end and says when it was ready, on the fake clock, to the nearest 10 ms. */
async function open(Page: Page, id = 'uid-1') {
  let end: { page?: ReactNode; error?: unknown } | undefined;
  void Page({ params: Promise.resolve({ id }), searchParams: Promise.resolve({}) }).then(
    (page) => (end = { page }),
    (error) => (end = { error }),
  );
  await jest.advanceTimersByTimeAsync(0);
  let ms = 0;
  for (; !end && ms < 20_000; ms += STEP) await jest.advanceTimersByTimeAsync(STEP);
  return { ms, card: suggested(end?.page), finished: !!end, error: end?.error };
}

const unhandled = jest.fn();

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  // Jest can't fake the clock behind `AbortSignal.timeout`: a page using it would look as if it had no limit at all.
  jest.spyOn(AbortSignal, 'timeout').mockImplementation((ms) => {
    const controller = new AbortController();
    setTimeout(() => controller.abort(), ms);
    return controller.signal;
  });
  process.on('unhandledRejection', unhandled);
  unhandled.mockClear();
  mockFetch.mockReset();
  global.fetch = mockFetch;
  suggestionsSignal = undefined;
  mockGetAllTeams.mockImplementation(async () => ({ data: { formattedData: [] } }));
});

afterEach(async () => {
  // No timer outlives the page, and no promise it left behind rejects.
  const timersLeft = jest.getTimerCount();
  jest.useRealTimers();
  await new Promise((resolve) => setTimeout(resolve, 5));
  process.off('unhandledRejection', unhandled);
  jest.restoreAllMocks();
  expect(unhandled).not.toHaveBeenCalled();
  expect(timersLeft).toBe(0);
});

/** The page's own reads take `ms`; then they answer `value`, or throw it when it is an Error. */
type Others = (ms: number, value?: unknown) => void;
const othersOf =
  (mock: jest.Mock, good: () => unknown): Others =>
  (ms, value) =>
    mock.mockImplementation(async () => {
      const result = await after(ms, value ?? good());
      if (result instanceof Error) throw result;
      return result;
    });

describe.each<[string, Page, Record<string, unknown>, Others]>([
  ['the member page, signed out', MemberPage as Page, SIGNED_OUT, othersOf(mockGetMember, member)],
  ['the team page, signed out', TeamPage as Page, SIGNED_OUT, othersOf(mockGetTeam, team)],
  ['the team page, signed in', TeamPage as Page, SIGNED_IN, othersOf(mockGetTeam, team)],
])('%s', (_name, Page, cookies, othersAfter) => {
  beforeEach(() => {
    mockCookies = cookies;
  });

  it('busy servers: suggestions that arrive while the other reads run are shown, and cost the page nothing', async () => {
    othersAfter(3000);
    suggestionsAfter(2500);

    expect(await open(Page)).toMatchObject({ ms: 3000, card: ['x'] });
  });

  it('busy servers: suggestions up to 1.5 s later than the other reads are shown', async () => {
    othersAfter(3000);
    suggestionsAfter(4400);

    expect(await open(Page)).toMatchObject({ ms: 4400, card: ['x'] });
  });

  it('suggestions that hang cost 1.5 s after the other reads, then the card, and the request is dropped', async () => {
    othersAfter(200);
    suggestionsAfter(NEVER);

    const { ms, card, finished } = await open(Page);

    expect({ card, finished }).toEqual({ card: [], finished: true });
    expect(ms).toBeGreaterThanOrEqual(1700);
    expect(ms).toBeLessThanOrEqual(1750);
    expect(suggestionsSignal?.aborted).toBe(true);
  });

  it('8 seconds in all, also when the other reads have only just finished', async () => {
    othersAfter(7500);
    suggestionsAfter(8400);

    const { ms, card } = await open(Page);

    expect(card).toEqual([]);
    expect(ms).toBeGreaterThanOrEqual(8000);
    expect(ms).toBeLessThanOrEqual(8050);
    expect(suggestionsSignal?.aborted).toBe(true);
  });

  it('suggestions that came in time stay, however slow the other reads are', async () => {
    othersAfter(9000);
    suggestionsAfter(2000);

    expect(await open(Page)).toMatchObject({ ms: 9000, card: ['x'] });
  });

  it.each([
    ['answer an error', { error: { status: 500 } }],
    ['throw', new Error('offline')],
  ])('when the other reads %s, the page does not wait for suggestions and drops the request', async (_how, value) => {
    othersAfter(300, value);
    suggestionsAfter(NEVER);

    const { ms, card, finished } = await open(Page);

    expect({ card, finished }).toEqual({ card: [], finished: true });
    expect(ms).toBeLessThanOrEqual(NO_WAIT);
    expect(suggestionsSignal?.aborted).toBe(true);
  });
});

describe('the team page', () => {
  it.each([404, 403])('a team that answers %s does not wait for suggestions', async (status) => {
    mockCookies = SIGNED_OUT;
    othersOf(mockGetTeam, team)(300, { error: { status } });
    suggestionsAfter(NEVER);

    expect(await open(TeamPage as Page)).toMatchObject({ ms: 300, card: [] });
    expect(suggestionsSignal?.aborted).toBe(true);
  });

  it('signed in: the viewer’s own teams, read after the rest, count as one of the other reads', async () => {
    mockCookies = SIGNED_IN;
    othersOf(mockGetTeam, team)(1000);
    othersOf(mockGetAllTeams, () => ({ data: { formattedData: [] } }))(2000);
    suggestionsAfter(4400);

    expect(await open(TeamPage as Page)).toMatchObject({ ms: 4400, card: ['x'] });
  });

  it('an old Airtable id, which redirects, asks for no suggestions', async () => {
    mockCookies = SIGNED_OUT;
    mockGetTeamUid.mockResolvedValue([{ uid: 'team-1' }]);

    await open(TeamPage as Page, 'rec0123456789ABCD');

    expect(mockGetTeamUid).toHaveBeenCalled();
    expect(mockFetch).not.toHaveBeenCalled();
  });
});

describe('the member page, signed out, when the server cannot read the member: the browser loads the profile', () => {
  beforeEach(() => {
    mockCookies = SIGNED_OUT;
    othersOf(mockGetMember, member)(300, { error: { status: 500 } });
  });

  it('suggestions that are already there are kept for it', async () => {
    suggestionsAfter(10);

    expect(await open(MemberPage as Page)).toMatchObject({ ms: 300, card: ['x'] });
  });

  it.each([
    ['hang', NEVER],
    ['come a moment later', 400],
  ])('suggestions that %s are not waited for', async (_how, answerAt) => {
    suggestionsAfter(answerAt);

    const { ms, card, finished } = await open(MemberPage as Page);

    expect({ card, finished }).toEqual({ card: [], finished: true });
    expect(ms).toBeLessThanOrEqual(NO_WAIT);
    expect(suggestionsSignal?.aborted).toBe(true);
  });
});

describe('the member page, signed in: suggestions are its only server read', () => {
  beforeEach(() => {
    mockCookies = SIGNED_IN;
  });

  it('shows suggestions that come within 1.5 s', async () => {
    suggestionsAfter(1400);

    expect(await open(MemberPage as Page)).toMatchObject({ ms: 1400, card: ['x'] });
  });

  it('is ready after 1.5 s without them', async () => {
    suggestionsAfter(NEVER);

    const { ms, card } = await open(MemberPage as Page);

    expect(card).toEqual([]);
    expect(ms).toBeGreaterThanOrEqual(1500);
    expect(ms).toBeLessThanOrEqual(1550);
    expect(suggestionsSignal?.aborted).toBe(true);
  });
});
