/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';

const cookieJar: Record<string, string> = {};
jest.mock('next/headers', () => ({
  cookies: async () => ({ get: (name: string) => (cookieJar[name] ? { value: cookieJar[name] } : undefined) }),
}));

import { GET } from '@/app/sign-in/authorize/route';

const ORIGIN = 'https://os.pl.xyz';
const STATE = 'A'.repeat(43);
const ATS = 'https://ats.os.pl.xyz/api/auth/labos/callback';
const ATLAS = 'https://www.plneuro.xyz/api/auth/labos/callback';
const fetchMock = jest.fn();

function call(query: Record<string, string>) {
  return GET(new NextRequest(`${ORIGIN}/sign-in/authorize?${new URLSearchParams(query)}`));
}
const location = (res: Response) => new URL(res.headers.get('location') as string);

beforeEach(() => {
  process.env.DIRECTORY_API_URL = 'https://api.test';
  process.env.COOKIE_DOMAIN = '.os.pl.xyz';
  process.env.SIGN_IN_PARTNER_ORIGINS = 'neuro-atlas=https://www.plneuro.xyz';
  cookieJar.authToken = '"labos.jwt.token"';
  fetchMock.mockReset().mockResolvedValue(new Response(JSON.stringify({ code: 'one-time-code' }), { status: 201 }));
  (global as any).fetch = fetchMock;
});

describe('GET /sign-in/authorize', () => {
  it.each([
    ['a first-party app', ATS],
    ['a listed partner app', ATLAS],
  ])('sends a signed-in member back to %s with a code and the same state', async (_name, callback) => {
    const res = await call({ redirect_uri: callback, state: STATE });
    const loc = location(res);

    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(`${loc.origin}${loc.pathname}`).toBe(callback);
    expect(Object.fromEntries(loc.searchParams)).toEqual({ state: STATE, code: 'one-time-code' });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.test/v1/member-sign-in/codes',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ Authorization: 'Bearer labos.jwt.token' }),
      }),
    );
  });

  it.each([
    ['a host that is not listed', 'https://example.org/callback'],
    ['another host of the partner domain', 'https://plneuro.xyz/callback'],
    ['http on the partner host', 'http://www.plneuro.xyz/callback'],
  ])('sends the visitor home for %s and mints no code', async (_name, callback) => {
    const res = await call({ redirect_uri: callback, state: STATE });

    expect(location(res).href).toBe(`${ORIGIN}/`);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends the visitor home for a malformed state', async () => {
    const res = await call({ redirect_uri: ATLAS, state: 'short' });

    expect(location(res).href).toBe(`${ORIGIN}/`);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses the partner host when it is not configured', async () => {
    delete process.env.SIGN_IN_PARTNER_ORIGINS;
    const res = await call({ redirect_uri: ATLAS, state: STATE });

    expect(location(res).href).toBe(`${ORIGIN}/`);
  });

  it('keeps a signed-out visitor from a first-party app on the Members page', async () => {
    delete cookieJar.authToken;
    const res = await call({ redirect_uri: ATS, state: STATE });
    const loc = location(res);

    expect(loc.pathname).toBe('/members');
    expect(loc.hash).toBe('#login');
    const backlink = new URL(loc.searchParams.get('backlink') as string, ORIGIN);
    expect(Object.fromEntries(backlink.searchParams)).toEqual({ redirect_uri: ATS, state: STATE });
  });

  it('sends a first-party member whose session the API rejects to the Members page', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 401 }));
    const res = await call({ redirect_uri: ATS, state: STATE });

    expect(location(res).pathname).toBe('/members');
  });

  it('sends a signed-out visitor from a partner app to the sign-in page, not to the directory', async () => {
    delete cookieJar.authToken;
    const res = await call({ redirect_uri: ATLAS, state: STATE });
    const loc = location(res);

    expect(loc.pathname).toBe('/sign-in');
    expect(loc.hash).toBe('#login');
    const backlink = new URL(loc.searchParams.get('backlink') as string, ORIGIN);
    expect(backlink.pathname).toBe('/sign-in/authorize');
    expect(Object.fromEntries(backlink.searchParams)).toEqual({ redirect_uri: ATLAS, state: STATE });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends a partner member whose session the API rejects to the sign-in page', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 401 }));
    const res = await call({ redirect_uri: ATLAS, state: STATE });

    expect(location(res).pathname).toBe('/sign-in');
  });

  it('returns sign_in_failed to the app when no code comes back', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 500 }));
    const res = await call({ redirect_uri: ATLAS, state: STATE });

    expect(Object.fromEntries(location(res).searchParams)).toEqual({ state: STATE, error: 'sign_in_failed' });
  });
});
