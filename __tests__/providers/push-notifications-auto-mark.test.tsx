import '@testing-library/jest-dom';
import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

import { AutoMarkNewsNotification } from '@/components/page/home/TeamNews/AutoMarkNewsNotification';
import { PushNotificationsProvider, usePushNotificationsContext } from '@/providers/PushNotificationsProvider';
import type { PushNotification } from '@/types/push-notifications.types';

/*
 * LAB-3834: the API takes 10 requests a second per route. A member with 45 unread rows that link to Home sent 90
 * PATCH requests on one visit, and 80 were refused. The real service runs here; only fetch is replaced.
 */

const mockAt = { pathname: '/', search: '' };
jest.mock('next/navigation', () => ({
  usePathname: () => mockAt.pathname,
  useSearchParams: () => new URLSearchParams(mockAt.search),
}));
jest.mock('@tanstack/react-query', () => {
  const client = { invalidateQueries: jest.fn(), getQueryData: jest.fn(), setQueryData: jest.fn() };
  return { useQueryClient: () => client };
});
const mockSocket: {
  onNew?: (n: PushNotification) => void;
  onCount?: (p: { unreadCount: number }) => void;
  established: boolean;
} = { established: true };
jest.mock('@/hooks/usePushNotifications', () => {
  const calls = { markAsRead: jest.fn(), markAllAsRead: jest.fn() };
  return {
    usePushNotifications: (opts: {
      onNewNotification: (n: PushNotification) => void;
      onCountUpdate: (p: { unreadCount: number }) => void;
    }) => {
      mockSocket.onNew = opts.onNewNotification;
      mockSocket.onCount = opts.onCountUpdate;
      return { isConnected: true, connectionEstablished: mockSocket.established, error: null, ...calls };
    },
  };
});

const row = (uid: string, over: Partial<PushNotification> = {}): PushNotification => ({
  id: uid,
  uid,
  category: 'TEAM_NEWS' as PushNotification['category'],
  isPublic: true,
  title: uid,
  link: '/home#network-news',
  isRead: false,
  createdAt: '2026-12-01T00:00:00.000Z',
  ...over,
});
const many = (n: number) => Array.from({ length: n }, (_, i) => row(`n${i}`));

/** The API: keeps what was saved, like the backend does. */
let rows: PushNotification[];
let saved: Set<string>;
let lists: string[][];
let singles: string[];
let omitFromLinks: string[];
let listGate: Promise<void> | null;
let markAllGate: Promise<void> | null;
let answer: (uids: string[]) => { status: number; uids?: string[] } | Promise<{ status: number; uids?: string[] }>;

const reply = (status: number, body: unknown = {}) =>
  ({ ok: status < 400, status, json: async () => body }) as Response;

async function api(url: string, init?: RequestInit): Promise<Response> {
  const path = new URL(url, 'http://api').pathname.replace(/^.*\/v1\/push-notifications/, '');
  const unread = rows.filter((n) => !n.isRead && !saved.has(n.id));
  if (path === '/unread-links') {
    const links = unread.filter((n) => !omitFromLinks.includes(n.id));
    return reply(200, { unreadLinks: links.map((n) => ({ uid: n.uid, link: n.link })) });
  }
  if (path === '/read' && init?.method === 'POST') {
    const { uids } = JSON.parse(String(init.body)) as { uids: string[] };
    lists.push(uids);
    const res = await answer(uids);
    res.uids?.forEach((uid) => saved.add(uid));
    return reply(res.status, { uids: res.uids });
  }
  if (path === '/mark-all-read') {
    await markAllGate;
    unread.forEach((n) => saved.add(n.id));
    return reply(200, { success: true });
  }
  const single = /^\/(.+)\/read$/.exec(path)?.[1];
  if (single && init?.method === 'PATCH') {
    singles.push(single);
    saved.add(single);
    return reply(200, { success: true });
  }
  if (path === '') {
    await listGate;
    const notifications = rows.slice(0, 50).map((n) => ({ ...n, isRead: n.isRead || saved.has(n.id) }));
    return reply(200, { notifications, total: rows.length, unreadCount: unread.length });
  }
  throw new Error(`unexpected request: ${init?.method} ${url}`);
}

function Bell() {
  const { notifications, unreadCount, markAllAsRead } = usePushNotificationsContext();
  const uids = notifications.filter((n) => !n.isRead).map((n) => n.id);
  return (
    <>
      <output>{`${unreadCount}: ${uids.join(' ')}`}</output>
      <button onClick={() => void markAllAsRead()}>Mark all as read</button>
    </>
  );
}
const page = () => (
  <PushNotificationsProvider authToken="tok" enabled>
    <Bell />
    {mockAt.pathname === '/' && <AutoMarkNewsNotification />}
  </PushNotificationsProvider>
);
const bell = () => screen.getByRole('status').textContent;
/** Lets every request that was started finish. */
const settle = () => act(async () => void (await new Promise((r) => setTimeout(r, 20))));

async function goTo(view: ReturnType<typeof render>, pathname: string) {
  mockAt.pathname = pathname;
  view.rerender(page());
  await settle();
}
/** The socket drops and comes back, so the provider reads the lists again. */
async function reconnect(view: ReturnType<typeof render>) {
  mockSocket.established = false;
  view.rerender(page());
  mockSocket.established = true;
  view.rerender(page());
  await settle();
}

const realFetch = global.fetch;
let errors: jest.SpyInstance;
beforeEach(() => {
  Object.assign(mockAt, { pathname: '/', search: '' });
  mockSocket.established = true;
  saved = new Set();
  lists = [];
  singles = [];
  omitFromLinks = [];
  listGate = null;
  markAllGate = null;
  answer = (uids) => ({ status: 200, uids });
  global.fetch = jest.fn(api) as unknown as typeof fetch;
  errors = jest.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  errors.mockRestore();
  global.fetch = realFetch;
});

describe('Notifications marked as read by themselves', () => {
  it('one page load sends one request, each id once', async () => {
    rows = many(45);
    render(page());
    await settle();
    expect(lists.map((l) => [...l].sort())).toEqual([rows.map((n) => n.id).sort()]);
    expect(singles).toEqual([]);
    expect(bell()).toBe('0: ');
  });

  it('product news on Home goes in the same request', async () => {
    rows = [row('a'), row('product', { category: 'NEW_FEATURE' as PushNotification['category'], link: '/jobs' })];
    render(page());
    await settle();
    expect(lists.map((l) => [...l].sort())).toEqual([['a', 'product']]);
    expect(singles).toEqual([]);
  });

  it('leaves rows about other pages alone', async () => {
    rows = [row('a'), row('team', { link: '/teams/t1' })];
    render(page());
    await settle();
    expect(lists).toEqual([['a']]);
    expect(bell()).toBe('1: team');
  });

  it('marks rows that are older than the loaded 50', async () => {
    rows = many(60);
    render(page());
    await settle();
    expect(saved.size).toBe(60);
    expect(lists).toHaveLength(1);
  });

  it('more than 200 go in parts, the next one after the answer to the last', async () => {
    rows = many(450);
    let open = 0;
    let most = 0;
    answer = async (uids) => {
      most = Math.max(most, ++open);
      await new Promise((r) => setTimeout(r, 2));
      open--;
      return { status: 200, uids };
    };
    render(page());
    await waitFor(() => expect(saved.size).toBe(450));
    expect(lists.map((l) => l.length)).toEqual([200, 200, 50]);
    expect(most).toBe(1);
  });

  it('a refused request leaves the rows unread and is not sent again', async () => {
    rows = many(3);
    answer = () => ({ status: 429 });
    const view = render(page());
    await settle();
    expect(bell()).toBe('3: n0 n1 n2');
    await reconnect(view);
    await goTo(view, '/teams');
    await goTo(view, '/');
    expect(lists).toHaveLength(1);
    expect(bell()).toBe('3: n0 n1 n2');
    expect(singles).toEqual([]);
  });

  it('the next page load tries them again', async () => {
    rows = many(3);
    answer = () => ({ status: 500 });
    const first = render(page());
    await settle();
    first.unmount();
    answer = (uids) => ({ status: 200, uids });
    render(page());
    await settle();
    expect(lists).toHaveLength(2);
    expect(bell()).toBe('0: ');
  });

  it('stops at the part that failed and keeps what was saved before it', async () => {
    rows = many(450);
    answer = (uids) => (lists.length === 2 ? { status: 500 } : { status: 200, uids });
    render(page());
    await settle();
    expect(lists).toHaveLength(2);
    expect(saved.size).toBe(200);
  });

  it('an id that the answer leaves out stays unread', async () => {
    rows = many(3);
    answer = (uids) => ({ status: 200, uids: uids.filter((u) => u !== 'n1') });
    render(page());
    await settle();
    expect(bell()).toBe('1: n1');
    expect(lists).toHaveLength(1);
  });

  it('an API without the new route gets 8 single requests, and the rest stay unread', async () => {
    rows = many(45);
    answer = () => ({ status: 404 });
    render(page());
    await settle();
    expect(lists).toHaveLength(1);
    expect(singles).toEqual(rows.slice(0, 8).map((n) => n.id));
    expect(bell()).toMatch(/^37: n8 /);
    expect(errors).not.toHaveBeenCalled();
  });

  it('a row that comes while its page is open is saved and not listed', async () => {
    rows = [];
    render(page());
    await settle();
    act(() => mockSocket.onNew?.(row('live')));
    await settle();
    expect(lists).toEqual([['live']]);
    expect(bell()).toBe('0: ');
  });

  it('an IRL row that comes while its gathering is open is marked too', async () => {
    rows = [];
    Object.assign(mockAt, { pathname: '/events/irl', search: 'location=Lisbon&open-modal=true' });
    render(page());
    await settle();
    const link = '/events/irl?location=Lisbon&open-modal=true';
    act(() => mockSocket.onNew?.(row('irl', { link })));
    act(() => mockSocket.onNew?.(row('other', { link: '/events/irl?location=Berlin&open-modal=true' })));
    await settle();
    expect(lists).toEqual([['irl']]);
    expect(bell()).toBe('1: other');
  });

  // The address the browser has after a click on the link: the page path is built from the parsed query.
  describe.each([
    ['a space', '/events/irl?location=New York&open-modal=true'],
    ['an encoded space', '/events/irl?location=New%20York&open-modal=true'],
    ['no space', '/events/irl?location=Lisbon&open-modal=true'],
    ['an accent and a space', '/events/irl?location=São Paulo&open-modal=true'],
    ['an encoded &', '/events/irl?location=Bed%20%26%20Breakfast&open-modal=true'],
    ['a plain &', '/events/irl?location=Bed & Breakfast&open-modal=true'],
    ['a hash', '/events/irl?location=New York#guests'],
    ['the whole address', 'https://os.pl.xyz/events/irl?location=New York&open-modal=true'],
  ])('an IRL link with %s', (_name, link) => {
    const other = row('other', { link: '/events/irl?location=Berlin&open-modal=true' });
    beforeEach(() => Object.assign(mockAt, { pathname: '/events/irl', search: new URL(link, 'http://x').search }));

    it('is marked when the page is loaded', async () => {
      rows = [row('irl', { link }), other];
      render(page());
      await settle();
      expect(lists).toEqual([['irl']]);
      expect(bell()).toBe('1: other');
    });

    it('is marked when it arrives while the page is open', async () => {
      rows = [other];
      render(page());
      await settle();
      act(() => mockSocket.onNew?.(row('irl', { link })));
      await settle();
      expect(lists).toEqual([['irl']]);
      expect(bell()).toBe('1: other');
    });
  });

  describe('Mark all as read while a save is running that fails', () => {
    /** One row about Home (its save is open) and one about a team, which keeps the bell above 0. */
    async function openSave() {
      rows = [row('a'), row('team', { link: '/teams/t1' })];
      let fail = () => {};
      answer = () => new Promise((r) => (fail = () => r({ status: 500 })));
      render(page());
      await settle();
      expect(bell()).toBe('1: team');
      return () => act(async () => fail());
    }

    it('mark all ends first: nothing comes back as unread', async () => {
      const fail = await openSave();
      fireEvent.click(screen.getByRole('button'));
      await settle();
      await fail();
      await settle();
      expect(bell()).toBe('0: ');
    });

    it('the save fails first: mark all still wins', async () => {
      const fail = await openSave();
      let finish = () => {};
      markAllGate = new Promise((r) => (finish = r));
      fireEvent.click(screen.getByRole('button'));
      await settle();
      await fail();
      await settle();
      await act(async () => finish());
      await settle();
      expect(bell()).toBe('0: ');
    });

    it('mark all in another tab: nothing comes back as unread', async () => {
      const fail = await openSave();
      act(() => mockSocket.onCount?.({ unreadCount: 0 }));
      await fail();
      await settle();
      expect(bell()).toBe('0: ');
    });
  });

  it('a list read before the save ended does not bring the rows back as unread', async () => {
    rows = many(2);
    let finish = () => {};
    answer = (uids) => new Promise((r) => (finish = () => r({ status: 200, uids })));
    const view = render(page());
    await settle();
    await reconnect(view); // the list is read again while the save is still running
    expect(lists).toHaveLength(1);
    await act(async () => finish());
    await settle();
    expect(bell()).toBe('0: ');
    await goTo(view, '/teams');
    await goTo(view, '/');
    expect(lists).toHaveLength(1);
  });

  it('waits for the loaded rows, which can have ids that the links leave out', async () => {
    rows = [row('a'), row('b')];
    omitFromLinks = ['b'];
    let open = () => {};
    listGate = new Promise((r) => (open = r));
    mockAt.pathname = '/teams';
    const view = render(page());
    await settle();
    await goTo(view, '/');
    expect(lists).toEqual([]);
    await act(async () => open());
    await settle();
    expect(lists).toEqual([['a', 'b']]);
  });

  it('rows of the next page wait for the save that is running, and go back to unread if theirs fails', async () => {
    rows = [row('a'), row('team', { link: '/teams' })];
    let finish = () => {};
    answer = (uids) =>
      uids.includes('a') ? new Promise((r) => (finish = () => r({ status: 200, uids }))) : { status: 500 };
    const view = render(page());
    await settle();
    await goTo(view, '/teams');
    expect(lists).toEqual([['a']]);
    expect(bell()).toBe('0: ');
    await act(async () => finish());
    await settle();
    expect(lists).toEqual([['a'], ['team']]);
    expect(bell()).toBe('1: team');
  });

  it('a saved row that is unread again in the API is marked again', async () => {
    rows = [row('a')];
    const view = render(page());
    await settle();
    saved.clear();
    await reconnect(view);
    expect(lists).toEqual([['a'], ['a']]);
  });

  it('a row that could not be saved is tried again when it is sent to the member again', async () => {
    rows = [row('a')];
    answer = () => ({ status: 500 });
    render(page());
    await settle();
    answer = (uids) => ({ status: 200, uids });
    act(() => mockSocket.onNew?.(row('a')));
    await settle();
    expect(lists).toEqual([['a'], ['a']]);
    expect(bell()).toBe('0: ');
  });
});
