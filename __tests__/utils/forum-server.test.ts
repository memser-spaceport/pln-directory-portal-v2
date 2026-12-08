/**
 * @jest-environment node
 */
import { fetchForumActivity } from '@/utils/forum-server';

jest.mock('next/headers', () => ({ cookies: jest.fn() }));

const { cookies } = jest.requireMock('next/headers') as { cookies: jest.Mock };

const URL = 'https://forum.example.com/api/v3/users/u1/posts?after=0';

function withAuthToken(value?: string) {
  cookies.mockResolvedValue({ get: (name: string) => (name === 'authToken' && value ? { value } : undefined) });
}

describe('fetchForumActivity', () => {
  let fetchSpy: jest.SpyInstance;

  beforeEach(() => {
    fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue(new Response('{}', { status: 200 }));
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it('does not call the forum for a guest when auth is required', async () => {
    withAuthToken();

    const result = await fetchForumActivity(URL, { requireAuth: true });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(result).toEqual({ data: null, error: { status: '401', statusText: 'Unauthorized' } });
  });

  it('calls the forum with the bearer token when the user is signed in', async () => {
    withAuthToken('"token"');

    const result = await fetchForumActivity(URL, { requireAuth: true });

    expect(fetchSpy).toHaveBeenCalledWith(
      URL,
      expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer token' }) }),
    );
    expect(result.error).toBeNull();
  });

  it('still calls public endpoints for a guest', async () => {
    withAuthToken();

    const result = await fetchForumActivity(URL);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(result.error).toBeNull();
  });
});
