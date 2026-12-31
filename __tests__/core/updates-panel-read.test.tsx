import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

jest.mock('js-cookie', () => ({ __esModule: true, default: { get: () => '"token"' } }));
const mockAnalytics = { onNotificationBellClicked: jest.fn() };
jest.mock('@/analytics/notification.analytics', () => ({ useNotificationAnalytics: () => mockAnalytics }));
jest.mock('@/hooks/usePushNotifications', () => {
  const socket = { connectionEstablished: true, error: null, markAsRead: jest.fn(), markAllAsRead: jest.fn() };
  return { usePushNotifications: () => socket };
});
const mockGet = jest.fn();
jest.mock('@/services/push-notifications.service', () => ({
  getUnreadLinks: jest.fn().mockResolvedValue([]),
  getNotifications: (_token: string, options: unknown) => mockGet(options),
}));

import { NotificationBell } from '@/components/core/NotificationBell';
import { PushNotificationsProvider } from '@/providers/PushNotificationsProvider';

type Options = { limit: number; offset?: number; readOnly?: boolean };
const rows = (unread: number, read: number) =>
  [...Array(unread + read)].map((_, i) => ({
    uid: `n${i}`,
    title: i < unread ? `Fresh ${i}` : `Older ${i}`,
    description: '',
    category: 'SYSTEM',
    isRead: i >= unread,
    createdAt: '2026-12-01T00:00:00Z',
  }));
const api =
  (all: ReturnType<typeof rows>, isOldApi = false) =>
  async ({ limit, offset = 0, readOnly }: Options) => {
    const list = readOnly && !isOldApi ? all.filter((n) => n.isRead) : all;
    return {
      notifications: list.slice(offset, offset + limit),
      total: list.length,
      unreadCount: all.filter((n) => !n.isRead).length,
      ...(isOldApi ? {} : { applied: { view: readOnly ? 'read' : 'all', search: '' } }),
    };
  };

const openRead = async () => {
  await act(async () => {
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <PushNotificationsProvider authToken="tok" enabled>
          <NotificationBell isLoggedIn />
        </PushNotificationsProvider>
      </QueryClientProvider>,
    );
  });
  fireEvent.click(screen.getByRole('button', { name: /^Notifications/ }));
  fireEvent.click(screen.getByRole('tab', { name: 'Read' }));
};
const readCalls = () => mockGet.mock.calls.filter(([o]) => (o as Options).readOnly).length;

/* LAB-3838: the bell has the newest 50 updates, unread first. */
describe('the Read tab of the bell panel', () => {
  beforeEach(() => mockGet.mockReset());

  it('shows the read updates that are behind 50 unread ones', async () => {
    mockGet.mockImplementation(api(rows(50, 3)));
    await openRead();
    expect(screen.queryByText('Nothing read yet')).not.toBeInTheDocument();
    expect(await screen.findByText('Older 50')).toBeInTheDocument();
    expect(screen.queryByText('Fresh 0')).not.toBeInTheDocument();
  });

  it('adds them to the few read ones it has, each once', async () => {
    mockGet.mockImplementation(api(rows(48, 5)));
    await openRead();
    expect(screen.getByText('Older 48')).toBeInTheDocument();
    expect(await screen.findByText('Older 52')).toBeInTheDocument();
    expect(screen.getAllByText(/^Older/)).toHaveLength(5);
  });

  it('says "Nothing read yet" when the API has none', async () => {
    mockGet.mockImplementation(api(rows(60, 0)));
    await openRead();
    expect(await screen.findByText('Nothing read yet')).toBeInTheDocument();
  });

  it('a failed request says so and can be tried again', async () => {
    const good = api(rows(50, 3));
    mockGet.mockImplementation(async (o: Options) => {
      if (o.readOnly) throw new Error('500');
      return good(o);
    });
    await openRead();
    const again = await screen.findByRole('button', { name: 'Try again' });
    expect(screen.queryByText('Nothing read yet')).not.toBeInTheDocument();
    mockGet.mockImplementation(good);
    fireEvent.click(again);
    expect(await screen.findByText('Older 50')).toBeInTheDocument();
  });

  it.each([
    ['an older API', rows(50, 3), true, 'Nothing read yet'],
    ['all updates in the bell', rows(5, 0), false, 'Nothing read yet'],
    ['enough read ones in the bell', rows(5, 60), false, 'Older 5'],
  ])('sends no request with %s', async (_name, all, isOldApi, text) => {
    mockGet.mockImplementation(api(all, isOldApi));
    await openRead();
    expect(screen.getByText(text)).toBeInTheDocument();
    await waitFor(() => expect(readCalls()).toBe(0));
  });
});
