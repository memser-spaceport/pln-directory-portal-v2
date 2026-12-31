import '@testing-library/jest-dom';
import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';

import { NotificationItem } from '@/components/core/UpdatesPanel/NotificationItem';
import { PushNotificationsProvider, usePushNotificationsContext } from '@/providers/PushNotificationsProvider';
import { getNotifications, getUnreadLinks, markNotificationsAsRead } from '@/services/push-notifications.service';
import type { PushNotification } from '@/types/push-notifications.types';

/*
 * LAB-3751: notices about events in a member's calendars, in the shape the backend sends them
 * (`pl-event-calendar-notice.ts`). They link to `/events/all?event=<uid>` or `/events/calendars`. Each is read when its
 * own event is open, not when All Events is.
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
const mockSocket: { onNew?: (n: PushNotification) => void } = {};
jest.mock('@/hooks/usePushNotifications', () => {
  const calls = { markAsRead: jest.fn(), markAllAsRead: jest.fn() };
  return {
    usePushNotifications: (opts: { onNewNotification: (n: PushNotification) => void }) => {
      mockSocket.onNew = opts.onNewNotification;
      return { isConnected: true, connectionEstablished: true, error: null, ...calls };
    },
  };
});
jest.mock('@/services/push-notifications.service', () => ({
  getUnreadLinks: jest.fn(),
  getNotifications: jest.fn(),
  markNotificationAsRead: jest.fn(),
  markNotificationsAsRead: jest.fn(),
  markAllNotificationsAsRead: jest.fn(),
}));

const notice = (uid: string, over: Partial<PushNotification> = {}): PushNotification => ({
  id: uid,
  uid,
  category: 'EVENT',
  isPublic: false,
  title: `New event: ${uid}`,
  description: 'Apr 10 in Lisbon.',
  link: `/events/all?event=${uid}`,
  linkText: 'View event',
  metadata: { trigger: 'event-calendar', change: 'NEW', eventUid: uid },
  isRead: false,
  createdAt: new Date().toISOString(),
  ...over,
});
/** An event that is gone has no page, so its notice opens the member's calendars. */
const removed = notice('gone', {
  title: 'Demo Night was removed from Events',
  link: '/events/calendars',
  linkText: 'View calendars',
  metadata: { trigger: 'event-calendar', change: 'CANCELLED', eventUid: 'gone' },
});

function Unread() {
  const { notifications, unreadCount } = usePushNotificationsContext();
  const uids = notifications.filter((n) => !n.isRead).map((n) => n.id);
  return <output>{`${unreadCount}: ${uids.join(' ')}`}</output>;
}
const page = () => (
  <PushNotificationsProvider authToken="tok" enabled>
    <Unread />
  </PushNotificationsProvider>
);
const unread = () => screen.getByRole('status').textContent;

/** Opens the app somewhere else with the three notices unread, then goes to `pathname`. */
async function goTo(pathname: string, search = '') {
  Object.assign(mockAt, { pathname: '/teams', search: '' });
  const view = render(page());
  await waitFor(() => expect(unread()).toBe('3: e1 e2 gone'));
  Object.assign(mockAt, { pathname, search });
  await act(async () => view.rerender(page()));
}

beforeEach(() => {
  jest.clearAllMocks();
  const notifications = [notice('e1'), notice('e2'), removed];
  (markNotificationsAsRead as jest.Mock).mockImplementation(async (_token: string, uids: string[]) => uids);
  (getNotifications as jest.Mock).mockResolvedValue({ notifications, unreadCount: 3, total: 3 });
  (getUnreadLinks as jest.Mock).mockResolvedValue(notifications.map((n) => ({ uid: n.uid, link: n.link })));
});

describe('Notices about events in calendars', () => {
  it('All Events leaves them unread', async () => {
    await goTo('/events/all', 'focus=FA3');
    expect(unread()).toBe('3: e1 e2 gone');
    expect(markNotificationsAsRead).not.toHaveBeenCalled();
  });

  it('opening one event reads its notice only', async () => {
    await goTo('/events/all', 'focus=FA3&event=e1');
    await waitFor(() => expect(unread()).toBe('2: e2 gone'));
    expect((markNotificationsAsRead as jest.Mock).mock.calls).toEqual([['tok', ['e1']]]);
  });

  it('one that comes while All Events is open is listed, unread', async () => {
    await goTo('/events/all');
    act(() => mockSocket.onNew?.(notice('e3')));
    expect(unread()).toBe('4: e3 e1 e2 gone');
    expect(markNotificationsAsRead).not.toHaveBeenCalled();
  });

  it('the Calendars page reads the one that links to it', async () => {
    await goTo('/events/calendars');
    await waitFor(() => expect(unread()).toBe('2: e1 e2'));
  });

  it('show as Events, with the backend’s words and link', () => {
    render(
      <>
        <NotificationItem notification={notice('e1')} onNotificationClick={jest.fn()} />
        <NotificationItem
          notification={removed}
          onNotificationClick={jest.fn()}
          variant="page"
          backTo="/recent-updates"
        />
      </>,
    );
    const [event, calendars] = screen.getAllByRole('link');
    expect(event).toHaveAttribute('href', '/events/all?event=e1');
    expect(event).toHaveTextContent(/^EventsNew event: e1Apr 10 in Lisbon\..*View event$/);
    expect(calendars).toHaveAttribute('href', '/events/calendars?backTo=%2Frecent-updates');
    expect(calendars).toHaveTextContent(/^EventsDemo Night was removed from EventsApr 10 in Lisbon\..*View calendars$/);
  });
});
