/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';

import { POST } from '@/app/sign-in/sign-up/route';

const STATE = 'A'.repeat(43);
const backlinkTo = (callback: string) =>
  `/sign-in/authorize?redirect_uri=${encodeURIComponent(callback)}&state=${STATE}`;
const ATLAS = backlinkTo('https://www.plneuro.xyz/api/auth/labos/callback');
const ATS = backlinkTo('https://ats.os.pl.xyz/api/auth/labos/callback');
const fetchMock = jest.fn();

function call(body: unknown) {
  return POST(
    new NextRequest('https://os.pl.xyz/sign-in/sign-up', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
}
const reader = { name: ' Ada ', email: ' ada@example.com ', agreed: true, backlink: ATLAS };

beforeEach(() => {
  process.env.DIRECTORY_API_URL = 'https://api.test';
  process.env.COOKIE_DOMAIN = '.os.pl.xyz';
  process.env.SIGN_IN_PARTNER_ORIGINS = 'neuro-atlas=https://www.plneuro.xyz';
  fetchMock.mockReset().mockResolvedValue(new Response(JSON.stringify({ uid: 'member-1' }), { status: 201 }));
  (global as any).fetch = fetchMock;
});

describe('POST /sign-in/sign-up', () => {
  it('creates the account for the partner the backlink returns to', async () => {
    const res = await call(reader);

    expect(res.status).toBe(201);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.test/v1/partner-sign-up');
    expect(JSON.parse(init.body)).toEqual({
      partner: 'neuro-atlas',
      name: 'Ada',
      email: 'ada@example.com',
      agreed: true,
    });
  });

  it('ignores a partner named in the form', async () => {
    await call({ ...reader, partner: 'someone-else' });

    expect(JSON.parse(fetchMock.mock.calls[0][1].body).partner).toBe('neuro-atlas');
  });

  it.each([
    ['a first-party app', ATS],
    ['an app that is not allowed', backlinkTo('https://example.org/callback')],
    ['another page', '/members'],
    ['no backlink', undefined],
  ])('creates nothing for %s', async (_name, backlink) => {
    const res = await call({ ...reader, backlink });

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'not_a_partner_sign_in' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['no name', { ...reader, name: '  ' }],
    ['no email', { ...reader, email: '' }],
    ['no consent', { ...reader, agreed: false }],
    ['a body that is not JSON', 'nope'],
  ])('refuses %s', async (_name, body) => {
    const res = await call(body);

    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    [409, 409, 'email_taken'],
    [422, 400, 'invalid_request'],
    [500, 502, 'sign_up_failed'],
  ])('maps the API status %i to %i %s', async (apiStatus, status, error) => {
    fetchMock.mockResolvedValue(new Response('{}', { status: apiStatus }));
    const res = await call(reader);

    expect(res.status).toBe(status);
    expect(await res.json()).toEqual({ error });
  });

  it('answers sign_up_failed when the API cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('down'));
    const res = await call(reader);

    expect(res.status).toBe(502);
  });
});
