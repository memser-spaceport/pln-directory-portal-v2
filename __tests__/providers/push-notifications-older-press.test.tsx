import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const mockSocket: { onNew?: (n: unknown) => void } = {};
jest.mock('@/hooks/usePushNotifications', () => {
  const calls = { markAsRead: jest.fn(), markAllAsRead: jest.fn() };
  return {
    usePushNotifications: (opts: { onNewNotification: (n: unknown) => void }) => {
      mockSocket.onNew = opts.onNewNotification;
      return { isConnected: true, connectionEstablished: true, error: null, ...calls };
    },
  };
});
const mockSave = jest.fn();
jest.mock('@/services/push-notifications.service', () => ({
  getUnreadLinks: jest.fn().mockResolvedValue([]),
  getNotifications: jest.fn().mockResolvedValue({
    notifications: [{ uid: 'new', title: 'new', description: '', isRead: false, category: 'SYSTEM' }],
    total: 60,
    unreadCount: 12,
  }),
  markNotificationAsRead: (...a: unknown[]) => mockSave(...a),
}));

import { PushNotificationsProvider, usePushNotificationsContext } from '@/providers/PushNotificationsProvider';

function Page() {
  const { unreadCount, markAsRead } = usePushNotificationsContext();
  return (
    <>
      <output>{unreadCount}</output>
      <button onClick={() => markAsRead('old')}>old update</button>
    </>
  );
}

/* A search result: page 1 of the filtered list. */
const KEY = ['filtered-notifications', 'all', 'old'];
let client: QueryClient;
const isOldRead = () =>
  client.getQueryData<{ pages: { notifications: { isRead: boolean }[] }[] }>(KEY)?.pages[0].notifications[0].isRead;
const press = () => act(async () => void fireEvent.click(screen.getByText('old update')));
const count = () => screen.getByRole('status').textContent;

/* LAB-3838: the provider holds the newest 50, and search shows updates that are not among them. */
describe('a press on an unread update that is not among the newest 50', () => {
  let errors: jest.SpyInstance;
  beforeEach(async () => {
    errors = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    mockSave.mockReset().mockResolvedValue(undefined);
    client = new QueryClient();
    client.setQueryData(KEY, { pages: [{ notifications: [{ uid: 'old', isRead: false }] }], pageParams: [0] });
    await act(async () => {
      render(
        <QueryClientProvider client={client}>
          <PushNotificationsProvider authToken="tok" enabled>
            <Page />
          </PushNotificationsProvider>
        </QueryClientProvider>,
      );
    });
    expect(count()).toBe('12');
  });
  afterEach(() => errors.mockRestore());

  it('saves it once, lowers the count once and shows the row as read', async () => {
    await press();
    await press();
    expect(mockSave.mock.calls).toEqual([['tok', 'old']]);
    expect(count()).toBe('11');
    expect(isOldRead()).toBe(true);
  });

  it('a failed save puts both back, and the next press tries again', async () => {
    mockSave.mockRejectedValueOnce(new Error('500'));
    await press();
    expect(count()).toBe('12');
    expect(isOldRead()).toBe(false);

    await press();
    expect(mockSave).toHaveBeenCalledTimes(2);
    expect(count()).toBe('11');
  });
});
