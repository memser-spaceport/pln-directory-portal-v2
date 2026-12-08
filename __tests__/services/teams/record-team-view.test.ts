import { recordTeamView } from '@/services/teams/teamViews.service';
import { refreshSession } from '@/services/session.service';
import { clearAllAuthCookies } from '@/utils/third-party.helper';

jest.mock('@/services/session.service', () => ({
  ...jest.requireActual('@/services/session.service'),
  refreshSession: jest.fn(),
}));
jest.mock('@/utils/third-party.helper', () => ({
  ...jest.requireActual('@/utils/third-party.helper'),
  clearAllAuthCookies: jest.fn(),
}));

const mockRefresh = refreshSession as jest.Mock;
const mockClearCookies = clearAllAuthCookies as jest.Mock;
const mockFetch = jest.fn();
const API = 'https://api.test';

/** A browser that blocks cookies: reads work, writes are dropped without an error (LAB-3572). */
function blockCookieWrites() {
  const native = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie')!;
  Object.defineProperty(document, 'cookie', {
    get: () => native.get!.call(document),
    set: () => {},
    configurable: true,
  });
  return () => {
    delete (document as { cookie?: string }).cookie;
  };
}

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/`;
}
function clearCookies() {
  for (const name of ['sessionExpiresAt', 'authToken', 'userInfo', 'plVisitorId']) {
    document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  }
}
function signIn({ withAccessToken = true } = {}) {
  setCookie('sessionExpiresAt', String(Math.floor(Date.now() / 1000) + 3600));
  setCookie('userInfo', encodeURIComponent(JSON.stringify({ uid: 'member-1' })));
  if (withAccessToken) setCookie('authToken', encodeURIComponent(JSON.stringify('token-1')));
}

const originalApi = process.env.DIRECTORY_API_URL;
beforeAll(() => {
  process.env.DIRECTORY_API_URL = API;
});
afterAll(() => {
  process.env.DIRECTORY_API_URL = originalApi;
});
beforeEach(() => {
  jest.clearAllMocks();
  clearCookies();
  mockFetch.mockResolvedValue({ ok: true, status: 204 });
  global.fetch = mockFetch;
});

describe('recordTeamView (LAB-3507)', () => {
  it('posts one view for the team with the member token', async () => {
    signIn();

    await recordTeamView('team-1');

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(`${API}/v1/teams/team-1/views`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer token-1' },
      keepalive: true,
    });
  });

  it('encodes the team uid into the path', async () => {
    signIn();

    await recordTeamView('a/b');

    expect(mockFetch.mock.calls[0][0]).toBe(`${API}/v1/teams/a%2Fb/views`);
  });

  it('a signed-out visitor posts with the visitor id header and no token (LAB-3554)', async () => {
    Object.defineProperty(global.crypto, 'randomUUID', {
      value: () => '3f2b8c1e-5d4a-4b7e-9a10-2c6d8e0f1a23',
      configurable: true,
    });

    await recordTeamView('team-1');

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toBe(`${API}/v1/teams/team-1/views`);
    expect(init.headers['X-Visitor-Id']).toBe('3f2b8c1e-5d4a-4b7e-9a10-2c6d8e0f1a23');
    expect(init.headers.Authorization).toBeUndefined();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it('a signed-in member sends the token and no visitor id', async () => {
    signIn();

    await recordTeamView('team-1');

    const [, init] = mockFetch.mock.calls[0];
    expect(init.headers.Authorization).toBe('Bearer token-1');
    expect(init.headers['X-Visitor-Id']).toBeUndefined();
  });

  it('a signed-out visitor whose browser blocks cookies sends nothing, on every load (LAB-3572)', async () => {
    Object.defineProperty(global.crypto, 'randomUUID', {
      value: () => '3f2b8c1e-5d4a-4b7e-9a10-2c6d8e0f1a23',
      configurable: true,
    });
    const restore = blockCookieWrites();
    try {
      await recordTeamView('team-1');
      await recordTeamView('team-1');
    } finally {
      restore();
    }

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('a signed-out visitor sends nothing when the browser cannot make an id', async () => {
    Object.defineProperty(global.crypto, 'randomUUID', { value: undefined, configurable: true });

    await recordTeamView('team-1');

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('sends nothing when a token cookie outlives the session', async () => {
    setCookie('userInfo', encodeURIComponent(JSON.stringify({ uid: 'member-1' })));
    setCookie('authToken', encodeURIComponent(JSON.stringify('token-1')));

    await recordTeamView('team-1');

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('sends nothing without a team uid', async () => {
    signIn();

    await recordTeamView('');

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('renews an expired access token first, then posts with the new one', async () => {
    signIn({ withAccessToken: false });
    mockRefresh.mockResolvedValue({ status: 'ok', session: { accessToken: 'token-2', userInfo: { uid: 'member-1' } } });

    await recordTeamView('team-1');

    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch.mock.calls[0][1].headers).toEqual({
      'Content-Type': 'application/json',
      Authorization: 'Bearer token-2',
    });
  });

  it('sends nothing and signs no one out when the session cannot be renewed', async () => {
    signIn({ withAccessToken: false });
    mockRefresh.mockResolvedValue({ status: 'expired' });

    await recordTeamView('team-1');

    expect(mockFetch).not.toHaveBeenCalled();
    expect(mockClearCookies).not.toHaveBeenCalled();
  });

  it('a 401 is not retried and does not sign the member out', async () => {
    signIn();
    mockFetch.mockResolvedValue({ ok: false, status: 401 });

    await expect(recordTeamView('team-1')).resolves.toBeUndefined();

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockRefresh).not.toHaveBeenCalled();
    expect(mockClearCookies).not.toHaveBeenCalled();
  });

  it('a network failure resolves quietly', async () => {
    signIn();
    mockFetch.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(recordTeamView('team-1')).resolves.toBeUndefined();
  });

  it('a failed renewal resolves quietly', async () => {
    signIn({ withAccessToken: false });
    mockRefresh.mockRejectedValue(new Error('boom'));

    await expect(recordTeamView('team-1')).resolves.toBeUndefined();
    expect(mockFetch).not.toHaveBeenCalled();
  });
});
