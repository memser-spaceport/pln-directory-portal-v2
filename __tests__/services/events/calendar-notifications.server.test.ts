/**
 * @jest-environment node
 */
import { readCalendarNotifications } from '@/services/events/calendar-notifications.server';

/*
 * LAB-3705 / LAB-3751: the backend's switch, `GET /v1/irl/calendar-notifications`. The pages promise notices by it, so
 * anything but a proper answer is off.
 */

const OFF = { inApp: false, email: false };
const realFetch = global.fetch;
const answer = (status: number, body: unknown) => {
  const fetchMock = jest.fn(async () => ({ ok: status < 300, status, json: async () => body }));
  global.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
};

let logged: jest.SpyInstance;
beforeEach(() => {
  logged = jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  global.fetch = realFetch;
  jest.restoreAllMocks();
});

it.each([
  { inApp: true, email: false },
  { inApp: true, email: true },
  { inApp: false, email: false },
])('hands on what the API says: %j', async (body) => {
  const fetchMock = answer(200, body);
  expect(await readCalendarNotifications()).toEqual(body);
  const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe(`${process.env.DIRECTORY_API_URL}/v1/irl/calendar-notifications`);
  // Never a stored answer: the texts must follow the switch. No token: the route is public.
  expect(init.cache).toBe('no-store');
  expect(init.headers).toBeUndefined();
  expect(logged).not.toHaveBeenCalled();
});

it.each([
  ['null', null],
  ['an empty object', {}],
  ['a list', []],
  ['text for a boolean', { inApp: 'true', email: 'false' }],
  ['a missing email', { inApp: true }],
  ['a missing inApp', { email: true }],
])('a bad body (%s) is off', async (_name, body) => {
  answer(200, body);
  expect(await readCalendarNotifications()).toEqual(OFF);
});

it('an error answer is off, whatever its body says', async () => {
  answer(500, { inApp: true, email: true });
  expect(await readCalendarNotifications()).toEqual(OFF);
  expect(logged).toHaveBeenCalledTimes(1);
});

it('a backend without the route yet (404) is off, and is no error', async () => {
  answer(404, { inApp: true, email: true });
  expect(await readCalendarNotifications()).toEqual(OFF);
  expect(logged).not.toHaveBeenCalled();
});

it('a body that is not JSON is off', async () => {
  global.fetch = jest.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => {
      throw new SyntaxError('Unexpected token <');
    },
  })) as unknown as typeof fetch;
  expect(await readCalendarNotifications()).toEqual(OFF);
});

it('a hung API is off after a second, so the page never waits for it', async () => {
  const timeout = new AbortController();
  const spy = jest.spyOn(AbortSignal, 'timeout').mockReturnValue(timeout.signal);
  global.fetch = jest.fn(
    (_url: string, init: RequestInit) =>
      new Promise((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => reject(new Error('TimeoutError')));
      }),
  ) as unknown as typeof fetch;
  const read = readCalendarNotifications();
  timeout.abort();
  expect(await read).toEqual(OFF);
  expect(spy).toHaveBeenCalledWith(1000);
});
