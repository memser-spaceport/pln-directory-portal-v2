/**
 * @jest-environment node
 */
/** LAB-3731: the suggestions read never throws. The team page turns any throw into its error page. */
import {
  getMemberSuggestions,
  getTeamSuggestions,
  SUGGESTIONS_TIMEOUT_MS,
} from '@/services/profile-suggestions/profile-suggestions.service';

const mockFetch = jest.fn();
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

it('gives up on a hanging API after the timeout', async () => {
  // As the real fetch does: pending until the signal aborts it.
  mockFetch.mockImplementation(
    (_url: string, init: RequestInit) =>
      new Promise((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      }),
  );
  const start = Date.now();

  await expect(getTeamSuggestions('t1')).resolves.toEqual([]);

  expect(SUGGESTIONS_TIMEOUT_MS).toBe(1500);
  expect(Date.now() - start).toBeLessThan(3000);
});
