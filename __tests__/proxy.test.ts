/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';

import { proxy } from '@/proxy';
import { checkIsValidToken, renewAccessToken } from '@/services/auth.service';
import { calculateExpiry } from '@/utils/auth.utils';
import { decodeToken } from '@/utils/decodeToken';

jest.mock('@/services/auth.service', () => ({
  checkIsValidToken: jest.fn(),
  renewAccessToken: jest.fn(),
  isTransientRefreshFailure: (result: { transient?: boolean; status?: number } | null | undefined) =>
    Boolean(result?.transient) || (result?.status ?? 0) === 429 || (result?.status ?? 0) >= 500,
}));

jest.mock('@/utils/auth.utils', () => ({
  calculateExpiry: jest.fn(),
}));
jest.mock('@/utils/decodeToken', () => ({ decodeToken: jest.fn() }));

const mockedCheck = checkIsValidToken as jest.Mock;
const mockedRenew = renewAccessToken as jest.Mock;
const mockedExpiry = calculateExpiry as jest.Mock;
const mockedDecode = decodeToken as jest.Mock;

const ORIGIN = 'https://os.pl.xyz';
const TOKEN_RESPONSE_HEADERS = ['authToken', 'refreshToken', 'userInfo'] as const;

const SESSION = {
  authToken: JSON.stringify('access.jwt'),
  refreshToken: JSON.stringify('refresh.jwt'),
  userInfo: JSON.stringify({ uid: 'm-1', name: 'Ada' }),
};

const SPOOFED_AUTH_HEADERS = {
  isLoggedIn: 'true',
  authToken: JSON.stringify('spoofed-access'),
  refreshToken: JSON.stringify('spoofed-refresh'),
  userInfo: encodeURIComponent(JSON.stringify({ uid: 'spoof' })),
};

function request(path: string, cookies: Record<string, string> = {}, headers: Record<string, string> = {}) {
  const cookie = Object.entries(cookies)
    .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
    .join('; ');
  return new NextRequest(`${ORIGIN}${path}`, {
    headers: { ...(cookie ? { cookie } : {}), ...headers },
  });
}

function forwarded(res: Response, name: string) {
  return res.headers.get(`x-middleware-request-${name.toLowerCase()}`);
}

function expectNoTokenResponseHeaders(res: Response) {
  for (const name of TOKEN_RESPONSE_HEADERS) {
    expect(res.headers.get(name)).toBeNull();
  }
}

async function run(path: string) {
  const res = await proxy(new NextRequest(`${ORIGIN}${path}`));
  const location = res?.headers.get('location');
  return { status: res?.status, location: location ? new URL(location) : null };
}

describe('proxy: legacy AI App ?path= deep links', () => {
  it('redirects /pl-infra-os?path= to the segment URL', async () => {
    const { status, location } = await run('/pl-infra-os?path=%2Fflywheels');

    expect(status).toBe(308);
    expect(location?.pathname).toBe('/pl-infra-os/flywheels');
    expect(location?.search).toBe('');
  });

  it('redirects an app detail link and keeps the other params', async () => {
    const { status, location } = await run('/pl-infra/ai-apps/app-1?path=%2Freports%2F42&settings=deployment');

    expect(status).toBe(308);
    expect(location?.pathname).toBe('/pl-infra/ai-apps/app-1/reports/42');
    expect(location?.search).toBe('?settings=deployment');
  });

  it('keeps only the pathname of the legacy value', async () => {
    const { location } = await run('/pl-infra-os?path=%2Freports%3Ftab%3Dx%23f');

    expect(location?.pathname).toBe('/pl-infra-os/reports');
    expect(location?.search).toBe('');
    expect(location?.hash).toBe('');
  });

  it('drops a trailing slash so the redirect is a single hop', async () => {
    const { location } = await run('/pl-infra-os?path=%2Fflywheels%2F');

    expect(location?.pathname).toBe('/pl-infra-os/flywheels');
  });

  it.each(['//evil.com/x', 'https://evil.com', '/\\evil.com', 'javascript:alert(1)', '/', ''])(
    'lands on the bare app route for a value that is not a same-origin path (%s)',
    async (path) => {
      const params = new URLSearchParams({ path, settings: 'deployment' });
      const { status, location } = await run(`/pl-infra-os?${params}`);

      expect(status).toBe(308);
      expect(location?.pathname).toBe('/pl-infra-os');
      expect(location?.search).toBe('?settings=deployment');
    },
  );

  it('sends a signed-out segment URL to login with the subpage in the backlink, without looping', async () => {
    const { status, location } = await run('/pl-infra-os/flywheels?settings=deployment');

    expect(status).toBe(307);
    expect(location?.pathname).toBe('/members');
    expect(location?.searchParams.get('backlink')).toBe('/pl-infra-os/flywheels?settings=deployment');
    expect(location?.hash).toBe('#login');
  });

  // LAB-3200: a published app's link must survive the login round trip, subpage and query included.
  it('sends a signed-out published-app link to login with the same URL as the backlink', async () => {
    const { status, location } = await run('/apps/cmplaybook1/reports/42?tab=weekly');

    expect(status).toBe(307);
    expect(location?.pathname).toBe('/members');
    expect(location?.searchParams.get('backlink')).toBe('/apps/cmplaybook1/reports/42?tab=weekly');
    expect(location?.hash).toBe('#login');
  });

  it('leaves ?path= alone outside the app detail routes', async () => {
    const { status, location } = await run('/pl-infra/ai-apps/app-1/prd?path=%2Fx');

    expect(status).toBe(307);
    expect(location?.pathname).toBe('/members');
  });
});

describe('proxy: events portal focusArea links', () => {
  it('sends focusArea to focus on /events/all, keeping the year and the UTM params', async () => {
    const { status, location } = await run(
      '/events/all?year=2026&focusArea=FA1&utm_source=plrd&utm_medium=referral&utm_campaign=fa1-digital-human-rights',
    );

    expect(status).toBe(307);
    expect(location?.pathname).toBe('/events/all');
    expect(location?.searchParams.get('focus')).toBe('FA1');
    expect(location?.searchParams.has('focusArea')).toBe(false);
    expect(location?.searchParams.get('year')).toBe('2026');
    expect(location?.searchParams.get('utm_source')).toBe('plrd');
    expect(location?.searchParams.get('utm_medium')).toBe('referral');
    expect(location?.searchParams.get('utm_campaign')).toBe('fa1-digital-human-rights');
  });

  it('leaves the new focus links alone', async () => {
    const { status, location } = await run('/events/all?focus=FA2');

    expect(status).toBe(200);
    expect(location).toBeNull();
  });

  it('leaves focusArea alone on other pages', async () => {
    const { location } = await run('/projects?focusArea=FA1');

    expect(location).toBeNull();
  });
});

describe('proxy: auth state stays off the page response', () => {
  const previousDomain = process.env.COOKIE_DOMAIN;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.COOKIE_DOMAIN = '.os.pl.xyz';
    mockedExpiry.mockImplementation((exp: number) => exp - Date.now() / 1000);
    mockedDecode.mockImplementation(() => ({ exp: Math.floor(Date.now() / 1000) + 3600 }));
  });

  afterAll(() => {
    if (previousDomain === undefined) delete process.env.COOKIE_DOMAIN;
    else process.env.COOKIE_DOMAIN = previousDomain;
  });

  it('renders a signed-in page from the session cookies and omits token headers', async () => {
    mockedCheck.mockResolvedValue({ active: true });

    const res = await proxy(request('/home', SESSION, SPOOFED_AUTH_HEADERS));

    expect(res?.status).toBe(200);
    expectNoTokenResponseHeaders(res!);
    expect(forwarded(res!, 'isLoggedIn')).toBe('true');
    expect(forwarded(res!, 'authToken')).toBe(SESSION.authToken);
    expect(forwarded(res!, 'refreshToken')).toBe(SESSION.refreshToken);
    expect(forwarded(res!, 'userInfo')).toBe(encodeURIComponent(SESSION.userInfo));
  });

  it('renews an expired access token on the first response, with no token headers', async () => {
    mockedCheck.mockResolvedValue({ active: false });
    mockedRenew.mockResolvedValue({
      data: { accessToken: 'access.new', refreshToken: 'refresh.new', userInfo: { uid: 'm-1' } },
    });

    const res = await proxy(request('/home', SESSION, SPOOFED_AUTH_HEADERS));

    expect(res?.status).toBe(200);
    expectNoTokenResponseHeaders(res!);
    expect(forwarded(res!, 'isLoggedIn')).toBe('true');
    expect(forwarded(res!, 'authToken')).toBe(JSON.stringify('access.new'));
    expect(forwarded(res!, 'refreshToken')).toBe(JSON.stringify('refresh.new'));
    expect(forwarded(res!, 'userInfo')).toBe(encodeURIComponent(JSON.stringify({ uid: 'm-1' })));
    expect(res!.headers.getSetCookie().some((line) => line.startsWith('authToken='))).toBe(true);
  });

  it('ignores client auth headers when the visitor has no session', async () => {
    const res = await proxy(request('/home', {}, SPOOFED_AUTH_HEADERS));

    expect(res?.status).toBe(200);
    expectNoTokenResponseHeaders(res!);
    expect(res!.headers.get('isLoggedIn')).toBeNull();
    for (const name of ['isLoggedIn', 'authToken', 'refreshToken', 'userInfo']) {
      expect(forwarded(res!, name)).toBeNull();
    }
  });

  it('still sends a protected page to login when the client sends auth headers and no session', async () => {
    const res = await proxy(request('/investors', {}, SPOOFED_AUTH_HEADERS));

    expect(res?.status).toBe(307);
    expect(res!.headers.get('location')).toContain('/members');
    expectNoTokenResponseHeaders(res!);
  });
});

/**
 * LAB-3659: a Set-Cookie on a server action's response counts as a cookie change, so Next refreshes the page after
 * it. The signed-out path cleared every session cookie on every request, so each action refreshed the page. It now
 * clears only the cookies the browser sent; a stale session is still cleared, host-only and shared copies alike.
 */
describe('proxy: signed-out requests clear only the session cookies they carry', () => {
  const previousDomain = process.env.COOKIE_DOMAIN;
  const cleared = (res: Response) => res.headers.getSetCookie().map((line) => line.split('=')[0]);
  const deletes = (res: Response, name: string) =>
    res.headers
      .getSetCookie()
      .filter((line) => line.startsWith(`${name}=;`) || line.startsWith(`${name}=`))
      .map((line) => {
        const domain = /Domain=([^;]+)/i.exec(line)?.[1] ?? 'host';
        return { domain, expired: /Max-Age=0|Expires=Thu, 01 Jan 1970/i.test(line) };
      });

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.COOKIE_DOMAIN = '.dev.os.pl.xyz';
  });

  afterAll(() => {
    if (previousDomain === undefined) delete process.env.COOKIE_DOMAIN;
    else process.env.COOKIE_DOMAIN = previousDomain;
  });

  it('sends no Set-Cookie to a visitor with no session cookies', async () => {
    const res = await proxy(request('/projects', { _ga: 'GA1.1.1' }, { 'next-action': 'abc123' }));

    expect(res?.status).toBe(200);
    expect(res!.headers.getSetCookie()).toEqual([]);
  });

  it('still expires a stale authToken (host-only and shared copies) and the leftover session marker', async () => {
    const res = await proxy(request('/projects', { authToken: SESSION.authToken, sessionExpiresAt: '1700000000' }));

    expect(res?.status).toBe(200);
    expect(deletes(res!, 'authToken')).toEqual([
      { domain: 'host', expired: true },
      { domain: '.dev.os.pl.xyz', expired: true },
      { domain: '.os.pl.xyz', expired: true },
    ]);
    expect(deletes(res!, 'sessionExpiresAt').every((cookie) => cookie.expired)).toBe(true);
    expect(deletes(res!, 'sessionExpiresAt')).toHaveLength(3);
    expect(new Set(cleared(res!))).toEqual(new Set(['authToken', 'sessionExpiresAt']));
  });

  it('still clears the whole session when the auth service rejects the refresh token', async () => {
    mockedCheck.mockResolvedValue({ active: false });
    mockedRenew.mockResolvedValue({ status: 401 });

    const res = await proxy(request('/projects', { refreshToken: SESSION.refreshToken }));

    expect(res?.status).toBe(200);
    expect(new Set(cleared(res!))).toEqual(
      new Set(['refreshToken', 'authToken', 'userInfo', 'sessionExpiresAt', 'sessionScope']),
    );
    expect(deletes(res!, 'refreshToken').every((cookie) => cookie.expired)).toBe(true);
  });
});
