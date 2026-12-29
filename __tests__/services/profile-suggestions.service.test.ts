/**
 * @jest-environment node
 */
/** LAB-3731: the suggestions read never throws. The team page turns any throw into its error page. */
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import {
  startMemberSuggestions,
  startTeamSuggestions,
  SUGGESTIONS_EXTRA_WAIT_MS,
} from '@/services/profile-suggestions/profile-suggestions.service';

const realFetch = global.fetch;
const mockFetch = jest.fn();
const getMemberSuggestions = (uid: string) => startMemberSuggestions(uid).take();
const getTeamSuggestions = (uid: string) => startTeamSuggestions(uid).take();
const item = (uid: string) => ({ uid, name: `Name ${uid}`, image: `https://img/${uid}.png`, subtitle: 'CTO · Acme' });
const answer = (body: unknown, ok = true) => mockFetch.mockResolvedValue({ ok, json: async () => body });

beforeEach(() => {
  mockFetch.mockReset();
  global.fetch = mockFetch;
});

it('reads the member and the team list without a token and without a cache', async () => {
  answer({ items: [item('a')] });

  expect(await getMemberSuggestions('m 1')).toEqual([item('a')]);
  expect(await getTeamSuggestions('t1')).toEqual([item('a')]);

  expect(mockFetch.mock.calls[0][0]).toMatch(/\/v1\/members\/m%201\/suggestions$/);
  expect(mockFetch.mock.calls[1][0]).toMatch(/\/v1\/teams\/t1\/suggestions$/);
  for (const [, init] of mockFetch.mock.calls) {
    expect(init.headers).toBeUndefined();
    expect(init.cache).toBe('no-store');
    expect(init.next).toBeUndefined();
  }
});

it('keeps the order, takes three at most and drops items it cannot link', async () => {
  answer({ items: [item('a'), { uid: 'x' }, null, { name: 'No uid' }, item('b'), item('c'), item('d')] });

  expect((await getTeamSuggestions('t1')).map((i) => i.uid)).toEqual(['a', 'b', 'c']);
});

it('turns a missing image into null and a missing subtitle into an empty string', async () => {
  answer({ items: [{ uid: 'a', name: 'Ana' }] });

  expect(await getMemberSuggestions('m1')).toEqual([{ uid: 'a', name: 'Ana', image: null, subtitle: '' }]);
});

it.each([
  ['an error status', () => answer({ items: [item('a')] }, false)],
  ['a network failure', () => mockFetch.mockRejectedValue(new Error('offline'))],
  ['a body that is not JSON', () => mockFetch.mockResolvedValue({ ok: true, json: async () => JSON.parse('<html>') })],
  ['a body without items', () => answer({ message: 'nope' })],
  ['items that are not a list', () => answer({ items: 'nope' })],
  ['a null body', () => answer(null)],
])('%s is an empty list, not a throw', async (_case, arrange) => {
  arrange();

  await expect(getMemberSuggestions('m1')).resolves.toEqual([]);
  await expect(getTeamSuggestions('t1')).resolves.toEqual([]);
});

describe('the limits', () => {
  const HANGS = (_url: string, init: RequestInit) =>
    // As the real fetch does: pending until the signal aborts it.
    new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(init.signal?.reason));
    });

  it('drop ends the request, and the list nobody took does not reject', async () => {
    mockFetch.mockImplementation(HANGS);

    const read = startTeamSuggestions('t1');
    read.drop();

    expect(mockFetch.mock.calls[0][1].signal.aborted).toBe(true);
    await expect(read.take()).resolves.toEqual([]);
  });

  it('a hanging request nobody takes ends by itself after 8 s', async () => {
    jest.useFakeTimers();
    try {
      mockFetch.mockImplementation(HANGS);
      startTeamSuggestions('t1');
      const { signal } = mockFetch.mock.calls[0][1];

      await jest.advanceTimersByTimeAsync(7999);
      expect(signal.aborted).toBe(false);
      await jest.advanceTimersByTimeAsync(2);
      expect(signal.aborted).toBe(true);
      expect(jest.getTimerCount()).toBe(0);
    } finally {
      jest.useRealTimers();
    }
  });

  /* A server busy rendering other pages: the answer is on the socket well within the limit, but the event loop is
     blocked until after it. The timer runs first then, so without another look at the sockets the answer is lost. */
  it('takes an answer that arrived in time while the server was too busy to read it', async () => {
    let start = 0;
    const api = createServer((_request, response) => {
      setTimeout(
        () =>
          setImmediate(() =>
            response.end(JSON.stringify({ items: [item('a')] }), () => {
              while (Date.now() < start + SUGGESTIONS_EXTRA_WAIT_MS + 100);
            }),
          ),
        300,
      );
    });
    await new Promise<void>((resolve) => api.listen(0, '127.0.0.1', resolve));
    const { port } = api.address() as AddressInfo;
    mockFetch.mockImplementation((_url: string, init: RequestInit) => realFetch(`http://127.0.0.1:${port}/`, init));
    try {
      const read = startTeamSuggestions('t1');
      start = Date.now();

      expect(await read.take()).toEqual([item('a')]);
      // The case really happened: the answer was read only after the limit.
      expect(Date.now() - start).toBeGreaterThan(SUGGESTIONS_EXTRA_WAIT_MS);
    } finally {
      api.closeAllConnections();
      api.close();
    }
  });
});
