import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

jest.mock('js-cookie', () => ({ __esModule: true, default: { get: () => '"token"' } }));
jest.mock('@/providers/PushNotificationsProvider', () => ({
  usePushNotificationsContext: () => ({ markAsRead: jest.fn(), markAllAsRead: jest.fn(), unreadCount: 12 }),
  stripHtml: (value: string) => value,
}));
const mockQueried = jest.fn();
jest.mock('@/analytics/notification.analytics', () => ({
  useNotificationAnalytics: () => ({
    onUpdatesSearchOpened: jest.fn(),
    onUpdatesSearchQueried: (...a: unknown[]) => mockQueried(...a),
  }),
}));
const mockScroll: { next?: () => void; hasMore?: boolean } = {};
jest.mock('react-infinite-scroll-component', () => ({
  __esModule: true,
  default: (props: { children: React.ReactNode; next: () => void; hasMore: boolean }) => {
    mockScroll.next = props.next;
    mockScroll.hasMore = props.hasMore;
    return <div>{props.children}</div>;
  },
}));

type Options = { limit: number; offset: number; readOnly?: boolean; unreadOnly?: boolean; search?: string };
const mockGet = jest.fn();
jest.mock('@/services/push-notifications.service', () => ({
  getNotifications: (_token: string, options: Options) => mockGet(options),
}));

import { RecentUpdatesSection } from '@/components/page/home/recent-updates/RecentUpdatesSection';

/* 12 unread, then 25 read: the first page of 10 has no read one. */
const ALL = [...Array(37)].map((_, i) => ({
  uid: `n${i}`,
  title: i < 12 ? `Fresh ${i}` : `Older ${i}`,
  description: '',
  category: 'SYSTEM',
  isRead: i >= 12,
  createdAt: '2026-12-01T00:00:00Z',
}));

const answer = ({ limit, offset, readOnly, unreadOnly, search = '' }: Options, isOldApi = false) => {
  const rows = isOldApi
    ? ALL
    : ALL.filter((n) => (readOnly ? n.isRead : !unreadOnly || !n.isRead)).filter((n) =>
        n.title.toLowerCase().includes(search.toLowerCase()),
      );
  const view = readOnly ? 'read' : unreadOnly ? 'unread' : 'all';
  return {
    notifications: rows.slice(offset, offset + limit),
    total: rows.length,
    unreadCount: 12,
    ...(isOldApi ? {} : { applied: { view, search } }),
  };
};

const open = async () => {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RecentUpdatesSection isLoggedIn />
    </QueryClientProvider>,
  );
  await screen.findByText('Fresh 0');
};
const press = (tab: string | RegExp) => fireEvent.click(screen.getByRole('tab', { name: tab }));
const search = (text: string) => {
  if (!screen.queryByPlaceholderText(/Search by team/)) {
    fireEvent.click(screen.getByRole('button', { name: 'Search updates' }));
  }
  const field = screen.getByPlaceholderText(/Search by team/);
  fireEvent.change(field, { target: { value: text } });
  fireEvent.keyUp(field, { key: 'Enter' });
};
const filteredCalls = () => mockGet.mock.calls.map(([o]) => o as Options).filter((o) => o.readOnly || o.search);

describe('RecentUpdatesSection: Read and search over all updates (LAB-3838)', () => {
  beforeEach(() => {
    mockGet.mockReset().mockImplementation(async (options: Options) => answer(options));
    mockQueried.mockReset();
  });

  it('shows the read updates though none is on the loaded page, and loads the rest on scroll', async () => {
    await open();
    press('Read');
    expect(screen.queryByText('Nothing read yet')).not.toBeInTheDocument();

    expect(await screen.findByText('Older 12')).toBeInTheDocument();
    expect(screen.queryByText('Fresh 0')).not.toBeInTheDocument();
    expect(screen.queryByText('Older 36')).not.toBeInTheDocument();

    await act(async () => mockScroll.next?.());
    expect(await screen.findByText('Older 36')).toBeInTheDocument();
    expect(mockScroll.hasMore).toBe(false);
  });

  it('finds an update that is not loaded, and reports the number of all matches once', async () => {
    await open();
    press('All');
    search('older');

    expect(await screen.findByText('Older 12')).toBeInTheDocument();
    await waitFor(() => expect(mockQueried).toHaveBeenCalledTimes(1));
    expect(mockQueried).toHaveBeenCalledWith('older', 25);
  });

  it('searches in the tab on show', async () => {
    await open();
    search('older');
    expect(await screen.findByText(/No results for/)).toBeInTheDocument();

    press('Read');
    expect(await screen.findByText('Older 12')).toBeInTheDocument();
    expect(filteredCalls().map((o) => [!!o.unreadOnly, !!o.readOnly, o.search])).toEqual([
      [true, false, 'older'],
      [false, true, 'older'],
    ]);
  });

  it('does not say "No results" for a new text before its answer', async () => {
    await open();
    press('All');
    search('nothing like this');
    expect(await screen.findByText(/No results for/)).toBeInTheDocument();

    let finish: () => void = () => {};
    mockGet.mockImplementation((o: Options) => new Promise((resolve) => (finish = () => resolve(answer(o)))));
    search('older');
    expect(screen.queryByText(/No results for/)).not.toBeInTheDocument();

    await act(async () => finish());
    expect(await screen.findByText('Older 12')).toBeInTheDocument();
  });

  it('says "Nothing read yet" only when the API has no read update', async () => {
    mockGet.mockImplementation(async (o: Options) =>
      o.readOnly ? { notifications: [], total: 0, unreadCount: 12, applied: { view: 'read', search: '' } } : answer(o),
    );
    await open();
    press('Read');
    expect(await screen.findByText('Nothing read yet')).toBeInTheDocument();
  });

  it('a failed read says so and can be tried again', async () => {
    mockGet.mockImplementation(async (o: Options) => {
      if (o.readOnly) throw new Error('500');
      return answer(o);
    });
    await open();
    press('Read');
    const again = await screen.findByRole('button', { name: 'Try again' });
    expect(screen.queryByText('Nothing read yet')).not.toBeInTheDocument();

    mockGet.mockImplementation(async (o: Options) => answer(o));
    fireEvent.click(again);
    expect(await screen.findByText('Older 12')).toBeInTheDocument();
  });

  it('with an older API it filters the loaded updates and sends no other request', async () => {
    mockGet.mockImplementation(async (o: Options) => answer(o, true));
    await open();
    press('Read');
    expect(screen.getByText('Nothing read yet')).toBeInTheDocument();

    press('All');
    search('fresh 3');
    expect(screen.getByText('Fresh 3')).toBeInTheDocument();
    expect(screen.queryByText('Fresh 0')).not.toBeInTheDocument();
    expect(mockQueried).toHaveBeenCalledWith('fresh 3', 1);
    expect(mockGet).toHaveBeenCalledTimes(1);
  });

  it('does not show the whole list as read when an older API answers the Read request', async () => {
    mockGet.mockImplementation(async (o: Options) => answer(o, !!o.readOnly));
    await open();
    press('Read');
    await waitFor(() => expect(filteredCalls()).toHaveLength(1));
    expect(await screen.findByText('Nothing read yet')).toBeInTheDocument();
  });
});
