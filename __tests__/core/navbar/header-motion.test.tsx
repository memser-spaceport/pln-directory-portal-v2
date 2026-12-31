/**
 * LAB-3652: the framer-motion parts of the header (notification bell, updates panel, highlights bar, sign-up dialog)
 * do not move for a visitor who asks for reduced motion, and move as before otherwise.
 */
import '@testing-library/jest-dom';
import React from 'react';
import { render, waitFor } from '@testing-library/react';

import { NotificationBell } from '@/components/core/NotificationBell';
import { UpdatesPanel } from '@/components/core/UpdatesPanel';
import { HighlightsBar } from '@/components/core/navbar/components/HighlightsBar';
import { Signup } from '@/components/core/navbar/components/Signup';

let mockReduced = false;
let mockUnread = 0;
const mockStart = jest.fn();
let mockMotion: Array<Record<string, any>> = [];

jest.mock('framer-motion', () => {
  const element =
    (Tag: 'div' | 'span') =>
    // eslint-disable-next-line react/display-name
    (props: any) => {
      mockMotion.push(props);
      return <Tag>{props.children}</Tag>;
    };
  const motion = { div: element('div'), span: element('span') };
  return {
    motion,
    AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    useAnimation: () => ({ start: mockStart }),
    useReducedMotion: () => mockReduced,
  };
});
jest.mock('@/providers/PushNotificationsProvider', () => ({
  usePushNotificationsContext: () => ({
    notifications: [],
    unreadCount: mockUnread,
    markAsRead: jest.fn(),
    markAllAsRead: jest.fn(),
  }),
}));
jest.mock('@/services/push-notifications/hooks/useFilteredNotifications', () => ({
  useFilteredNotifications: () => ({ isActive: false, notifications: [] }),
}));
jest.mock('@/analytics/notification.analytics', () => ({ useNotificationAnalytics: () => ({}) }));
jest.mock('@/analytics/ai-apps.analytics', () => ({ useAiAppsAnalytics: () => ({}) }));
jest.mock('@/analytics/auth.analytics', () => ({ useAuthAnalytics: () => ({}) }));
jest.mock('@/components/page/sign-up/components/SignupWizard', () => ({ SignupWizard: () => null }));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams('dialog=signup'),
}));

/** The parts that enter and leave. A `PillSwitch` pill (the Updates view switch, LAB-3481) has a `layoutId`: it slides
 * between options and has no entrance, so it is checked on its own. */
const entering = () => mockMotion.filter((props) => !props.layoutId);

const panel = () => (
  <UpdatesPanel open notifications={[]} unreadCount={0} onClose={jest.fn()} onMarkAsRead={jest.fn()} />
);

beforeEach(() => {
  mockMotion = [];
  mockReduced = false;
  mockUnread = 0;
  mockStart.mockClear();
});

/** Renders the bell, then raises the unread count, which shakes it. */
function raiseUnread() {
  const view = render(<NotificationBell isLoggedIn={false} />);
  mockUnread = 2;
  mockMotion = [];
  view.rerender(<NotificationBell isLoggedIn={false} />);
  return mockMotion.find((props) => 'initial' in props)!;
}

describe('header framer-motion under reduced motion (LAB-3652)', () => {
  it('the bell does not shake and its badge does not pop', () => {
    mockReduced = true;
    const badge = raiseUnread();
    expect(mockStart).not.toHaveBeenCalled();
    expect(badge.initial).toBe(false);
    expect(badge.transition).toEqual({ duration: 0 });
  });

  it('otherwise the bell shakes and its badge springs in', () => {
    const badge = raiseUnread();
    expect(mockStart).toHaveBeenCalledTimes(1);
    expect(badge.initial).toEqual({ scale: 0 });
    expect(badge.transition).toEqual({ type: 'spring', stiffness: 500, damping: 15 });
  });

  it.each([
    ['updates panel', panel],
    ['highlights bar', () => <HighlightsBar>bar</HighlightsBar>],
    ['sign-up dialog', () => <Signup />],
  ])('the %s appears and leaves at once', async (_, element) => {
    mockReduced = true;
    render(element());
    // The sign-up dialog downloads its form first (LAB-3835).
    await waitFor(() => expect(entering().length).toBeGreaterThan(0));
    for (const props of entering()) {
      expect(props.initial).toBe(false);
      expect(props.transition.duration).toBe(0);
      expect(props.transition.delay ?? 0).toBe(0);
    }
    // A switch's pill jumps instead of sliding.
    for (const props of mockMotion.filter((p) => p.layoutId)) expect(props.transition.duration).toBe(0);
  });

  it('otherwise the updates panel fades and scales in over 150ms', () => {
    render(panel());
    expect(entering().map((p) => [p.initial, p.transition])).toEqual([
      [{ opacity: 0 }, { duration: 0.15 }],
      [
        { opacity: 0, scale: 0.95, y: -10 },
        { duration: 0.15, ease: 'easeOut' },
      ],
    ]);
  });

  it('otherwise the highlights bar fades in, then its content', () => {
    render(<HighlightsBar>bar</HighlightsBar>);
    expect(mockMotion.map((p) => [p.initial, p.transition])).toEqual([
      ['hidden', { duration: 0.3 }],
      [{ opacity: 0 }, { delay: 0.5, duration: 0.5 }],
    ]);
  });

  it('otherwise the sign-up dialog fades in over 500ms', async () => {
    render(<Signup />);
    await waitFor(() => expect(entering().length).toBeGreaterThan(0));
    expect(mockMotion.at(-1)).toMatchObject({ initial: 'hidden', transition: { duration: 0.5 } });
  });
});
