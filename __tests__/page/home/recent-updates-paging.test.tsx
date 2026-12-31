import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

jest.mock('js-cookie', () => ({ __esModule: true, default: { get: () => '"token"' } }));
jest.mock('@/analytics/notification.analytics', () => {
  const analytics = new Proxy({}, { get: () => () => undefined });
  return { useNotificationAnalytics: () => analytics };
});
const mockSocket: { onCount?: (p: { unreadCount: number }) => void } = {};
jest.mock('@/hooks/usePushNotifications', () => {
  const calls = { markAsRead: jest.fn(), markAllAsRead: jest.fn() };
  return {
    usePushNotifications: (opts: { onCountUpdate: (p: { unreadCount: number }) => void }) => {
      mockSocket.onCount = opts.onCountUpdate;
      return { isConnected: true, connectionEstablished: true, error: null, ...calls };
    },
  };
});
const mockScroll: { next?: () => void; hasMore?: boolean } = {};
jest.mock('react-infinite-scroll-component', () => ({
  __esModule: true,
  default: (props: { children: React.ReactNode; next: () => void; hasMore: boolean }) => {
    mockScroll.next = props.next;
    mockScroll.hasMore = props.hasMore;
    return <div>{props.children}</div>;
  },
}));

type Options = { limit: number; offset?: number; readOnly?: boolean; unreadOnly?: boolean; search?: string };
const mockApi = { get: jest.fn(), saveOne: jest.fn(), saveAll: jest.fn() };
jest.mock('@/services/push-notifications.service', () => ({
  getUnreadLinks: jest.fn().mockResolvedValue([]),
  getNotifications: (_token: string, options: unknown) => mockApi.get(options),
  markNotificationAsRead: (_token: string, id: string) => mockApi.saveOne(id),
  markAllNotificationsAsRead: () => mockApi.saveAll(),
}));

import { RecentUpdatesSection } from '@/components/page/home/recent-updates/RecentUpdatesSection';
import { PushNotificationsProvider } from '@/providers/PushNotificationsProvider';

/* The API with its state: unread first, then as listed. */
let all: { uid: string; title: string; description: string; category: string; isRead: boolean; createdAt: string }[];
const setRows = (unread: number, read: number) => {
  all = [...Array(unread + read)].map((_, i) => ({
    uid: `n${i}`,
    title: `Update ${i}.`,
    description: '',
    category: 'SYSTEM',
    isRead: i >= unread,
    createdAt: '2026-12-01T00:00:00Z',
  }));
};
const answer = ({ limit, offset = 0, readOnly, unreadOnly, search = '' }: Options) => {
  const rows = [...all.filter((n) => !n.isRead), ...all.filter((n) => n.isRead)]
    .filter((n) => (readOnly ? n.isRead : !unreadOnly || !n.isRead))
    .filter((n) => n.title.toLowerCase().includes(search));
  return {
    notifications: rows.slice(offset, offset + limit).map((n) => ({ ...n })),
    total: rows.length,
    unreadCount: all.filter((n) => !n.isRead).length,
    applied: { view: readOnly ? 'read' : unreadOnly ? 'unread' : 'all', search },
  };
};
/** Holds the requests that match, until `finish()`. */
const hold = (matches: (o: Options) => boolean) => {
  const waiting: (() => void)[] = [];
  mockApi.get.mockImplementation((o: Options) =>
    matches(o) ? new Promise((resolve) => waiting.push(() => resolve(answer(o)))) : Promise.resolve(answer(o)),
  );
  return async () => {
    mockApi.get.mockImplementation(async (o: Options) => answer(o));
    await act(async () => waiting.forEach((go) => go()));
  };
};

const settle = () => act(async () => void (await new Promise((r) => setTimeout(r, 20))));
const open = async () => {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <PushNotificationsProvider authToken="tok" enabled>
        <RecentUpdatesSection isLoggedIn />
      </PushNotificationsProvider>
    </QueryClientProvider>,
  );
  await settle();
};
const tab = async (name: string | RegExp) => {
  fireEvent.click(screen.getByRole('tab', { name }));
  await settle();
};
const search = async (text: string) => {
  fireEvent.click(screen.getByRole('button', { name: 'Search updates' }));
  const field = screen.getByPlaceholderText(/Search by team/);
  fireEvent.change(field, { target: { value: text } });
  fireEvent.keyUp(field, { key: 'Enter' });
  await settle();
};
const scroll = async () => {
  await act(async () => void mockScroll.next?.());
  await settle();
};
const shown = () => screen.queryAllByText(/^Update \d+\.$/).map((e) => e.textContent);

describe('RecentUpdatesSection: rows that change while the list is open (LAB-3838)', () => {
  let errors: jest.SpyInstance;
  beforeEach(() => {
    errors = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    mockApi.get.mockReset().mockImplementation(async (o: Options) => answer(o));
    mockApi.saveOne.mockReset().mockImplementation(async (id: string) => {
      all = all.map((n) => (n.uid === id ? { ...n, isRead: true } : n));
    });
    mockApi.saveAll.mockReset().mockImplementation(async () => {
      all = all.map((n) => ({ ...n, isRead: true }));
    });
  });
  afterEach(() => errors.mockRestore());

  const pressFirst = () => act(async () => void fireEvent.click(screen.getByText('Update 0.')));

  it('a press on a search result does not make the next page skip a row', async () => {
    setRows(30, 20);
    await open();
    await tab('All');
    await search('update');
    await pressFirst();
    await settle();
    await scroll();
    await scroll();
    expect(new Set(shown()).size).toBe(50);
    expect(mockScroll.hasMore).toBe(false);
  });

  it('nor when the member scrolls while the list is asked again', async () => {
    setRows(30, 20);
    await open();
    await tab('All');
    await search('update');
    const finish = hold((o) => !!o.search && !o.offset);
    await pressFirst();
    await settle();
    await act(async () => void mockScroll.next?.());
    await finish();
    await settle();
    expect(shown()).toHaveLength(40);
    await scroll();
    expect(new Set(shown()).size).toBe(50);
  });

  it('"Mark all as read" on an empty Read tab shows the read rows at once', async () => {
    setRows(15, 0);
    await open();
    await tab('Read');
    expect(screen.getByText('Nothing read yet')).toBeInTheDocument();

    let saved = () => {};
    mockApi.saveAll.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          saved = () => {
            all = all.map((n) => ({ ...n, isRead: true }));
            resolve();
          };
        }),
    );
    const finish = hold((o) => !!o.readOnly);
    fireEvent.click(screen.getByRole('button', { name: 'Mark all as read' }));
    await settle();
    expect(screen.queryByText('Nothing read yet')).not.toBeInTheDocument();
    expect(shown()).toHaveLength(10);

    await act(async () => saved());
    await settle();
    expect(screen.queryByText('Nothing read yet')).not.toBeInTheDocument();
    await finish();
    await waitFor(() => expect(shown()).toHaveLength(15));
  });

  it('an old empty answer does not say "Nothing read yet" while the list is asked again', async () => {
    setRows(15, 0);
    await open();
    await tab('Read');
    await tab('All');
    all = all.map((n) => ({ ...n, isRead: n.uid === 'n14' }));
    const finish = hold((o) => !!o.readOnly);
    await tab('Read');
    expect(screen.queryByText('Nothing read yet')).not.toBeInTheDocument();
    await finish();
    expect(await screen.findByText('Update 14.')).toBeInTheDocument();
  });

  it('"Mark all as read" in another tab loads the filtered list again', async () => {
    setRows(15, 0);
    await open();
    await tab('Read');
    all = all.map((n) => ({ ...n, isRead: true }));
    await act(async () => mockSocket.onCount?.({ unreadCount: 0 }));
    await waitFor(() => expect(shown()).toHaveLength(15));
  });

  it('a failed Read request keeps the read rows of the loaded page and can be tried again', async () => {
    setRows(5, 40);
    await open();
    mockApi.get.mockRejectedValue(new Error('500'));
    await tab('Read');
    expect(shown()).toHaveLength(5);

    mockApi.get.mockImplementation(async (o: Options) => answer(o));
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await settle();
    expect(shown()).toHaveLength(20);
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  it('after a failed refresh "Try again" asks for the list from its start', async () => {
    setRows(5, 0);
    await open();
    await tab('All');
    await search('update');
    mockApi.get.mockRejectedValue(new Error('500'));
    await pressFirst();
    await settle();
    expect(shown()).toHaveLength(5);

    mockApi.get.mockReset().mockImplementation(async (o: Options) => answer(o));
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await settle();
    expect(mockApi.get).toHaveBeenCalledTimes(1);
    expect(mockApi.get).toHaveBeenCalledWith(expect.objectContaining({ search: 'update', offset: 0 }));
  });

  it('a pressed search result leaves the Unread tab and does not come back', async () => {
    setRows(5, 0);
    await open();
    await search('update 0');
    await pressFirst();
    await settle();
    expect(shown()).toEqual([]);
    expect(screen.getByText(/No results for/)).toBeInTheDocument();
  });

  it.each([
    ['Read', 0, 45, 20],
    ['All', 45, 0, 10],
  ])('a failed next page in %s says so under the rows and can be tried again', async (name, unread, read, size) => {
    setRows(unread, read);
    await open();
    await tab(name);
    expect(shown()).toHaveLength(size);
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();

    mockApi.get.mockRejectedValue(new Error('500'));
    await scroll();
    expect(shown()).toHaveLength(size);
    expect(screen.getByText('Updates did not load')).toBeInTheDocument();

    mockApi.get.mockImplementation(async (o: Options) => answer(o));
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await settle();
    expect(shown()).toHaveLength(size * 2);
    expect(screen.queryByText('Updates did not load')).not.toBeInTheDocument();
  });
});
