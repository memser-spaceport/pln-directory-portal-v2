/**
 * @jest-environment node
 *
 * LAB-2888: the board's server page fetches page 1 for the URL's filters the way the browser does, so the
 * server HTML carries the list and a link to every role. Node: a server component, and jsdom has no
 * `AbortSignal.timeout`.
 */
const mockGetJobsList = jest.fn();
jest.mock('@/app/actions/jobs.actions', () => ({ getJobsList: (...args: unknown[]) => mockGetJobsList(...args) }));
let mockSession: object = {};
jest.mock('@/utils/next-helpers', () => ({ getCookiesFromHeaders: async () => mockSession }));
let mockHeaders: Record<string, string> = {};
jest.mock('next/headers', () => ({ headers: async () => new Headers(mockHeaders) }));
jest.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(`redirect ${path}`);
  },
}));
jest.mock('@/services/jobs/constants', () => ({
  ...jest.requireActual('@/services/jobs/constants'),
  SHOW_JOB_BOARD_APPLY: true,
}));
const mockJobsContent = jest.fn((_props: unknown) => null);
jest.mock('@/app/jobs/(jobs-page)/@content/JobsContent', () => ({
  __esModule: true,
  default: (props: unknown) => mockJobsContent(props),
}));
jest.mock('@/services/jobs/getJobByUid', () => ({ getJobByUid: jest.fn() }));

import Page, { generateMetadata } from '@/app/jobs/(jobs-page)/@content/page';
import { metadata as layoutMetadata } from '@/app/jobs/(jobs-page)/layout';
import { getJobByUid } from '@/services/jobs/getJobByUid';

const LIST = { page: 1, limit: 50, total: 1, totalGroups: 1, totalRoles: 3, groups: [] };

const renderPage = async (searchParams: Record<string, string | string[]>) => {
  const element = await Page({ searchParams: Promise.resolve(searchParams) });
  return (element as { props: Record<string, unknown> }).props;
};

beforeEach(() => {
  mockGetJobsList.mockReset();
  mockSession = { userInfo: { uid: 'u1' }, isLoggedIn: true, authToken: 'token-1' };
  mockHeaders = {};
});

it('fetches page 1 with the viewer token and the API mapping, keyed like the browser', async () => {
  mockGetJobsList.mockResolvedValue({ data: LIST });

  const props = await renderPage({ roleCategory: 'Engineering|Design', workplaceType: 'remote', utm_source: 'x' });

  const [query, token] = mockGetJobsList.mock.calls[0];
  const api = new URLSearchParams(query);
  expect(api.getAll('roleCategory')).toEqual(['Engineering', 'Design']);
  expect(api.getAll('workMode')).toEqual(['remote', 'distributed']);
  expect(api.get('page')).toBe('1');
  expect(api.has('utm_source')).toBe(false);
  expect(token).toBe('token-1');
  // Bounded: a slow backend leaves the list to the browser instead of making a slow page.
  expect(mockGetJobsList.mock.calls[0][2]).toBeInstanceOf(AbortSignal);
  expect(props.serverPage).toEqual({
    key: 'roleCategory=Engineering&roleCategory=Design&workplaceType=remote',
    page: LIST,
  });
});

/* The hydrating render can't see the session either, so both leave the saved scope out and agree. */
it('leaves the saved scope out even for a signed-in viewer', async () => {
  mockGetJobsList.mockResolvedValue({ data: LIST });

  const props = await renderPage({ saved: 'true', q: 'rust' });

  expect(new URLSearchParams(mockGetJobsList.mock.calls[0][0]).has('saved')).toBe(false);
  expect((props.serverPage as { key: string }).key).toBe('q=rust');
});

it('passes nothing when the fetch fails, so the board loads in the browser as before', async () => {
  mockGetJobsList.mockResolvedValue({ isError: true, status: 500 });

  const props = await renderPage({});

  expect(props.serverPage).toBeUndefined();
  expect(props.isLoggedIn).toBe(true);
});

/* LAB-3835: the browser learned the member's job alert and banner after the first paint, and the list moved. */
describe('a page load for a signed-in member', () => {
  const ALERT = { roleCategory: ['Engineering'], seniority: ['Senior (L4)'], focus: [], location: [], workMode: [] };
  const LANDING = '/jobs?roleCategory=Engineering&seniority=Senior+%28L4%29';
  type Answer = { status?: number; body?: unknown; never?: boolean; offline?: boolean };
  /** By token, as the API answers: `listed` is a Job Aspirant with an alert and a CV, `member` has neither. */
  let api: Record<string, Record<string, Answer>>;
  let asked: { path: string; token: string | null; cache?: string }[];
  const realFetch = global.fetch;

  const member = (extra: object) => ({
    uid: 'u',
    name: 'Ada Example',
    role: 'Engineer',
    teamMemberRoles: [],
    skills: [],
    projectContributions: [],
    memberRoles: [],
    jobSearchStatus: 'actively-looking',
    ...extra,
  });

  beforeEach(() => {
    mockHeaders = { 'sec-fetch-dest': 'document' };
    mockGetJobsList.mockResolvedValue({ data: LIST });
    asked = [];
    api = {
      listed: {
        'job-alerts': { body: { items: [{ uid: 'a1', name: 'Mine', filterState: ALERT }], total: 1 } },
        'members/u-listed': {
          body: member({ memberState: 'PENDING', policies: [{ code: 'job_aspirant' }] }),
        },
        'members/u-listed/experiences': { body: [{ uid: 'x1' }] },
        'members/u-listed/cv-imports/latest': { body: { file: { name: 'cv.pdf' } } },
      },
      member: {
        'job-alerts': { body: { items: [], total: 0 } },
        'members/u-member': {
          body: member({ memberState: 'APPROVED', accessLevel: 'L4', policies: [], jobSearchStatus: null }),
        },
      },
    };
    global.fetch = jest.fn(async (url: string, init: RequestInit) => {
      const token = new Headers(init.headers).get('authorization')?.replace('Bearer ', '') ?? null;
      const path = new URL(url, 'http://api.test').pathname.replace(/^.*\/v1\//, '');
      asked.push({ path, token, cache: init.cache });
      const answer = api[token ?? '']?.[path] ?? { status: 401 };
      if (answer.never) return new Promise<Response>(() => {});
      if (answer.offline) throw new TypeError('fetch failed');
      return new Response(JSON.stringify(answer.body ?? {}), { status: answer.status ?? 200 });
    }) as never;
  });
  afterEach(() => {
    global.fetch = realFetch;
  });

  const signIn = (who: 'listed' | 'member') => {
    mockSession = { userInfo: { uid: `u-${who}` }, isLoggedIn: true, authToken: who };
  };

  it('opens the board with the filters of the job alert', async () => {
    signIn('listed');
    await expect(renderPage({})).rejects.toThrow(`redirect ${LANDING}`);
    await expect(renderPage({ utm_source: 'digest', ref: 'c1' })).rejects.toThrow(
      `redirect ${LANDING}&utm_source=digest&ref=c1`,
    );
  });

  it.each<Record<string, string>>([
    { roleCategory: 'Design' },
    { job: 'role-1' },
    { saved: 'true' },
    { applyTo: 'role-1' },
    { sort: 'oldest' },
  ])('leaves an address that asks for something else alone: %j', async (params) => {
    signIn('listed');
    expect((await renderPage(params)).serverAlerts).toMatchObject({ items: [{ uid: 'a1' }] });
  });

  // Each filter change, Clear too, fetches this page. A redirect there would put the cleared filters back.
  it('reads nothing about the member for a move inside the app', async () => {
    signIn('listed');
    mockHeaders = { 'sec-fetch-dest': 'empty' };
    const props = await renderPage({});
    expect(props).toMatchObject({ serverPage: { page: LIST } });
    expect(props.serverAlerts).toBeUndefined();
    expect(asked).toEqual([]);
  });

  it('reads nothing about anyone for a signed-out visitor', async () => {
    mockSession = { userInfo: '', isLoggedIn: false, authToken: '' };
    expect(await renderPage({})).toMatchObject({ isLoggedIn: false, serverPage: { page: LIST } });
    expect(asked).toEqual([]);
  });

  it('knows the banner of each viewer, and never shows one the answer of another', async () => {
    const filtered = { roleCategory: 'Engineering' };
    signIn('listed');
    const first = await renderPage(filtered);
    signIn('member');
    const second = await renderPage(filtered);
    signIn('listed');
    const third = await renderPage(filtered);

    expect(first.serverViewer).toMatchObject({
      viewer: 'profile-ready',
      jobAspirant: true,
      candidate: { name: 'Ada Example' },
      hasCv: true,
    });
    expect(second.serverViewer).toMatchObject({ viewer: 'profile-incomplete', jobAspirant: false, candidate: null });
    expect(second.serverAlerts).toEqual({ items: [], total: 0 });
    expect(third).toEqual(first);
    expect(asked.every(({ cache }) => cache === 'no-store')).toBe(true);
    expect(asked.filter(({ token }) => token === 'member').map(({ path }) => path)).toEqual(
      expect.not.arrayContaining([expect.stringContaining('u-listed')]),
    );
  });

  it('says nothing it could not read, so the browser finds out as before', async () => {
    signIn('listed');
    api.listed['job-alerts'] = { status: 500 };
    api.listed['members/u-listed/cv-imports/latest'] = { status: 500 };
    const props = await renderPage({});
    expect(props).toMatchObject({ serverPage: { page: LIST } });
    expect(props.serverAlerts).toBeUndefined();
    expect(props.serverViewer).toBeUndefined();
  });

  it('shows the list when the API cannot be reached for the member', async () => {
    signIn('listed');
    api.listed['job-alerts'] = { offline: true };
    api.listed['members/u-listed'] = { status: 500 };
    const props = await renderPage({});
    expect(props).toMatchObject({ serverPage: { page: LIST } });
    expect(props.serverViewer).toBeUndefined();
  });

  // It would send the page to itself for ever.
  it('stays on the board for an alert without filters', async () => {
    signIn('listed');
    const filterState = { roleCategory: [], seniority: [], focus: [], location: [], workMode: [] };
    api.listed['job-alerts'] = { body: { items: [{ uid: 'a1', name: 'All', filterState }], total: 1 } };
    expect(await renderPage({})).toMatchObject({ serverPage: { page: LIST } });
  });

  it.each([
    ['no filters', undefined, undefined],
    ['some lists', { roleCategory: ['Engineering'], focus: null }, '/jobs?roleCategory=Engineering'],
  ])('shows the page for an alert that came with %s', async (_, filterState, landing) => {
    signIn('listed');
    api.listed['job-alerts'] = { body: { items: [{ uid: 'a1', name: 'Mine', filterState }], total: 1 } };
    const page = renderPage({});
    if (landing) await expect(page).rejects.toThrow(`redirect ${landing}`);
    else expect(await page).toMatchObject({ serverPage: { page: LIST } });
    // On an address of its own the page renders with the alert, so every list must be there.
    const props = await renderPage({ roleCategory: 'Design' });
    expect(props.serverAlerts).toMatchObject({
      items: [
        {
          filterState: {
            roleCategory: filterState?.roleCategory ?? [],
            seniority: [],
            focus: [],
            location: [],
            workMode: [],
          },
        },
      ],
    });
  });

  // The redirect throws this answer away, and the next page asks again.
  it('reads nothing about the member but the alert before it sends them on', async () => {
    signIn('listed');
    await expect(renderPage({})).rejects.toThrow('redirect');
    expect(asked.map(({ path }) => path)).toEqual(['job-alerts']);
  });

  it('takes "no CV stored" for an answer', async () => {
    signIn('listed');
    api.listed['members/u-listed/cv-imports/latest'] = { status: 404 };
    expect((await renderPage({ roleCategory: 'Design' })).serverViewer).toMatchObject({ hasCv: false });
  });

  it('does not wait longer than 1.5 s for a slow answer', async () => {
    signIn('listed');
    api.listed['job-alerts'] = { never: true };
    api.listed['members/u-listed'] = { never: true };
    const started = Date.now();
    // Both reads share the 1.5 s, also when one waits for the other.
    expect((await renderPage({})).serverViewer).toBeUndefined();
    expect(Date.now() - started).toBeLessThan(2_500);
  });
});

/* LAB-2889: the board and its ?job= link preview name "Protocol Labs Jobs". */
describe('titles', () => {
  it('titles the board "Protocol Labs Jobs | LabOS"', async () => {
    expect(layoutMetadata.title).toBe('Protocol Labs Jobs | LabOS');
    expect(await generateMetadata({ searchParams: Promise.resolve({}) })).toMatchObject({
      title: 'Protocol Labs Jobs | LabOS',
    });
  });

  it('titles a ?job= link preview like the role page it points at', async () => {
    (getJobByUid as jest.Mock).mockResolvedValue({
      role: {
        uid: 'role-1',
        roleTitle: 'Rust Engineer',
        location: ['Berlin'],
        descriptionHtml: '',
        postedDate: '2026-10-01',
      },
      team: { uid: 'team-1', name: 'PL Neuro' },
    });

    const metadata = await generateMetadata({ searchParams: Promise.resolve({ job: 'role-1' }) });

    expect(metadata.title).toBe('Rust Engineer at PL Neuro (Berlin) | Protocol Labs Jobs');
  });
});
