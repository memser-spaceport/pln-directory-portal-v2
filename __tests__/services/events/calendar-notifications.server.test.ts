/**
 * @jest-environment node
 */
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

import { readCalendarNotifications } from '@/services/events/calendar-notifications.server';

/*
 * LAB-3705 / LAB-3751: the backend's switch, `GET /v1/irl/calendar-notifications`. The pages say what a calendar gives by
 * it, and "off" is a claim too ("You won't get emails"), so a read with no proper answer is unknown, never off.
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
])('a bad body (%s) is unknown', async (_name, body) => {
  answer(200, body);
  expect(await readCalendarNotifications()).toBe('unknown');
  expect(logged).toHaveBeenCalledTimes(1);
});

it.each([500, 502, 503, 429])('an error answer (%s) is unknown, whatever its body says', async (status) => {
  answer(status, { inApp: true, email: true });
  expect(await readCalendarNotifications()).toBe('unknown');
  expect(logged).toHaveBeenCalledTimes(1);
});

it('a network error is unknown', async () => {
  global.fetch = jest.fn(async () => {
    throw new TypeError('fetch failed');
  }) as unknown as typeof fetch;
  expect(await readCalendarNotifications()).toBe('unknown');
  expect(logged).toHaveBeenCalledTimes(1);
});

it('a backend without the route yet (404) is off, and is no error', async () => {
  answer(404, { inApp: true, email: true });
  expect(await readCalendarNotifications()).toEqual(OFF);
  expect(logged).not.toHaveBeenCalled();
});

it('a body that is not JSON is unknown', async () => {
  global.fetch = jest.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => {
      throw new SyntaxError('Unexpected token <');
    },
  })) as unknown as typeof fetch;
  expect(await readCalendarNotifications()).toBe('unknown');
});

it('a hung API is unknown after a second and a half, so the page never hangs with it', async () => {
  jest.useFakeTimers();
  try {
    let signal: AbortSignal | undefined;
    global.fetch = jest.fn((_url: string, init: RequestInit) => {
      signal = init.signal as AbortSignal;
      return new Promise((_resolve, reject) => {
        signal?.addEventListener('abort', () => reject(new Error('AbortError')));
      });
    }) as unknown as typeof fetch;
    const read = readCalendarNotifications();
    await jest.advanceTimersByTimeAsync(1499);
    expect(signal?.aborted).toBe(false);
    await jest.advanceTimersByTimeAsync(2);
    expect(await read).toBe('unknown');
    expect(logged).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(0);
  } finally {
    jest.useRealTimers();
  }
});

it('leaves no timer behind once the API has answered', async () => {
  jest.useFakeTimers();
  try {
    answer(200, { inApp: true, email: true });
    await readCalendarNotifications();
    expect(jest.getTimerCount()).toBe(0);
  } finally {
    jest.useRealTimers();
  }
});

/* The answer is on the socket in time, but a render blocks the event loop until after the limit. The timer runs first
   then, so without another look at the sockets a good answer is lost. */
it('takes an answer that arrived in time while the server was too busy to read it', async () => {
  let start = 0;
  const api = createServer((_request, response) => {
    setTimeout(
      () =>
        setImmediate(() =>
          response.end(JSON.stringify({ inApp: true, email: true }), () => {
            while (Date.now() < start + 1600);
          }),
        ),
      300,
    );
  });
  await new Promise<void>((resolve) => api.listen(0, '127.0.0.1', resolve));
  const { port } = api.address() as AddressInfo;
  global.fetch = ((_url: string, init: RequestInit) =>
    realFetch(`http://127.0.0.1:${port}/`, init)) as unknown as typeof fetch;
  try {
    start = Date.now();
    expect(await readCalendarNotifications()).toEqual({ inApp: true, email: true });
    // The case really happened: the answer was read only after the limit.
    expect(Date.now() - start).toBeGreaterThan(1500);
  } finally {
    api.closeAllConnections();
    api.close();
  }
});
