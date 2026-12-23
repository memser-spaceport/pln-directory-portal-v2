import React from 'react';
import { focusManager, onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';

import {
  CalendarNotificationsProvider,
  useCalendarNotifications,
} from '@/components/page/events/calendars/CalendarNotificationsContext';
import type { CalendarNotificationsAnswer } from '@/services/events/calendars.types';

/*
 * LAB-3751: when the server could not read the calendar notifications switch, the browser reads it once, so the right
 * texts come a moment later. A real QueryClient and a stubbed fetch: how often it asks is the point.
 */

jest.unmock('@tanstack/react-query');
jest.mock('@/services/members/hooks/useGetCalendarUpdateEmailsSetting', () => ({
  useGetCalendarUpdateEmailsSetting: () => ({ data: undefined }),
}));

const ON = { inApp: true, email: true };
const realFetch = global.fetch;
const fetchMock = jest.fn();
let client: QueryClient;

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
  // The app's defaults (three retries, refetch on focus), so what stops them here is the hook itself.
  client = new QueryClient();
});
afterEach(() => {
  client.clear();
  global.fetch = realFetch;
});

const Shown = () => <p data-testid="answer">{JSON.stringify(useCalendarNotifications())}</p>;
const page = (value: CalendarNotificationsAnswer) => (
  <QueryClientProvider client={client}>
    <CalendarNotificationsProvider value={value}>
      <Shown />
    </CalendarNotificationsProvider>
  </QueryClientProvider>
);
const shown = () => JSON.parse(screen.getByTestId('answer').textContent as string);
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
/** Everything that makes React Query ask again by default. */
const poke = () =>
  act(async () => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
    onlineManager.setOnline(false);
    onlineManager.setOnline(true);
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
afterEach(() => focusManager.setFocused(undefined));

it('unknown: neutral first, then what the browser read, asked once and with no token', async () => {
  fetchMock.mockResolvedValue(ok(ON));
  render(page('unknown'));
  expect(shown()).toBe('unknown');
  await waitFor(() => expect(shown()).toEqual(ON));
  await poke();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe(`${process.env.DIRECTORY_API_URL}/v1/irl/calendar-notifications`);
  expect(init.cache).toBe('no-store');
  expect(init.headers).toBeUndefined();
});

it.each([
  ['a network error', () => Promise.reject(new TypeError('Failed to fetch'))],
  ['a 503', () => Promise.resolve({ ok: false, status: 503, json: async () => ON })],
  ['a bad body', () => Promise.resolve(ok({ inApp: true }))],
])('stays unknown after %s, and does not ask again', async (_what, answer) => {
  fetchMock.mockImplementation(answer);
  render(page('unknown'));
  await waitFor(() => expect(client.isFetching()).toBe(0));
  await poke();
  // Longer than the first of the default retries (1 s).
  await act(async () => void (await new Promise((resolve) => setTimeout(resolve, 1200))));
  expect(shown()).toBe('unknown');
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it.each([[ON], [{ inApp: true, email: false }], [{ inApp: false, email: false }]])(
  'a known switch (%j) is never read again',
  async (value) => {
    render(page(value));
    await poke();
    expect(shown()).toEqual(value);
    expect(fetchMock).not.toHaveBeenCalled();
  },
);

it('a known answer from the server wins over an older one the browser read', async () => {
  fetchMock.mockResolvedValue(ok(ON));
  const { rerender } = render(page('unknown'));
  await waitFor(() => expect(shown()).toEqual(ON));
  rerender(page({ inApp: false, email: false }));
  expect(shown()).toEqual({ inApp: false, email: false });
});

it('the next page with an unknown switch asks for itself', async () => {
  fetchMock.mockResolvedValueOnce(ok(ON)).mockResolvedValueOnce(ok({ inApp: false, email: false }));
  const first = render(page('unknown'));
  await waitFor(() => expect(shown()).toEqual(ON));
  first.unmount();
  await act(async () => void (await new Promise((resolve) => setTimeout(resolve, 10))));
  render(page('unknown'));
  expect(shown()).toBe('unknown');
  await waitFor(() => expect(shown()).toEqual({ inApp: false, email: false }));
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

describe('a refresh of the page whose server read fails', () => {
  const OFF = { inApp: false, email: false };

  it('keeps the answer the server gave before, and does not ask', async () => {
    const { rerender } = render(page(ON));
    rerender(page('unknown'));
    expect(shown()).toEqual(ON);
    await poke();
    expect(shown()).toEqual(ON);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('keeps the newest known answer: the server’s, not an older one the browser read', async () => {
    fetchMock.mockResolvedValue(ok(OFF));
    const { rerender } = render(page('unknown'));
    await waitFor(() => expect(shown()).toEqual(OFF));
    rerender(page(ON));
    expect(shown()).toEqual(ON);
    rerender(page('unknown'));
    expect(shown()).toEqual(ON);
    await poke();
    expect(shown()).toEqual(ON);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('keeps what the browser read while the server still cannot, and does not ask again', async () => {
    fetchMock.mockResolvedValue(ok(ON));
    const { rerender } = render(page('unknown'));
    await waitFor(() => expect(shown()).toEqual(ON));
    rerender(page('unknown'));
    await poke();
    expect(shown()).toEqual(ON);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
