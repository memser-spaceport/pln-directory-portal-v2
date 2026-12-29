/** @jest-environment node */
import { unstable_cache } from 'next/cache';

import { GET } from '@/app/api/events/contributors/route';
import { ALL_EVENTS_CACHE_TAG } from '@/services/events/all-events.service';
import { toContributorsSummary } from '@/services/events/contributors';
import { CONTRIBUTORS_BODY } from '@/services/events/contributors.fixtures';
import { getEventContributors } from '@/services/events/contributors.service';

/* LAB-3646: the contributors read (LAB-3645's endpoint), its five-minute cache, and the tiles' route. */

// Read before any test resets the mock: the cache is made once, when the module loads.
const cacheCall = (unstable_cache as jest.Mock).mock.calls.find(([, key]) => key?.includes('event-contributors'));

const realFetch = global.fetch;
const fetchMock = jest.fn();
const respond = (body: unknown, status = 200) =>
  Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) });

beforeEach(() => {
  process.env.DIRECTORY_API_URL = 'https://api.test';
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  global.fetch = realFetch;
  jest.restoreAllMocks();
});

describe('getEventContributors', () => {
  it('reads the public endpoint signed out, inside a five-minute cache tagged with the events', async () => {
    fetchMock.mockReturnValue(respond(CONTRIBUTORS_BODY));
    await expect(getEventContributors()).resolves.toEqual(CONTRIBUTORS_BODY);
    expect(fetchMock).toHaveBeenCalledWith('https://api.test/v1/irl/contributors', { cache: 'no-store' });
    expect(cacheCall?.[2]).toEqual({ revalidate: 300, tags: [ALL_EVENTS_CACHE_TAG] });
  });

  it('throws on a failed answer, so the failure is never cached', async () => {
    fetchMock.mockReturnValue(respond({ message: 'nope' }, 500));
    await expect(getEventContributors()).rejects.toThrow('Contributors responded with 500');
  });

  it('throws on a body without the lists', async () => {
    fetchMock.mockReturnValue(respond({ people: [] }));
    await expect(getEventContributors()).rejects.toThrow('unexpected shape');
  });
});

describe('GET /api/events/contributors', () => {
  it('answers with the tiles summary only, kept by the browser for five minutes', async () => {
    fetchMock.mockReturnValue(respond(CONTRIBUTORS_BODY));
    const response = await GET();
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, max-age=300');
    expect(await response.json()).toEqual(toContributorsSummary(CONTRIBUTORS_BODY));
  });

  it('answers 502 and is not cached when the list fails', async () => {
    fetchMock.mockReturnValue(respond({}, 503));
    const response = await GET();
    expect(response.status).toBe(502);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });
});
