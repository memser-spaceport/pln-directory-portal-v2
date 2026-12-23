import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

/* LAB-3247 (task 1.1): `/events/all` renders the native page only with both flags on; otherwise the iframe, as before. */

const flags = { page: false, drawer: true, calendars: true };
jest.mock('@/utils/events-page', () => ({
  get SHOW_EVENT_CALENDARS() {
    return flags.calendars;
  },
  get SHOW_EVENTS_PAGE_V2() {
    return flags.page;
  },
}));
jest.mock('@/utils/event-drawer', () => ({
  get SHOW_EVENT_DRAWER() {
    return flags.drawer;
  },
}));

const cookies = { userInfo: null as { uid: string } | null, authToken: '' };
jest.mock('@/utils/next-helpers', () => ({ getCookiesFromHeaders: async () => cookies }));
jest.mock('@/components/page/events/schedule-section', () => ({
  __esModule: true,
  default: () => <iframe title="events app" />,
}));

const loads = { events: jest.fn(), city: jest.fn() };
jest.mock('@/services/events/all-events.service', () => ({
  getAllEventsPageEvents: () => loads.events(),
  getMemberProfileCity: (...a: unknown[]) => loads.city(...a),
}));
// The header's "run by N teams and N people" (LAB-3654) reads the contributors' cached copy.
const mockContributors = jest.fn();
jest.mock('@/services/events/contributors.service', () => ({ getEventContributors: () => mockContributors() }));
const mockSwitch = jest.fn();
// The browser's own read of an unknown switch has its own test (calendar-notifications-answer.test.tsx).
jest.mock('@/services/events/hooks/useCalendarNotificationsAnswer', () => ({
  useCalendarNotificationsAnswer: (fromServer: unknown) => fromServer,
}));
jest.mock('@/services/events/calendar-notifications.server', () => ({
  readCalendarNotifications: () => mockSwitch(),
}));
jest.mock('@/components/page/events/all-events/AllEventsPage', () => {
  const { useCalendarNotifications } = jest.requireActual(
    '@/components/page/events/calendars/CalendarNotificationsContext',
  );
  const Switch = () => <span data-testid="switch">{JSON.stringify(useCalendarNotifications())}</span>;
  return {
    AllEventsPage: (props: {
      memberCity: unknown;
      signedIn: boolean;
      serverNow: number;
      initialQuery?: string;
      contributors?: unknown;
    }) => (
      <div
        data-testid="all-events"
        data-signed-in={String(props.signedIn)}
        data-contributors={JSON.stringify(props.contributors)}
        data-city={String(props.memberCity)}
        data-server-now={String(props.serverNow)}
        data-initial-query={String(props.initialQuery)}
      >
        <Switch />
      </div>
    ),
  };
});

import Route from '@/app/events/all/page';
import { CONTRIBUTORS_BODY } from '@/services/events/contributors.fixtures';

const Page = (query: Record<string, string | string[]> = {}) => Route({ searchParams: Promise.resolve(query) });

beforeEach(() => {
  loads.events.mockResolvedValue({ ok: true, items: [] });
  loads.city.mockResolvedValue('Lisbon');
  flags.calendars = true;
  mockSwitch.mockReset().mockResolvedValue({ inApp: true, email: false });
  mockContributors.mockReset().mockResolvedValue(CONTRIBUTORS_BODY);
  cookies.userInfo = null;
  cookies.authToken = '';
});

it('keeps the iframe with the flag off', async () => {
  flags.page = false;
  render(await Page());
  expect(screen.getByTitle('events app')).toBeInTheDocument();
  expect(screen.queryByTestId('all-events')).toBeNull();
  expect(loads.events).not.toHaveBeenCalled();
});

it('keeps the iframe when the drawer flag is off', async () => {
  flags.page = true;
  flags.drawer = false;
  render(await Page());
  expect(screen.getByTitle('events app')).toBeInTheDocument();
  flags.drawer = true;
});

it('renders the native page with the flag on, and asks for no member signed out', async () => {
  flags.page = true;
  render(await Page());
  expect(screen.getByTestId('all-events')).toHaveAttribute('data-signed-in', 'false');
  expect(document.querySelector('iframe')).toBeNull();
  expect(loads.city).not.toHaveBeenCalled();
});

describe('the calendar notifications switch (LAB-3705)', () => {
  const given = () => JSON.parse(screen.getByTestId('switch').textContent as string);
  beforeEach(() => {
    flags.page = true;
  });

  it('is read on the server and provided to the page', async () => {
    render(await Page());
    expect(given()).toEqual({ inApp: true, email: false });
  });

  it('unknown reaches the page as unknown, not as off (LAB-3751)', async () => {
    mockSwitch.mockResolvedValue('unknown');
    render(await Page());
    expect(given()).toBe('unknown');
  });

  it('is off and not asked for with calendars off', async () => {
    flags.calendars = false;
    render(await Page());
    expect(given()).toEqual({ inApp: false, email: false });
    expect(mockSwitch).not.toHaveBeenCalled();
  });
});

it('reads a signed-in member’s city with their token', async () => {
  flags.page = true;
  cookies.userInfo = { uid: 'm1' };
  cookies.authToken = 'tok';
  render(await Page());
  expect(loads.city).toHaveBeenCalledWith('m1', 'tok');
  expect(screen.getByTestId('all-events')).toHaveAttribute('data-city', 'Lisbon');
});

it('hands the page a link to Past as it read it, without the open event, and nothing of any other address (LAB-3418)', async () => {
  flags.page = true;
  const read = async (query: Record<string, string | string[]>) => {
    const { unmount } = render(await Page(query));
    const initialQuery = screen.getByTestId('all-events').getAttribute('data-initial-query');
    unmount();
    return initialQuery;
  };
  expect(await read({ when: 'past', year: '2025', city: 'Paris', view: 'map', event: 'e1', utm_source: 'x' })).toBe(
    'view=map&when=past&year=2025&city=Paris',
  );
  expect(await read({})).toBe('');
  expect(await read({ view: 'schedule' })).toBe('');
  expect(await read({ when: 'past', view: 'schedule' })).toBe('');
  // LAB-3665: the Schedule view by its old name.
  expect(await read({ view: 'calendar' })).toBe('');
  expect(await read({ when: 'past', view: 'calendar' })).toBe('');
  expect(await read({ year: '2025', city: 'Paris' })).toBe('');
});

it('hands the page the server’s clock, for the Live pills of the first render (LAB-3425)', async () => {
  flags.page = true;
  jest.useFakeTimers({ now: new Date('2030-12-01T10:00:00Z') });
  const page = await Page();
  jest.useRealTimers();
  render(page);
  expect(screen.getByTestId('all-events')).toHaveAttribute('data-server-now', String(Date.UTC(2030, 11, 1, 10)));
});

describe('the header’s contributor counts (LAB-3654)', () => {
  const contributorsOf = () => JSON.parse(screen.getByTestId('all-events').getAttribute('data-contributors') as string);

  it('hands the page the tiles’ totals, signed out and signed in', async () => {
    flags.page = true;
    const { unmount } = render(await Page());
    // The fixture has 5 people and 3 teams, as the tiles count them (toContributorsSummary).
    expect(contributorsOf()).toEqual({ teams: 3, people: 5 });
    unmount();
    cookies.userInfo = { uid: 'm1' };
    cookies.authToken = 'tok';
    render(await Page());
    expect(contributorsOf()).toEqual({ teams: 3, people: 5 });
    expect(mockContributors).toHaveBeenCalledTimes(2);
  });

  it('hands the page null when the contributors fail, and still renders the events', async () => {
    flags.page = true;
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    mockContributors.mockRejectedValue(new Error('Contributors responded with 502'));
    try {
      render(await Page());
      expect(contributorsOf()).toBeNull();
      expect(screen.getByTestId('all-events')).toHaveAttribute('data-signed-in', 'false');
    } finally {
      error.mockRestore();
    }
  });

  describe('a slow read never holds the page (1000 ms)', () => {
    beforeEach(() => {
      flags.page = true;
      jest.useFakeTimers();
    });
    afterEach(() => jest.useRealTimers());

    /** Starts the page and says, after each step of the fake clock, whether it has rendered yet. */
    const start = () => {
      const state = { done: false };
      const page = Page().then((element) => {
        state.done = true;
        return element;
      });
      return { state, page };
    };

    it('renders without the counts after 1000 ms when the read never answers', async () => {
      mockContributors.mockReturnValue(new Promise(() => {}));
      const { state, page } = start();
      await jest.advanceTimersByTimeAsync(999);
      expect(state.done).toBe(false);
      await jest.advanceTimersByTimeAsync(1);
      expect(state.done).toBe(true);
      render(await page);
      expect(contributorsOf()).toBeNull();
    });

    it('keeps the counts when they answer at 900 ms, and leaves no timer behind', async () => {
      mockContributors.mockReturnValue(new Promise((resolve) => setTimeout(() => resolve(CONTRIBUTORS_BODY), 900)));
      const { state, page } = start();
      await jest.advanceTimersByTimeAsync(900);
      expect(state.done).toBe(true);
      render(await page);
      expect(contributorsOf()).toEqual({ teams: 3, people: 5 });
      expect(jest.getTimerCount()).toBe(0);
    });

    it('a read that fails after the page has rendered is handled', async () => {
      const unhandled = jest.fn();
      process.on('unhandledRejection', unhandled);
      const error = jest.spyOn(console, 'error').mockImplementation(() => {});
      try {
        mockContributors.mockReturnValue(
          new Promise((_, reject) => setTimeout(() => reject(new Error('Contributors responded with 502')), 1500)),
        );
        const { state, page } = start();
        await jest.advanceTimersByTimeAsync(1000);
        expect(state.done).toBe(true);
        render(await page);
        expect(contributorsOf()).toBeNull();
        await jest.advanceTimersByTimeAsync(600);
        jest.useRealTimers();
        for (let i = 0; i < 3; i++) await new Promise((resolve) => setTimeout(resolve, 0));
        expect(unhandled).not.toHaveBeenCalled();
      } finally {
        process.off('unhandledRejection', unhandled);
        error.mockRestore();
      }
    });
  });

  it('never asks for them with the flag off (the iframe has no header of its own)', async () => {
    flags.page = false;
    render(await Page());
    expect(mockContributors).not.toHaveBeenCalled();
  });
});
