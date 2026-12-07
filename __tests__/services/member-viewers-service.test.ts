/**
 * LAB-3547: `GET v1/members/:uid/viewers` answers 200 only to that member, 403 to anyone else (directory admins too),
 * 404 for an unknown member or while its switch is off. The page renders by the kind this returns.
 */
import { getMemberViewers } from '@/services/members/member-viewers.service';

const BODY = {
  member: { uid: 'm-alex', name: 'Alex Kim' },
  windowDays: 30,
  total: 0,
  roleMix: [],
  roleMixLabel: '',
  viewers: [],
  missing: [],
  outsideNetwork: { count: 0, lastViewedAt: null },
};

const respond = (status: number, body: unknown = BODY) =>
  jest.fn().mockResolvedValue({ ok: status >= 200 && status < 300, status, json: async () => body });

const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
});

describe('getMemberViewers (LAB-3547)', () => {
  it('asks the API with the visitor’s token, uncached, and returns the list', async () => {
    global.fetch = respond(200) as unknown as typeof fetch;

    const result = await getMemberViewers('m-alex', 'token-1');

    expect(result).toEqual({ kind: 'ok', data: BODY });
    const [url, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toMatch(/\/v1\/members\/m-alex\/viewers$/);
    expect((init.headers as Headers).get('Authorization')).toBe('Bearer token-1');
    expect(init.cache).toBe('no-store');
  });

  it('passes signed-out visitors through (LAB-3555)', async () => {
    const body = { ...BODY, total: 12, outsideNetwork: { count: 12, lastViewedAt: '2026-12-06T10:00:00.000Z' } };
    global.fetch = respond(200, body) as unknown as typeof fetch;

    expect(await getMemberViewers('m-alex', 'token-1')).toEqual({ kind: 'ok', data: body });
  });

  it.each([
    ['missing', undefined],
    ['null', null],
    ['without a count', { lastViewedAt: '2026-12-06T10:00:00.000Z' }],
    ['with a string count', { count: '3', lastViewedAt: null }],
    ['with a negative count', { count: -1, lastViewedAt: null }],
  ])('reads outsideNetwork %s as no visitors (an API from before LAB-3555)', async (_label, outsideNetwork) => {
    global.fetch = respond(200, { ...BODY, outsideNetwork }) as unknown as typeof fetch;

    const result = await getMemberViewers('m-alex', 'token-1');

    expect(result).toEqual({ kind: 'ok', data: { ...BODY, outsideNetwork: { count: 0, lastViewedAt: null } } });
  });

  it('reads an unusable lastViewedAt as null and keeps the count', async () => {
    global.fetch = respond(200, { ...BODY, outsideNetwork: { count: 2, lastViewedAt: 17 } }) as unknown as typeof fetch;

    const result = await getMemberViewers('m-alex', 'token-1');

    expect(result).toEqual({ kind: 'ok', data: { ...BODY, outsideNetwork: { count: 2, lastViewedAt: null } } });
  });

  it('encodes the uid into the path', async () => {
    global.fetch = respond(200) as unknown as typeof fetch;

    await getMemberViewers('a/b?c', 'token-1');

    expect((global.fetch as jest.Mock).mock.calls[0][0]).toMatch(/\/v1\/members\/a%2Fb%3Fc\/viewers$/);
  });

  it.each([
    [403, 'forbidden'],
    [404, 'not-found'],
    [500, 'error'],
    [401, 'error'],
  ])('maps %i to %s', async (status, kind) => {
    global.fetch = respond(status) as unknown as typeof fetch;

    expect(await getMemberViewers('m-alex', 'token-1')).toEqual({ kind });
  });

  it('is an error, not a throw, when the network fails or the body is not the contract', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('offline')) as unknown as typeof fetch;
    expect(await getMemberViewers('m-alex', 'token-1')).toEqual({ kind: 'error' });

    global.fetch = respond(200, { viewers: [] }) as unknown as typeof fetch;
    expect(await getMemberViewers('m-alex', 'token-1')).toEqual({ kind: 'error' });

    global.fetch = respond(200, { member: { uid: 'm-alex' } }) as unknown as typeof fetch;
    expect(await getMemberViewers('m-alex', 'token-1')).toEqual({ kind: 'error' });
  });
});
