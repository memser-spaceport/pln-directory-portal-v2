/**
 * @jest-environment node
 */
/**
 * LAB-2922: a team or project profile answers "not found" only when the API says the id is unknown. Any other failure
 * (an outage, a thrown fetch) keeps the error page, so Google retries instead of dropping a live profile.
 *
 * The route layouts make the check: the pages render inside `loading.tsx`'s boundary, after the 200 has been streamed,
 * so only a layout's `notFound()` becomes a real 404 status. The pages keep their own check for the not-found UI.
 */
const mockNotFound = jest.fn(() => {
  throw new Error('NEXT_NOT_FOUND');
});
const mockPermanentRedirect = jest.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT ${url}`);
});
jest.mock('next/navigation', () => ({
  notFound: () => mockNotFound(),
  permanentRedirect: (url: string) => mockPermanentRedirect(url),
  redirect: jest.fn(),
  RedirectType: { replace: 'replace' },
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), refresh: jest.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

const mockCookies = jest.fn();
const LOGGED_OUT = { userInfo: {}, isLoggedIn: false, authToken: '' };
jest.mock('@/utils/next-helpers', () => ({
  getCookiesFromHeaders: async () => mockCookies(),
}));

const mockGetTeam = jest.fn();
const mockGetTeamUIDByAirtableId = jest.fn();
jest.mock('@/services/teams.service', () => ({
  getTeam: (...args: unknown[]) => mockGetTeam(...args),
  getAllTeams: jest.fn().mockResolvedValue({ data: { formattedData: [] } }),
  getTeamUIDByAirtableId: (...args: unknown[]) => mockGetTeamUIDByAirtableId(...args),
}));
const mockGetProject = jest.fn();
jest.mock('@/services/projects.service', () => ({
  getProject: (...args: unknown[]) => mockGetProject(...args),
}));
jest.mock('@/services/members.service', () => ({
  getMembers: jest.fn().mockResolvedValue({ data: { formattedData: [] } }),
}));
jest.mock('@/services/common.service', () => ({ getFocusAreas: jest.fn().mockResolvedValue({ data: [] }) }));
jest.mock('@/services/team-news/team-news.service', () => ({ fetchTeamNewsByTeam: jest.fn().mockResolvedValue(null) }));
jest.mock('@/services/follow/follow.service', () => ({ getTeamFollowers: jest.fn().mockResolvedValue(null) }));
jest.mock('@/app/actions/jobs.actions', () => ({ getJobsList: jest.fn().mockResolvedValue({ isError: true }) }));
// The team page's Events section (LAB-3219) imports the event drawer, which pulls in `react-calendar` (ESM).
jest.mock('@/components/page/events/EventDrawer', () => ({ EventDrawer: () => null, eventGoingToastText: () => '' }));

import ErrorPage from '@/components/core/error';
import TeamPage, { generateMetadata as teamMetadata } from '@/app/teams/[id]/page';
import TeamLayout from '@/app/teams/[id]/layout';
import ProjectPage, { generateMetadata as projectMetadata } from '@/app/projects/[id]/page';
import ProjectLayout from '@/app/projects/[id]/layout';

const props = { params: Promise.resolve({ id: 'doesnotexist' }), searchParams: Promise.resolve({}) };
const layoutProps = { params: Promise.resolve({ id: 'doesnotexist' }), children: 'profile' };
const parent = Promise.resolve({ openGraph: { images: [] } }) as never;

type AsyncComponent = (p: unknown) => Promise<unknown>;

beforeEach(() => {
  mockCookies.mockReset();
  mockCookies.mockReturnValue(LOGGED_OUT);
  mockNotFound.mockClear();
  mockGetTeam.mockReset();
  mockGetProject.mockReset();
});

describe.each([
  ['team', TeamPage as AsyncComponent, TeamLayout as AsyncComponent, teamMetadata, mockGetTeam],
  ['project', ProjectPage as AsyncComponent, ProjectLayout as AsyncComponent, projectMetadata, mockGetProject],
])('%s profile', (_name, Page, Layout, metadata, lookup) => {
  it('answers not found from the layout and the page when the API says 404', async () => {
    lookup.mockResolvedValue({ error: { status: 404, statusText: 'Not Found' } });

    await expect(Layout(layoutProps)).rejects.toThrow('NEXT_NOT_FOUND');
    await expect(Page(props)).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('keeps the error page for an outage', async () => {
    lookup.mockResolvedValue({ error: { status: 503, statusText: 'Service Unavailable' } });

    await expect(Layout(layoutProps)).resolves.toBe('profile');
    expect(((await Page(props)) as { type: unknown }).type).toBe(ErrorPage);
    // The error page answers 200, so it must not be indexed as the profile (LAB-3087).
    await expect(metadata(props, parent)).resolves.toMatchObject({
      title: 'Protocol Labs Directory',
      robots: { index: false, follow: true },
    });
    expect(mockNotFound).not.toHaveBeenCalled();
  });

  it('keeps the error page when the lookup throws', async () => {
    lookup.mockRejectedValue(new TypeError('fetch failed'));

    expect(((await Page(props)) as { type: unknown }).type).toBe(ErrorPage);
    expect(mockNotFound).not.toHaveBeenCalled();
  });
});

/* LAB-3087: the API refuses an `L0` team (soft-deleted, or no member has ever logged in) to a logged-out visitor with
   `403 "Team is inactive"`. That rendered the error page at 200 for 931 sitemap URLs: a "soft 404". */
describe('a team hidden from the public (LAB-3087)', () => {
  const inactive = { error: { status: 403, statusText: 'Forbidden', message: 'Team is inactive' } };

  it('answers not found to a logged-out visitor, from the layout and the page', async () => {
    mockGetTeam.mockResolvedValue(inactive);

    await expect((TeamLayout as AsyncComponent)(layoutProps)).rejects.toThrow('NEXT_NOT_FOUND');
    await expect((TeamPage as AsyncComponent)(props)).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('lets a logged-in viewer through the layout, whose lookup sends no token', async () => {
    mockCookies.mockReturnValue({ userInfo: { uid: 'm1' }, isLoggedIn: true, authToken: 'token' });
    mockGetTeam.mockResolvedValue(inactive);

    await expect((TeamLayout as AsyncComponent)(layoutProps)).resolves.toBe('profile');
    expect(mockNotFound).not.toHaveBeenCalled();
  });

  /* Logged in, the API refuses a hidden team to anyone but its leads and admins with a different 403. That rendered
     "Oh snap" on the feature env; the page asks with the viewer's token, so any 403 there means "not for you". */
  it('answers not found to a logged-in viewer the API refuses, whatever the 403 says', async () => {
    mockCookies.mockReturnValue({ userInfo: { uid: 'm1' }, isLoggedIn: true, authToken: 'token' });
    mockGetTeam.mockResolvedValue({
      error: {
        status: 403,
        statusText: 'Forbidden',
        message: 'Requestor does not have permission to update this team',
      },
    });

    await expect((TeamLayout as AsyncComponent)(layoutProps)).resolves.toBe('profile');
    await expect((TeamPage as AsyncComponent)(props)).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('keeps the layout to the logged-out "Team is inactive" answer: its lookup sends no token', async () => {
    mockGetTeam.mockResolvedValue({ error: { status: 403, statusText: 'Forbidden', message: 'Forbidden resource' } });

    await expect((TeamLayout as AsyncComponent)(layoutProps)).resolves.toBe('profile');
  });
});

/* LAB-3393: a deleted or closed team (status INACTIVE) answers 404 to everyone but a directory admin. The layout's
   lookup sends no token, so it used to send admins to "not found" too. A logged-in viewer's 404 is asked again with
   their token. */
describe('an INACTIVE team (LAB-3393)', () => {
  const missing = { error: { status: 404, statusText: 'Not Found' } };
  const LOGGED_IN = { userInfo: { uid: 'admin' }, isLoggedIn: true, authToken: 'token' };

  it('lets an admin through the layout when the API answers their token with the team', async () => {
    mockCookies.mockReturnValue(LOGGED_IN);
    mockGetTeam.mockImplementation((_id: string, _opts: unknown, token?: string) =>
      Promise.resolve(token ? { data: { uid: 'doesnotexist' } } : missing),
    );

    await expect((TeamLayout as AsyncComponent)(layoutProps)).resolves.toBe('profile');
    expect(mockGetTeam).toHaveBeenLastCalledWith('doesnotexist', {}, 'token');
    expect(mockNotFound).not.toHaveBeenCalled();
  });

  it('answers not found to a logged-in member the API still answers 404', async () => {
    mockCookies.mockReturnValue(LOGGED_IN);
    mockGetTeam.mockResolvedValue(missing);

    await expect((TeamLayout as AsyncComponent)(layoutProps)).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('asks only once for a logged-out visitor', async () => {
    mockGetTeam.mockResolvedValue(missing);

    await expect((TeamLayout as AsyncComponent)(layoutProps)).rejects.toThrow('NEXT_NOT_FOUND');
    expect(mockGetTeam).toHaveBeenCalledTimes(1);
  });
});

describe('an old Airtable team id (LAB-2924)', () => {
  const airtableProps = { ...layoutProps, params: Promise.resolve({ id: 'recAbCdEfGhIjKlMn' }) };

  beforeEach(() => {
    mockPermanentRedirect.mockClear();
    mockGetTeamUIDByAirtableId.mockReset();
  });

  it("redirects permanently to the team's uid, from the layout, so the response is a real redirect", async () => {
    // What the API answers today, and the bare array the page's older branch expected.
    mockGetTeamUIDByAirtableId.mockResolvedValue({ count: 1, teams: [{ uid: 'team-uid' }] });
    await expect((TeamLayout as AsyncComponent)(airtableProps)).rejects.toThrow('NEXT_REDIRECT /teams/team-uid');

    mockGetTeamUIDByAirtableId.mockResolvedValue([{ uid: 'team-uid' }]);
    await expect((TeamLayout as AsyncComponent)(airtableProps)).rejects.toThrow('NEXT_REDIRECT /teams/team-uid');
    expect(mockNotFound).not.toHaveBeenCalled();
  });

  /* An id the API knows no team for, such as one Search Console reported (recWJ7gY2ZHGwXTzP), answered 200 with an
     error page: a "soft 404" (LAB-2924). It is a real 404 now. */
  it('answers not found when the lookup succeeds and finds no team', async () => {
    mockGetTeamUIDByAirtableId.mockResolvedValue({ count: 0, teams: [] });
    await expect((TeamLayout as AsyncComponent)(airtableProps)).rejects.toThrow('NEXT_NOT_FOUND');

    mockNotFound.mockClear();
    mockGetTeamUIDByAirtableId.mockResolvedValue([]);
    await expect((TeamLayout as AsyncComponent)(airtableProps)).rejects.toThrow('NEXT_NOT_FOUND');
    expect(mockPermanentRedirect).not.toHaveBeenCalled();
  });

  it('falls through to the page when the lookup fails, and never answers not found', async () => {
    mockGetTeam.mockResolvedValue({ error: { status: 404, statusText: 'Not Found' } });

    mockGetTeamUIDByAirtableId.mockResolvedValue({ error: { statusText: 'Service Unavailable' } });
    await expect((TeamLayout as AsyncComponent)(airtableProps)).resolves.toBe('profile');

    mockGetTeamUIDByAirtableId.mockRejectedValue(new TypeError('fetch failed'));
    await expect((TeamLayout as AsyncComponent)(airtableProps)).resolves.toBe('profile');

    expect(mockPermanentRedirect).not.toHaveBeenCalled();
    expect(mockNotFound).not.toHaveBeenCalled();
  });
});
