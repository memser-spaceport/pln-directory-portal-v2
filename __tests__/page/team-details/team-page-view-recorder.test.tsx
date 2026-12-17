import { StrictMode } from 'react';
import { act, render } from '@testing-library/react';
import '@testing-library/jest-dom';

import { TeamPageViewRecorder } from '@/components/page/team-details/TeamPageViewRecorder';

const mockFetch = jest.fn();
const API = 'https://api.test';

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/`;
}
function clearCookies() {
  for (const name of ['sessionExpiresAt', 'authToken', 'userInfo', 'plVisitorId']) {
    document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  }
}
function signIn() {
  setCookie('sessionExpiresAt', String(Math.floor(Date.now() / 1000) + 3600));
  setCookie('userInfo', encodeURIComponent(JSON.stringify({ uid: 'member-1' })));
  setCookie('authToken', encodeURIComponent(JSON.stringify('token-1')));
}
/** Lets the service's awaits (credentials, then fetch) settle. */
async function flush() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}
const viewPosts = () => mockFetch.mock.calls.filter(([url]) => String(url).endsWith('/views'));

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

describe('TeamPageViewRecorder (LAB-3507)', () => {
  it('a signed-in member opening a team posts one view for that team and renders nothing', async () => {
    signIn();

    const { container } = render(<TeamPageViewRecorder teamUid="team-1" />);
    await flush();

    expect(container).toBeEmptyDOMElement();
    expect(viewPosts()).toHaveLength(1);
    expect(viewPosts()[0]).toEqual([
      `${API}/v1/teams/team-1/views`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer token-1' },
        keepalive: true,
      },
    ]);
  });

  it('Strict Mode runs the effect twice but still posts once', async () => {
    signIn();

    render(
      <StrictMode>
        <TeamPageViewRecorder teamUid="team-1" />
      </StrictMode>,
    );
    await flush();

    expect(viewPosts()).toHaveLength(1);
  });

  it('a re-render of the same team does not post again; another team posts for that team', async () => {
    signIn();

    const { rerender } = render(<TeamPageViewRecorder teamUid="team-1" />);
    await flush();
    rerender(<TeamPageViewRecorder teamUid="team-1" />);
    await flush();
    expect(viewPosts()).toHaveLength(1);

    rerender(<TeamPageViewRecorder teamUid="team-2" />);
    await flush();

    expect(viewPosts()).toHaveLength(2);
    expect(viewPosts()[1][0]).toBe(`${API}/v1/teams/team-2/views`);
  });

  it('a signed-out visitor posts once with the visitor id header and no token (LAB-3554)', async () => {
    Object.defineProperty(global.crypto, 'randomUUID', {
      value: () => '3f2b8c1e-5d4a-4b7e-9a10-2c6d8e0f1a23',
      configurable: true,
    });

    render(<TeamPageViewRecorder teamUid="team-1" />);
    await flush();

    expect(viewPosts()).toHaveLength(1);
    const [url, init] = viewPosts()[0];
    expect(url).toBe(`${API}/v1/teams/team-1/views`);
    expect(init.headers['X-Visitor-Id']).toBe('3f2b8c1e-5d4a-4b7e-9a10-2c6d8e0f1a23');
    expect(init.headers.Authorization).toBeUndefined();
  });

  it('a failed request throws nothing and shows nothing', async () => {
    signIn();
    mockFetch.mockRejectedValue(new TypeError('Failed to fetch'));

    const { container } = render(<TeamPageViewRecorder teamUid="team-1" />);
    await flush();

    expect(viewPosts()).toHaveLength(1);
    expect(container).toBeEmptyDOMElement();
  });
});
