import React from 'react';
import { useCurrentUserStore } from '@/services/auth/store';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import { CalendarNotificationsProvider } from '@/components/page/events/calendars/CalendarNotificationsContext';
import { CalendarPage, calendarEmbedPath } from '@/components/page/events/calendars/CalendarPage/CalendarPage';
import { CalendarsPage, calendarCities } from '@/components/page/events/calendars/CalendarsPage/CalendarsPage';
import { allEventsItem, namedHosts } from '@/services/events/all-events.fixtures';
import { filterEvents, readFilters } from '@/services/events/all-events.filters';
import type { AllEventsItem } from '@/services/events/all-events.types';
import { useCalendarModalStore } from '@/services/events/calendar-modal.store';
import type { CalendarNotificationsAnswer, EventCalendar, MyEventCalendars } from '@/services/events/calendars.types';

/*
 * LAB-3667: the Calendars page (`/events/calendars`) and a calendar's own page (a focus area's, or a custom calendar's),
 * behind NEXT_PUBLIC_SHOW_EVENT_CALENDARS. Counts are All Events' own filter; Follow goes through the member's follows;
 * the owner edits and deletes; Share copies the page's link or embeds the calendar's filters.
 */

const flags = { calendars: true };
jest.mock('@/utils/events-page', () => ({
  ...jest.requireActual('@/utils/events-page'),
  get SHOW_EVENT_CALENDARS() {
    return flags.calendars;
  },
}));

const router = { push: jest.fn(), replace: jest.fn(), prefetch: jest.fn(), refresh: jest.fn(), back: jest.fn() };
jest.mock('next/navigation', () => ({
  useRouter: () => router,
  usePathname: () => '/events/calendars',
  useSearchParams: () => new URLSearchParams(window.location.search),
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
jest.mock('next/dynamic', () => () => {
  const Drawer = (props: { eventUid: string | null }) => <div data-testid="drawer" data-uid={props.eventUid ?? ''} />;
  return Drawer;
});
const eventsAnalytics = { onEventsEmbedCodeCopied: jest.fn(), onEventsEmbedLinkCopied: jest.fn() };
jest.mock('@/analytics/events.analytics', () => ({ useEventsAnalytics: () => eventsAnalytics }));
const calendarAnalytics = {
  onCalendarDeleted: jest.fn(),
  onCalendarFollowed: jest.fn(),
  onCalendarUnfollowed: jest.fn(),
  onCalendarsPageViewed: jest.fn(),
  onCalendarViewed: jest.fn(),
  onCalendarLinkCopied: jest.fn(),
  onCalendarEmbedOpened: jest.fn(),
};
jest.mock('@/analytics/event-calendars.analytics', () => ({
  ...jest.requireActual('@/analytics/event-calendars.analytics'),
  useEventCalendarsAnalytics: () => calendarAnalytics,
}));
jest.mock('@/hooks/useOneTimeCallout', () => ({ useOneTimeCallout: () => ({ open: false, dismiss: jest.fn() }) }));
jest.mock('@/services/events/hooks/useMyUpcomingEventUids', () => ({ useMyUpcomingEventUids: () => ({ data: [] }) }));
jest.mock('@/services/events/hooks/useEventSubmission', () => ({
  useHostSuggestions: () => ({ data: undefined, isError: false }),
}));
const past = { items: [] as AllEventsItem[] };
jest.mock('@/services/events/hooks/usePastEvents', () => ({
  usePastEvents: () => ({ data: past.items, isError: false, isFetching: false, refetch: jest.fn() }),
}));
jest.mock('@/services/events/hooks/useMyPastEventUids', () => ({ useMyPastEventUids: () => ({ data: [] }) }));
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQueryClient: () => ({ setQueryData: jest.fn() }),
}));
jest.mock('@/services/events/hooks/useEventDrawerQueries', () => ({ usePrefetchEventDetail: () => jest.fn() }));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
// The member's own calendar email setting (LAB-3751): what the toast reads, and who asked for it.
const memberEmails = {
  setting: undefined as undefined | { calendarUpdateEmailsEnabled: boolean; calendars: [] },
  uids: [] as (string | null | undefined)[],
  // The uids it was asked to read for (enabled calls only).
};
jest.mock('@/services/members/hooks/useGetCalendarUpdateEmailsSetting', () => ({
  useGetCalendarUpdateEmailsSetting: (uid: string | null | undefined, enabled = true) => {
    if (!enabled) return { data: undefined };
    memberEmails.uids.push(uid);
    return { data: memberEmails.setting };
  },
}));
// The browser's own read of an unknown switch has its own test (calendar-notifications-answer.test.tsx).
jest.mock('@/services/events/hooks/useCalendarNotificationsAnswer', () => ({
  useCalendarNotificationsAnswer: (fromServer: unknown) => fromServer,
}));
const goToLogin = jest.fn();
jest.mock('@/components/core/login/utils/loginRedirect', () => ({ useLoginRedirect: () => goToLogin }));
const { toast } = jest.requireMock('@/components/core/ToastContainer');

const api = {
  mine: undefined as MyEventCalendars | undefined,
  calendar: undefined as EventCalendar | undefined,
  follow: jest.fn(),
  unfollow: jest.fn(),
  remove: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
};
const mutation = (fn: jest.Mock) => ({
  mutate: (vars: unknown, opts?: { onSuccess?: (r: unknown) => void; onError?: (e: unknown) => void }) => {
    Promise.resolve()
      .then(() => fn(vars))
      .then(
        (r) => opts?.onSuccess?.(r),
        (e) => opts?.onError?.(e),
      );
  },
  isPending: false,
});
jest.mock('@/services/events/hooks/useEventCalendars', () => ({
  useEventFacets: () => ({ data: undefined, isError: false }),
  useMyEventCalendars: (enabled = true) => ({ data: enabled ? api.mine : undefined }),
  useEventCalendar: () => ({ data: api.calendar }),
  useFollowCalendarTarget: () => mutation(api.follow),
  useUnfollowCalendarTarget: () => mutation(api.unfollow),
  useDeleteEventCalendar: () => mutation(api.remove),
  useCreateEventCalendar: () => mutation(api.create),
  useUpdateEventCalendar: () => mutation(api.update),
}));

const SERVER_TODAY = '2026-12-17';

/** An event on `day` (to `endDay`), its start and end on those days, so the page's clock files it where it belongs. */
const ev = (uid: string, name: string, day: string, over: Partial<AllEventsItem> = {}, endDay = day) =>
  allEventsItem({
    uid,
    name,
    startDay: day,
    endDay,
    startDate: `${day}T09:00:00.000Z`,
    endDate: `${endDay}T18:00:00.000Z`,
    ...over,
  });

function sample(): AllEventsItem[] {
  return [
    ev('a1', 'AI Berlin', '2030-12-03', { city: 'Berlin', focusAreas: ['FA3'] }),
    ev('a2', 'AI Lisbon', '2030-12-05', { city: 'Lisbon', focusAreas: ['FA3'], hosts: namedHosts('PL Venture') }),
    ev('r1', 'Rights Lisbon', '2030-12-08', { city: 'Lisbon', focusAreas: ['FA1'], tags: ['privacy'] }),
    ev('n1', 'Neuro Paris', '2030-12-20', { city: 'Paris', focusAreas: ['FA4'] }),
    // Online: no city row, though its gathering names one.
    ev('o1', 'Neuro online', '2030-12-21', { city: 'Zoomtown', mode: 'Virtual', focusAreas: ['FA4'] }),
  ];
}
const pastSample = () => [
  ev('p1', 'AI Berlin 2020', '2020-05-03', { city: 'Berlin', focusAreas: ['FA3'] }),
  ev('p2', 'Rights 2020', '2020-06-03', { city: 'Lisbon', focusAreas: ['FA1'] }),
];

// The browser build of react-dom/server needs MessageChannel, which jsdom has not.
const { renderToString } = require('react-dom/server.node');

/** The backend's switch (LAB-3751), as the route provides it. Off unless a test turns it on. */
const OFF: CalendarNotificationsAnswer = { inApp: false, email: false };
const ON: CalendarNotificationsAnswer = { inApp: true, email: false };
let notifications: CalendarNotificationsAnswer = OFF;
const withSwitch = (page: React.ReactElement) => (
  <CalendarNotificationsProvider value={notifications}>{page}</CalendarNotificationsProvider>
);

const NOTHING: MyEventCalendars = { created: [], followed: { focusAreas: [], cities: [], calendars: [] } };
const calendar = (over: Partial<EventCalendar> = {}): EventCalendar => ({
  uid: 'AbCdEfGhIjKlMnOpQrStUv',
  name: 'Lisbon AI',
  description: 'AI meetups in Lisbon.',
  filters: { focus: ['FA3'], city: ['Lisbon'], host: ['PL Venture'], topic: ['ai'] },
  visibility: 'PRIVATE',
  owner: { uid: 'm1', name: 'Me', image: null },
  isOwner: true,
  isFollowed: false,
  createdAt: '2030-11-01T00:00:00.000Z',
  updatedAt: '2030-11-01T00:00:00.000Z',
  ...over,
});

beforeEach(() => {
  jest.clearAllMocks();
  flags.calendars = true;
  api.mine = NOTHING;
  api.calendar = undefined;
  api.follow.mockImplementation((v: { target: { type: string; value: string } }) => ({ ...v.target, following: true }));
  api.unfollow.mockImplementation((v: { target: { type: string; value: string } }) => ({
    ...v.target,
    following: false,
  }));
  api.remove.mockResolvedValue({ deleted: true });
  past.items = pastSample();
  useCalendarModalStore.setState({ modal: null });
  window.history.replaceState(null, '', '/events/calendars');
  window.localStorage.clear();
  notifications = OFF;
});

const flush = () => act(async () => void (await Promise.resolve()));

/* ---------------------------------------------------------------- The Calendars page */

function renderCalendars(over: Partial<React.ComponentProps<typeof CalendarsPage>> = {}) {
  return render(
    withSwitch(
      <CalendarsPage
        result={{ ok: true, items: sample() }}
        signedIn
        memberCity={null}
        serverTodayIso={SERVER_TODAY}
        {...over}
      />,
    ),
  );
}

const PAGE_LINE =
  "Subscribe to a calendar to keep it in Your calendars and open it any time. You won't get emails about new events.";
const FOLLOW_LINE = "Subscribing keeps this calendar in Your calendars. You won't get emails about new events.";

/** "Your calendars" with none: its title and text; the icon tile above them. */
const emptyState = () => {
  const box = screen.getByTestId('your-calendars-empty');
  expect(box.firstElementChild?.querySelector('svg')).not.toBeNull();
  return Array.from(box.querySelectorAll('p')).map((p) => p.textContent);
};
const BELL = 'M4 11.5V7.5a4 4 0 1 1 8 0v4l1 1H3l1-1Z';
const PLUS = 'M8 3.5v9M3.5 8h9';
const CHECK = 'M13.25 4.75 6.5 11.5 2.75 7.75';
const iconOf = (button: HTMLElement) => button.querySelector('svg path')?.getAttribute('d');
const intro = () => screen.queryByRole('region', { name: INTRO[0][0] });
const toastText = () => {
  const { container, unmount } = render(<div>{toast.success.mock.lastCall[0]}</div>);
  const text = container.textContent;
  unmount();
  return text;
};
const INTRO = [
  [
    'Welcome to Calendars',
    'A calendar is a set of events that share a focus area, a city or a host. Here is how they work.',
  ],
  [
    'Subscribe to get notified',
    'Press Subscribe on any calendar below. We’ll notify you when it adds an event, or when one of its events changes, like a new date or venue.',
  ],
  [
    'Find them next to the events',
    'Calendars you subscribe to are listed in Your calendars, beside the events list on All Events. Open one to see only its events.',
  ],
  [
    'Make your own',
    'Create a calendar from any mix of focus areas, cities and hosts. It stays private unless you share it.',
  ],
];

describe('Calendars page, notifications on (LAB-3705)', () => {
  beforeEach(() => {
    notifications = ON;
  });

  it('opens with the intro in place of the line, and says what subscribing gives', () => {
    renderCalendars();
    expect(intro()).toBeInTheDocument();
    // The intro says the line's sentence, so not both.
    expect(document.querySelector('header p')).toBeNull();
    expect(emptyState()).toEqual([
      'No calendars yet',
      'Subscribe to a calendar to get notified when it adds an event or an event in it changes. Find one below by focus area or city, or create your own from any mix of focus areas, cities and hosts.',
    ]);
    expect(document.body.textContent).not.toMatch(/email/i);
  });

  it('steps through the intro; Got it closes it, for good in this browser', () => {
    const first = renderCalendars();
    const card = intro() as HTMLElement;
    const shown = () => [within(card).getByRole('heading').textContent, card.querySelector('p')?.textContent];
    INTRO.forEach((step, i) => {
      expect(shown()).toEqual(step);
      expect(within(card).getByRole('button', { name: `Step ${i + 1} of 4: ${step[0]}` })).toHaveAttribute(
        'aria-current',
        'step',
      );
      if (i < 3) fireEvent.click(within(card).getByRole('button', { name: 'Next' }));
    });
    // A dash goes back to its step.
    fireEvent.click(within(card).getByRole('button', { name: /^Step 2 of 4/ }));
    expect(shown()).toEqual(INTRO[1]);
    fireEvent.click(within(card).getByRole('button', { name: /^Step 4 of 4/ }));
    expect(within(card).queryByRole('button', { name: 'Next' })).toBeNull();
    fireEvent.click(within(card).getByRole('button', { name: 'Got it' }));

    expect(card).not.toBeInTheDocument();
    expect(document.querySelector('header p')?.textContent).toBe(
      'Subscribe to a calendar to get notified about its new events and changes to existing ones. Find one below, or create your own.',
    );
    // The button that had the focus is gone: the title takes it.
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();

    first.unmount();
    renderCalendars();
    expect(intro()).toBeNull();
    expect(document.querySelector('header p')).not.toBeNull();
  });

  it('draws the sheet and the copy anew at each step, so they play in again; the rest of the card stays', () => {
    renderCalendars();
    const card = intro() as HTMLElement;
    const parts = () => ['.sheetFront', '.copy', '.sheetBack1', '[aria-live]'].map((x) => card.querySelector(x));
    const before = parts();
    expect(before).not.toContain(null);
    fireEvent.click(within(card).getByRole('button', { name: 'Next' }));
    expect(parts().map((el, i) => el === before[i])).toEqual([false, false, true, true]);
  });

  it('✕ closes the intro at any step, for good', () => {
    const first = renderCalendars();
    fireEvent.click(screen.getByRole('button', { name: 'Close introduction' }));
    expect(intro()).toBeNull();
    first.unmount();
    renderCalendars();
    expect(intro()).toBeNull();
  });

  it('with the browser’s storage blocked the intro shows, and still closes', () => {
    const get = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const set = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    renderCalendars();
    fireEvent.click(screen.getByRole('button', { name: 'Close introduction' }));
    expect(intro()).toBeNull();
    get.mockRestore();
    set.mockRestore();
  });

  it('is not in the server’s HTML, so a member who closed it never sees it flash', () => {
    const html = renderToString(
      withSwitch(
        <CalendarsPage
          result={{ ok: true, items: sample() }}
          signedIn
          memberCity={null}
          serverTodayIso={SERVER_TODAY}
        />,
      ),
    );
    expect(html).not.toContain('Welcome to Calendars');
    expect(html).toContain('Subscribe to a calendar to get notified about its new events');
  });

  it('has a bell on Subscribe and the check on Subscribed, and the toast says you will be notified', async () => {
    api.mine = { ...NOTHING, followed: { focusAreas: ['FA3'], cities: [], calendars: [] } };
    renderCalendars();
    const card = screen.getAllByTestId('focus-area-card')[2];
    expect(iconOf(within(card).getByRole('button', { name: 'Subscribed to AI & Robotics' }))).toBe(CHECK);
    const subscribe = screen.getByRole('button', { name: 'Subscribe to Neurotech' });
    expect(iconOf(subscribe)).toBe(BELL);
    expect(subscribe.textContent).toBe('Subscribe');
    fireEvent.click(subscribe);
    await flush();
    expect(toastText()).toBe("You're subscribed to Neurotech. You'll get notified about new events and changes.");
  });
});

describe('Calendars page, notifications and calendar emails on (LAB-3751 v2)', () => {
  beforeEach(() => {
    notifications = { inApp: true, email: true };
    memberEmails.setting = undefined;
    useCurrentUserStore.setState({ currentUser: { uid: 'member-1' } as never });
  });
  afterEach(() => useCurrentUserStore.setState({ currentUser: null }));

  it('the intro’s Subscribe step and the empty state say a weekly email comes too', () => {
    renderCalendars();
    const card = intro() as HTMLElement;
    fireEvent.click(within(card).getByRole('button', { name: 'Next' }));
    expect(within(card).getByRole('heading').textContent).toBe('Subscribe to get notified');
    expect(card.querySelector('p')?.textContent).toBe(
      'Press Subscribe on any calendar below. We’ll notify you when it adds an event, or when one of its events changes, like a new date or venue. You’ll also get a weekly email, and events coming up soon right away.',
    );
    expect(emptyState()[1]).toContain('plus a weekly email');
    expect(document.body.textContent).not.toMatch(/won.t get emails/);
  });

  it('with the intro closed, the page line says it', () => {
    window.localStorage.setItem('directory:calendarsIntroClosed', 'true');
    renderCalendars();
    expect(intro()).toBeNull();
    expect(document.querySelector('header p')?.textContent).toBe(
      'Subscribe to a calendar to get notified about its new events and changes to existing ones, and a weekly email with them. Find one below, or create your own.',
    );
    window.localStorage.removeItem('directory:calendarsIntroClosed');
  });

  it('the toast says it while the member’s own setting is on or not loaded', async () => {
    renderCalendars();
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe to Neurotech' }));
    await flush();
    expect(toastText()).toBe(
      "You're subscribed to Neurotech. You'll get notified about new events and changes, and a weekly email.",
    );
    memberEmails.setting = { calendarUpdateEmailsEnabled: true, calendars: [] };
    toast.success.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe to Digital Human Rights' }));
    await flush();
    expect(toastText()).toMatch(/and a weekly email\.$/);
    expect(memberEmails.uids).toContain('member-1');
  });

  it('the toast drops the email once it knows the member turned event emails off; the page line does not', async () => {
    memberEmails.setting = { calendarUpdateEmailsEnabled: false, calendars: [] };
    renderCalendars();
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe to Neurotech' }));
    await flush();
    expect(toastText()).toBe("You're subscribed to Neurotech. You'll get notified about new events and changes.");
    expect(emptyState()[1]).toContain('plus a weekly email');
  });

  it('a calendar’s page: the note says it', () => {
    renderCalendar();
    expect(
      within(header()).getByText(
        'Subscribers get notified when this calendar adds an event or an event in it changes, and get a weekly email with them.',
      ),
    ).toBeInTheDocument();
  });
});

describe('the switch flips while the page is open (LAB-3751 review G)', () => {
  it('keeps the page below mounted, so its state survives', () => {
    const Child = () => {
      const [n, setN] = React.useState(0);
      return <button onClick={() => setN(n + 1)}>state {n}</button>;
    };
    const ui = (on: boolean) => (
      <CalendarNotificationsProvider value={{ inApp: on, email: on }}>
        <Child />
      </CalendarNotificationsProvider>
    );
    const { rerender } = render(ui(true));
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('button').textContent).toBe('state 1');
    rerender(ui(false));
    expect(screen.getByRole('button').textContent).toBe('state 1');
    rerender(ui(true));
    expect(screen.getByRole('button').textContent).toBe('state 1');
  });
});

describe('the member’s own email setting is read only while calendars email (LAB-3751 v2)', () => {
  beforeEach(() => {
    memberEmails.uids = [];
  });
  it.each([[{ inApp: true, email: false }], [{ inApp: false, email: true }], [{ inApp: false, email: false }]])(
    '%j: not read',
    (value) => {
      notifications = value;
      renderCalendars();
      expect(memberEmails.uids).toEqual([]);
    },
  );
});

describe('Calendars page, notifications off (LAB-3705)', () => {
  it('has no intro, the plus on Subscribe, and a toast that promises nothing', async () => {
    renderCalendars();
    expect(intro()).toBeNull();
    const subscribe = screen.getByRole('button', { name: 'Subscribe to Neurotech' });
    expect(iconOf(subscribe)).toBe(PLUS);
    fireEvent.click(subscribe);
    await flush();
    expect(toastText()).toBe("You're subscribed to Neurotech.");
    expect(document.body.textContent).not.toMatch(/notif/i);
  });

  it('the email switch alone turns nothing on', () => {
    notifications = { inApp: false, email: true };
    renderCalendars();
    expect(intro()).toBeNull();
    expect(screen.getByText(PAGE_LINE)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/notif/i);
  });
});

describe('Calendars page, the switch unknown (LAB-3751)', () => {
  beforeEach(() => {
    notifications = 'unknown';
    memberEmails.uids = [];
  });

  it('claims nothing about notices or emails, either way', async () => {
    renderCalendars();
    expect(document.querySelector('header p')?.textContent).toBe(
      'Subscribe to a calendar to keep it in Your calendars and open it any time.',
    );
    expect(intro()).toBeNull();
    expect(emptyState()).toEqual([
      'Nothing here yet',
      'Subscribe to a focus area or a city below, or create your own from any mix of focus areas, cities and hosts.',
    ]);
    const subscribe = screen.getByRole('button', { name: 'Subscribe to Neurotech' });
    expect(iconOf(subscribe)).toBe(PLUS);
    fireEvent.click(subscribe);
    await flush();
    expect(toastText()).toBe("You're subscribed to Neurotech.");
    expect(document.body.textContent).not.toMatch(/notif|email/i);
    expect(memberEmails.uids).toEqual([]);
  });

  it('keeps the owner’s Subscribe on their own calendar', () => {
    api.mine = { ...NOTHING, created: [calendar({ isFollowed: true })] };
    renderCalendars();
    expect(
      within(screen.getByTestId('your-calendars')).getByRole('button', { name: 'Subscribed to Lisbon AI' }),
    ).toBeInTheDocument();
  });
});

describe('Calendars page', () => {
  it('shows Your calendars, Focus areas and Cities in that order, with what a calendar does and no Curated', () => {
    renderCalendars();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Your calendars ',
      'Focus areas',
      'Cities',
    ]);
    expect(screen.getByRole('heading', { level: 1, name: 'Calendars' })).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/Curated|tell you when a new event matches/);
    // LAB-3705: today's words in the prototype's empty state (icon, title, text).
    expect(emptyState()).toEqual([
      'Nothing here yet',
      'Subscribe to a focus area or a city below, or create your own from any mix of focus areas, cities and hosts.',
    ]);
    expect(screen.getByText(PAGE_LINE)).toBeInTheDocument();
    expect(calendarAnalytics.onCalendarsPageViewed).toHaveBeenCalledTimes(1);
    expect(calendarAnalytics.onCalendarsPageViewed).toHaveBeenCalledWith({ signed_in: true });
  });

  it('lists the created calendars with who can see them and their count, then every follow, with a count badge', () => {
    api.mine = {
      created: [
        calendar(),
        calendar({
          uid: 'u2',
          name: 'Members neuro',
          visibility: 'MEMBERS',
          filters: { focus: ['FA4'], city: [], host: [], topic: [] },
        }),
      ],
      followed: {
        focusAreas: ['FA1'],
        cities: ['Berlin'],
        calendars: [calendar({ uid: 'u3', name: 'Ada’s list', isOwner: false, visibility: 'LINK', isFollowed: true })],
      },
    };
    renderCalendars();
    const yours = screen.getByTestId('your-calendars');
    const rows = within(yours).getAllByRole('listitem');
    expect(rows.map((r) => within(r).getByRole('link').getAttribute('title'))).toEqual([
      'Lisbon AI',
      'Members neuro',
      'Ada’s list',
      'Digital Human Rights',
      'Berlin',
    ]);
    // Lisbon AI is FA3, Lisbon, PL Venture and #ai: no upcoming event has all four.
    expect(rows[0]).toHaveTextContent('Private · Nothing upcoming yet');
    expect(rows[0].querySelector('[class*="visibility"] svg')).not.toBeNull();
    expect(rows[1].querySelector('[class*="visibility"] svg')).toBeNull();
    expect(rows[1]).toHaveTextContent('Members · 2 upcoming');
    expect(rows[0].querySelector('a')).toHaveAttribute('href', '/events/calendars/AbCdEfGhIjKlMnOpQrStUv');
    expect(rows[3].querySelector('a')).toHaveAttribute('href', '/events/calendars/focus-areas/digital-human-rights');
    expect(rows[4].querySelector('a')).toHaveAttribute('href', '/events/all?city=Berlin');
    // Created calendars are kept, not followed; the follows carry Following.
    expect(within(rows[0]).queryByRole('button')).toBeNull();
    expect(within(rows[2]).getByRole('button', { name: 'Subscribed to Ada’s list' })).toBeInTheDocument();
    expect(within(rows[3]).getByRole('button', { name: 'Subscribed to Digital Human Rights' })).toBeInTheDocument();
    expect(within(rows[4]).getByRole('button', { name: 'Subscribed to Berlin' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Your calendars/ })).toHaveTextContent('Your calendars 5');
    expect(screen.queryByText(/Nothing here yet/)).toBeNull();
  });

  it('shows the four focus areas with their description, All Events’ count and next date, each opening its page', () => {
    renderCalendars();
    const cards = screen.getAllByTestId('focus-area-card');
    expect(cards.map((c) => c.querySelector('a')?.getAttribute('href'))).toEqual([
      '/events/calendars/focus-areas/digital-human-rights',
      '/events/calendars/focus-areas/economies-governance',
      '/events/calendars/focus-areas/ai-robotics',
      '/events/calendars/focus-areas/neurotech',
    ]);
    const items = sample();
    const count = (code: string) =>
      filterEvents(
        items,
        {
          search: '',
          going: false,
          featured: false,
          mode: [],
          access: [],
          focus: [code],
          city: [],
          host: [],
          topic: [],
        },
        new Set(),
      ).length;
    expect([count('FA1'), count('FA2'), count('FA3'), count('FA4')]).toEqual([1, 0, 2, 2]);
    expect(cards[0]).toHaveTextContent('Digital Human Rights');
    expect(cards[0]).toHaveTextContent('Privacy, censorship resistance and digital identity');
    expect(cards[0]).toHaveTextContent('1 upcoming · next Dec 8');
    expect(cards[1]).toHaveTextContent('Nothing upcoming yet');
    expect(cards[2]).toHaveTextContent('2 upcoming · next Dec 3');
    expect(cards[3]).toHaveTextContent('2 upcoming · next Dec 20');
    // LAB-3705: the word on the button, not only its name.
    expect(within(cards[2]).getByRole('button', { name: 'Subscribe to AI & Robotics' }).textContent).toBe('Subscribe');
  });

  it('lists every city with upcoming events, busiest first, the member’s city first as Near you, opening All Events', () => {
    renderCalendars({ memberCity: 'Paris, France' });
    const rows = within(screen.getByTestId('calendar-cities')).getAllByRole('listitem');
    expect(rows.map((r) => r.querySelector('a')?.getAttribute('title'))).toEqual(['Paris', 'Lisbon', 'Berlin']);
    expect(rows[0]).toHaveTextContent('Near you · 1 upcoming');
    expect(rows[1]).toHaveTextContent('2 upcoming');
    expect(rows[1]).not.toHaveTextContent('Near you');
    expect(rows[1].querySelector('a')).toHaveAttribute('href', '/events/all?city=Lisbon');
    expect(screen.queryByText('Zoomtown')).toBeNull();
  });

  it('orders cities without a profile city by count, then the soonest', () => {
    expect(calendarCities(sample(), SERVER_TODAY, null).map((c) => [c.city, c.count, c.nearYou])).toEqual([
      ['Lisbon', 2, false],
      ['Berlin', 1, false],
      ['Paris', 1, false],
    ]);
    // A city whose events have all ended (not in the live list) is not there at all.
    expect(calendarCities([], SERVER_TODAY, 'Lisbon')).toEqual([]);
  });

  it('follows a focus area and a city from their cards, with the toast and the page as the source', async () => {
    renderCalendars();
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe to Neurotech' }));
    await flush();
    expect(api.follow).toHaveBeenCalledWith(expect.objectContaining({ target: { type: 'FOCUS_AREA', value: 'FA4' } }));
    expect(toast.success).toHaveBeenCalledTimes(1);
    expect(calendarAnalytics.onCalendarFollowed).toHaveBeenCalledWith({ type: 'FOCUS_AREA', source: 'calendars-page' });
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe to Lisbon' }));
    await flush();
    expect(api.follow).toHaveBeenLastCalledWith(expect.objectContaining({ target: { type: 'CITY', value: 'Lisbon' } }));
  });

  it('shows Following for what the member follows, and a press unfollows', async () => {
    api.mine = { ...NOTHING, followed: { focusAreas: ['FA3'], cities: [], calendars: [] } };
    renderCalendars();
    const card = screen.getAllByTestId('focus-area-card')[2];
    expect(within(card).getByRole('button', { name: 'Subscribed to AI & Robotics' }).textContent).toBe('Subscribed');
    fireEvent.click(within(card).getByRole('button', { name: 'Subscribed to AI & Robotics' }));
    await flush();
    expect(api.unfollow).toHaveBeenCalledWith({ target: { type: 'FOCUS_AREA', value: 'FA3' } });
    expect(calendarAnalytics.onCalendarUnfollowed).toHaveBeenCalledWith({
      type: 'FOCUS_AREA',
      source: 'calendars-page',
    });
  });

  it('unfollows from a Your calendars row, with the Calendars page as the source', async () => {
    api.mine = { ...NOTHING, followed: { focusAreas: ['FA3'], cities: ['Lisbon'], calendars: [] } };
    renderCalendars();
    const yours = screen.getByTestId('your-calendars');
    fireEvent.click(within(yours).getByRole('button', { name: 'Subscribed to AI & Robotics' }));
    await flush();
    expect(api.unfollow).toHaveBeenCalledWith({ target: { type: 'FOCUS_AREA', value: 'FA3' } });
    expect(calendarAnalytics.onCalendarUnfollowed).toHaveBeenLastCalledWith({
      type: 'FOCUS_AREA',
      source: 'calendars-page',
    });
    fireEvent.click(within(yours).getByRole('button', { name: 'Subscribed to Lisbon' }));
    await flush();
    expect(calendarAnalytics.onCalendarUnfollowed).toHaveBeenLastCalledWith({ type: 'CITY', source: 'calendars-page' });
  });

  it('Create a calendar opens the calendar modal from the Calendars page', () => {
    renderCalendars();
    fireEvent.click(screen.getByRole('button', { name: 'Create a calendar' }));
    expect(useCalendarModalStore.getState().modal).toEqual({
      mode: 'create',
      initial: { focus: [], city: [], host: [], topic: [] },
      source: 'calendars-page',
    });
    // LAB-3666's modal, mounted on this page, opens empty.
    expect(screen.getByRole('heading', { name: 'Create a calendar' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /Name/ })).toHaveValue('');
  });

  it('signed out: the page shows, and Follow and Create ask to sign in instead', async () => {
    api.mine = undefined;
    renderCalendars({ signedIn: false, memberCity: undefined });
    expect(screen.getAllByTestId('focus-area-card')).toHaveLength(4);
    expect(screen.getByText(PAGE_LINE)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe to Neurotech' }));
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe to Berlin' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create a calendar' }));
    await flush();
    expect(goToLogin).toHaveBeenCalledTimes(3);
    expect(api.follow).not.toHaveBeenCalled();
    expect(useCalendarModalStore.getState().modal).toBeNull();
  });
});

/* ---------------------------------------------------------------- A calendar's page */

const calendarPage = (over: Partial<React.ComponentProps<typeof CalendarPage>> = {}) =>
  withSwitch(
    <CalendarPage
      subject={{ type: 'focus', code: 'FA3' }}
      result={{ ok: true, items: sample() }}
      signedIn
      viewerUid="m1"
      serverNow={Date.now()}
      serverTodayIso={SERVER_TODAY}
      {...over}
    />,
  );

function renderCalendar(over: Partial<React.ComponentProps<typeof CalendarPage>> = {}) {
  return render(calendarPage(over));
}

const header = () => screen.getByRole('region', { name: /./ });
const listed = () =>
  Array.from(document.querySelectorAll('[data-event-uid]'))
    .map((el) => el.getAttribute('data-event-uid'))
    .filter((uid, i, all) => all.indexOf(uid) === i);

describe('A calendar’s page, notifications on (LAB-3705)', () => {
  const NOTIFIED_LINE = 'Subscribers get notified when this calendar adds an event or an event in it changes.';
  beforeEach(() => {
    notifications = ON;
  });

  it('a focus area: the note says subscribers get notified, and Subscribe has a bell', () => {
    renderCalendar();
    expect(within(header()).getByText(NOTIFIED_LINE)).toBeInTheDocument();
    expect(iconOf(within(header()).getByRole('button', { name: 'Subscribe to AI & Robotics' }))).toBe(BELL);
    expect(document.body.textContent).not.toMatch(/email/i);
  });

  it('a shared calendar has the note', () => {
    renderCalendar({ subject: { type: 'custom', calendar: calendar({ isOwner: false }) } });
    expect(within(header()).getByText(NOTIFIED_LINE)).toBeInTheDocument();
  });

  it('the owner’s own has the note, and Subscribed before Edit, Delete and Share, which turns it off (LAB-3751)', async () => {
    renderCalendar({ subject: { type: 'custom', calendar: calendar({ isFollowed: true, visibility: 'MEMBERS' }) } });
    expect(within(header()).getByText(NOTIFIED_LINE)).toBeInTheDocument();
    const buttons = within(header()).getAllByRole('button');
    expect(buttons.map((b) => b.getAttribute('aria-label') ?? b.textContent)).toEqual([
      'Subscribed to Lisbon AI',
      'Edit',
      'Delete',
      'Share',
    ]);
    fireEvent.click(buttons[0]);
    await flush();
    expect(api.unfollow).toHaveBeenCalledWith({ target: { type: 'EVENT_CALENDAR', value: 'AbCdEfGhIjKlMnOpQrStUv' } });
  });

  it('the owner’s own, turned off: Subscribe with the bell', () => {
    renderCalendar({ subject: { type: 'custom', calendar: calendar({ isFollowed: false }) } });
    expect(iconOf(within(header()).getByRole('button', { name: 'Subscribe to Lisbon AI' }))).toBe(BELL);
  });
});

describe('A calendar’s page, the switch unknown (LAB-3751)', () => {
  const NEUTRAL_LINE = 'Subscribing keeps this calendar in Your calendars.';
  beforeEach(() => {
    notifications = 'unknown';
  });

  it.each([
    ['a focus area', undefined],
    ['a shared calendar', { subject: { type: 'custom' as const, calendar: calendar({ isOwner: false }) } }],
  ])('%s: the note claims no notices and no lack of them', (_what, over) => {
    renderCalendar(over);
    expect(within(header()).getByText(NEUTRAL_LINE)).toBeInTheDocument();
    expect(iconOf(within(header()).getByRole('button', { name: /^Subscribe to / }))).toBe(PLUS);
    expect(document.body.textContent).not.toMatch(/notif|email/i);
  });

  it('the owner’s own keeps Subscribe, without the note: theirs stays in Your calendars either way', () => {
    renderCalendar({ subject: { type: 'custom', calendar: calendar({ isFollowed: true }) } });
    expect(within(header()).getByRole('button', { name: 'Subscribed to Lisbon AI' })).toBeInTheDocument();
    expect(within(header()).queryByText(NEUTRAL_LINE)).toBeNull();
    expect(document.body.textContent).not.toMatch(/notif|email/i);
  });
});

describe('A focus area’s page', () => {
  it('is the focus area: its kicker, name, description, count and next date, Follow and Share, no Edit', () => {
    renderCalendar();
    const head = header();
    expect(head).toHaveTextContent('Focus area');
    expect(within(head).getByRole('heading', { level: 1 })).toHaveTextContent('AI & Robotics');
    expect(head).toHaveTextContent('Decentralized AI, agents, open models and robotics');
    expect(head).toHaveTextContent('2 live & upcoming · next Dec 3');
    expect(within(head).getByRole('link', { name: 'All events' })).toHaveAttribute('href', '/events/all');
    expect(within(head).getByRole('button', { name: 'Subscribe to AI & Robotics' })).toBeInTheDocument();
    expect(within(head).getByText(FOLLOW_LINE)).toBeInTheDocument();
    expect(within(head).getByRole('button', { name: 'Share' })).toBeInTheDocument();
    expect(within(head).queryByRole('button', { name: 'Edit' })).toBeNull();
    expect(calendarAnalytics.onCalendarViewed).toHaveBeenCalledWith({
      type: 'focus',
      signed_in: true,
      visibility: null,
      is_owner: false,
    });
    // No All Events chrome: no filter rail, pills or side cards.
    expect(screen.queryByRole('button', { name: /More filters/ })).toBeNull();
    expect(document.querySelector('[data-side-card]')).toBeNull();
  });

  it('has All Events’ side calendar with only this calendar’s days, and a day press scrolls the list there', () => {
    const scrollIntoView = jest.fn();
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollIntoView;
    // jsdom lays nothing out: every day below the top line, so the first day is at the top (as on All Events).
    const rect = jest.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ bottom: 100 } as DOMRect);
    renderCalendar();
    const nav = screen.getByRole('navigation', { name: 'Jump to a date' });
    expect(within(nav).getByText('December 2030')).toBeInTheDocument();
    // AI & Robotics: Dec 3 and 5; not Rights (Dec 8) or Neurotech (Dec 20, 21).
    expect(
      within(nav)
        .getAllByRole('button', { name: /December/ })
        .map((b) => b.textContent),
    ).toEqual(['3', '5']);
    expect(within(nav).getByRole('button', { name: 'Tuesday, December 3' })).toHaveAttribute('aria-current', 'date');
    fireEvent.click(within(nav).getByRole('button', { name: 'Thursday, December 5' }));
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    expect(scrollIntoView.mock.contexts[0]).toBe(document.querySelector('[data-list-day="2030-12-05"]'));
    expect(within(nav).getByText('2 days with events this month')).toBeInTheDocument();
    // In the list's side column, as on All Events (sticky from 1200px in its SCSS).
    expect(nav.closest('[class*="sidePane"]')).not.toBeNull();
    // No sticky head on a calendar page: what sticks rests right under the site header, as in the prototype.
    const container = nav.closest('[class*="container"]') as HTMLElement;
    expect(container.style.getPropertyValue('--events-stuck')).toBe('var(--app-header-height, 80px)');
    rect.mockRestore();
    Element.prototype.scrollIntoView = original;
  });

  it('lists only the area’s live and upcoming events, and Past its past ones, with both counts', () => {
    renderCalendar();
    expect(listed()).toEqual(['a1', 'a2']);
    const tabs = screen.getByRole('tablist', { name: 'When' });
    expect(within(tabs).getByRole('tab', { selected: true })).toHaveTextContent('Live & upcoming 2');
    expect(within(tabs).getByRole('tab', { name: /Past/ })).toHaveTextContent('Past 1');
    fireEvent.click(within(tabs).getByRole('tab', { name: /Past/ }));
    expect(listed()).toEqual(['p1']);
    expect(window.location.search).toBe('?when=past');
    fireEvent.click(within(tabs).getByRole('tab', { name: /Live/ }));
    expect(window.location.search).toBe('');
  });

  it('an empty calendar says so in its own words, with a link to All Events, on both tabs', () => {
    past.items = [];
    renderCalendar({ subject: { type: 'focus', code: 'FA1' }, result: { ok: true, items: [] } });
    const empty = () => screen.getByTestId('calendar-empty');
    expect(empty().querySelector('p')!.textContent).toBe('No upcoming events in this calendar yet.');
    expect(within(empty()).getByRole('link', { name: 'See all events' })).toHaveAttribute('href', '/events/all');
    expect(screen.queryByText(/Try another search or filter/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Show all events' })).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: /Past/ }));
    expect(empty().querySelector('p')!.textContent).toBe('No past events in this calendar.');
    expect(within(empty()).getByRole('link', { name: 'See all events' })).toHaveAttribute('href', '/events/all');
    expect(screen.queryByText(/No past events match/)).toBeNull();
  });

  it('opens on Past when the address says so', () => {
    renderCalendar({ initialPast: true });
    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent('Past');
    expect(listed()).toEqual(['p1']);
  });

  it('opens an event in the event drawer', () => {
    renderCalendar();
    fireEvent.click(screen.getAllByText('AI Lisbon')[0]);
    expect(screen.getByTestId('drawer')).toHaveAttribute('data-uid', 'a2');
  });

  it('Follow follows the area from its page; signed out it asks to sign in', async () => {
    renderCalendar();
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe to AI & Robotics' }));
    await flush();
    expect(api.follow).toHaveBeenCalledWith(expect.objectContaining({ target: { type: 'FOCUS_AREA', value: 'FA3' } }));
    expect(calendarAnalytics.onCalendarFollowed).toHaveBeenCalledWith({ type: 'FOCUS_AREA', source: 'calendar-page' });
  });

  it('signed out, Follow asks to sign in and follows nothing', async () => {
    api.mine = undefined;
    renderCalendar({ signedIn: false, viewerUid: null });
    expect(screen.getByText(FOLLOW_LINE)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe to AI & Robotics' }));
    await flush();
    expect(goToLogin).toHaveBeenCalledTimes(1);
    expect(api.follow).not.toHaveBeenCalled();
  });
});

describe('A custom calendar’s page', () => {
  it('the owner’s: Your calendar · Private with the lock, the filter summary, Edit and Delete, no Follow', () => {
    renderCalendar({
      subject: {
        type: 'custom',
        calendar: calendar({
          isFollowed: true,
          filters: { focus: ['FA3'], city: ['Lisbon'], host: [], topic: [] },
        }),
      },
    });
    const head = header();
    expect(head).toHaveTextContent('Your calendar · Private');
    expect(head.querySelector('[class*="kicker"] svg')).not.toBeNull();
    expect(within(head).getByRole('heading', { level: 1 })).toHaveTextContent('Lisbon AI');
    expect(head).toHaveTextContent('AI meetups in Lisbon.');
    expect(head).toHaveTextContent('AI & Robotics · Lisbon · 1 live & upcoming · next Dec 5');
    expect(within(head).getByRole('button', { name: 'Edit' })).toBeInTheDocument();
    expect(within(head).getByRole('button', { name: 'Delete' })).toBeInTheDocument();
    expect(within(head).queryByRole('button', { name: /Follow|Subscri/ })).toBeNull();
    // Only its owner can open a Private calendar, so it has no link or embed to share (LAB-3679).
    expect(within(head).queryByRole('button', { name: 'Share' })).toBeNull();
    expect(head).not.toHaveTextContent('emails');
    expect(listed()).toEqual(['a2']);
    expect(calendarAnalytics.onCalendarViewed).toHaveBeenCalledTimes(1);
    expect(calendarAnalytics.onCalendarViewed).toHaveBeenCalledWith({
      type: 'custom',
      signed_in: true,
      visibility: 'PRIVATE',
      is_owner: true,
    });
  });

  it('Share comes and goes with the visibility, without a reload (LAB-3679)', () => {
    const view = renderCalendar({ subject: { type: 'custom', calendar: calendar() } });
    expect(screen.queryByRole('button', { name: 'Share' })).toBeNull();
    // The modal's save writes the calendar into the cache the page reads.
    api.calendar = calendar({ visibility: 'MEMBERS' });
    view.rerender(calendarPage({ subject: { type: 'custom', calendar: calendar() } }));
    expect(within(header()).getByRole('button', { name: 'Share' })).toBeInTheDocument();
    api.calendar = calendar({ visibility: 'PRIVATE' });
    view.rerender(calendarPage({ subject: { type: 'custom', calendar: calendar() } }));
    expect(screen.queryByRole('button', { name: 'Share' })).toBeNull();
  });

  it('labels a Members or Link calendar of the owner without the lock', () => {
    renderCalendar({ subject: { type: 'custom', calendar: calendar({ visibility: 'LINK' }) } });
    expect(header()).toHaveTextContent('Your calendar · Anyone with the link');
    expect(header().querySelector('[class*="kicker"] svg')).toBeNull();
  });

  it('Edit opens the calendar modal on this calendar', () => {
    const own = calendar();
    renderCalendar({ subject: { type: 'custom', calendar: own } });
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(useCalendarModalStore.getState().modal).toEqual({ mode: 'edit', calendar: own });
    // LAB-3666's modal, mounted on this page, opens on this calendar.
    expect(screen.getByRole('heading', { name: 'Edit calendar' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /Name/ })).toHaveValue('Lisbon AI');
  });

  it('the modal’s Delete calendar also deletes and goes to the Calendars page', async () => {
    renderCalendar({ subject: { type: 'custom', calendar: calendar() } });
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete calendar' }));
    const confirm = screen.getAllByRole('button', { name: 'Delete' }).at(-1) as HTMLElement;
    fireEvent.click(confirm);
    await flush();
    await flush();
    expect(api.remove).toHaveBeenCalledWith('AbCdEfGhIjKlMnOpQrStUv');
    expect(router.push).toHaveBeenCalledWith('/events/calendars');
    expect(useCalendarModalStore.getState().modal).toBeNull();
  });

  it('Delete asks first, then deletes, says so and goes to the Calendars page', async () => {
    renderCalendar({ subject: { type: 'custom', calendar: calendar() } });
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(api.remove).not.toHaveBeenCalled();
    expect(screen.getByText('Delete Lisbon AI?')).toBeInTheDocument();
    const dialogButtons = screen.getAllByRole('button', { name: 'Delete' });
    fireEvent.click(dialogButtons[dialogButtons.length - 1]);
    await flush();
    await flush();
    expect(api.remove).toHaveBeenCalledWith('AbCdEfGhIjKlMnOpQrStUv');
    expect(toast.success).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith('/events/calendars');
    expect(calendarAnalytics.onCalendarDeleted).toHaveBeenCalledTimes(1);
  });

  it('the page’s Delete confirm is on <body>, outside the page and any inert background', () => {
    const { container } = renderCalendar({ subject: { type: 'custom', calendar: calendar() } });
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    const confirm = screen.getAllByRole('button', { name: 'Delete' }).at(-1) as HTMLElement;
    expect(container.contains(confirm)).toBe(false);
    expect(document.body.contains(confirm)).toBe(true);
    for (let el: HTMLElement | null = confirm; el; el = el.parentElement) {
      expect(el.inert || el.hasAttribute('inert')).toBe(false);
    }
  });

  it('a failed delete says so and stays on the page', async () => {
    api.remove.mockRejectedValueOnce(new Error('down'));
    renderCalendar({ subject: { type: 'custom', calendar: calendar() } });
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Delete' }).at(-1) as HTMLElement);
    await flush();
    await flush();
    expect(toast.error).toHaveBeenCalledWith('Could not delete the calendar. Try again.');
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.queryByText('Delete Lisbon AI?')).toBeNull();
  });

  it('Cancel in the Delete dialog keeps the calendar', () => {
    renderCalendar({ subject: { type: 'custom', calendar: calendar() } });
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(api.remove).not.toHaveBeenCalled();
    expect(screen.queryByText('Delete Lisbon AI?')).toBeNull();
  });

  it('another member’s shared calendar: Shared calendar · by its owner, Follow, no Edit or Delete', async () => {
    const shared = calendar({ isOwner: false, visibility: 'MEMBERS', owner: { uid: 'm2', name: 'Ada', image: null } });
    renderCalendar({ subject: { type: 'custom', calendar: shared } });
    const head = header();
    expect(head).toHaveTextContent('Shared calendar · by Ada');
    expect(within(head).getByText(FOLLOW_LINE)).toBeInTheDocument();
    expect(within(head).queryByRole('button', { name: 'Edit' })).toBeNull();
    expect(within(head).queryByRole('button', { name: 'Delete' })).toBeNull();
    fireEvent.click(within(head).getByRole('button', { name: 'Subscribe to Lisbon AI' }));
    await flush();
    expect(api.follow).toHaveBeenCalledWith({
      target: { type: 'EVENT_CALENDAR', value: 'AbCdEfGhIjKlMnOpQrStUv' },
      calendar: shared,
    });
    expect(calendarAnalytics.onCalendarFollowed).toHaveBeenCalledWith({
      type: 'EVENT_CALENDAR',
      source: 'calendar-page',
    });
    expect(calendarAnalytics.onCalendarViewed).toHaveBeenCalledWith({
      type: 'custom',
      signed_in: true,
      visibility: 'MEMBERS',
      is_owner: false,
    });
  });

  it('a shared calendar with no owner to show says Shared calendar only; a followed one shows Following', async () => {
    api.mine = {
      ...NOTHING,
      followed: { focusAreas: [], cities: [], calendars: [calendar({ isOwner: false, isFollowed: true })] },
    };
    renderCalendar({
      subject: { type: 'custom', calendar: calendar({ isOwner: false, owner: null, visibility: 'LINK' }) },
    });
    expect(header()).toHaveTextContent(/^All events\s*Shared calendarLisbon AI/);
    // The line stays, and stays true, once subscribed.
    expect(screen.getByText(FOLLOW_LINE)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Subscribed to Lisbon AI' }));
    await flush();
    expect(api.unfollow).toHaveBeenCalledWith({ target: { type: 'EVENT_CALENDAR', value: 'AbCdEfGhIjKlMnOpQrStUv' } });
    expect(calendarAnalytics.onCalendarUnfollowed).toHaveBeenCalledWith({
      type: 'EVENT_CALENDAR',
      source: 'calendar-page',
    });
  });

  it('shows the cached calendar after an edit (the name changes without a reload)', () => {
    api.calendar = calendar({ name: 'Renamed' });
    renderCalendar({ subject: { type: 'custom', calendar: calendar() } });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Renamed');
  });
});

describe('Share on a calendar’s page', () => {
  beforeEach(() => {
    Object.assign(navigator, { clipboard: { writeText: jest.fn().mockResolvedValue(undefined) } });
  });

  it('Copy link copies the calendar page’s address', async () => {
    renderCalendar({ subject: { type: 'custom', calendar: calendar({ visibility: 'MEMBERS' }) } });
    fireEvent.click(screen.getByRole('button', { name: 'Share' }));
    expect(screen.getByText(/Opens the/)).toHaveTextContent('Opens the Lisbon AI page.');
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Copy link' }));
    await waitFor(() =>
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        `${window.location.origin}/events/calendars/AbCdEfGhIjKlMnOpQrStUv`,
      ),
    );
    expect(calendarAnalytics.onCalendarLinkCopied).toHaveBeenCalledWith({ type: 'custom' });
  });

  it('Embed on a website opens the Embed dialog with the calendar’s filters in the List', async () => {
    renderCalendar({ subject: { type: 'custom', calendar: calendar({ visibility: 'MEMBERS' }) } });
    fireEvent.click(screen.getByRole('button', { name: 'Share' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Embed on a website' }));
    const dialog = await screen.findByTestId('events-embed-dialog');
    const code = within(dialog).getByText(/<iframe/).textContent as string;
    const src = new URL(code.match(/src="([^"]+)"/)![1].replace(/&amp;/g, '&'));
    expect(src.pathname).toBe('/events/embed');
    expect(Object.fromEntries(src.searchParams)).toEqual({
      focus: 'FA3',
      city: 'Lisbon',
      host: 'PL Venture',
      topic: 'ai',
    });
    expect(calendarAnalytics.onCalendarEmbedOpened).toHaveBeenCalledWith({
      type: 'custom',
      focus_count: 1,
      city_count: 1,
      host_count: 1,
      topic_count: 1,
    });
  });

  /** The Embed dialog's text, its subtitle (prototype: "<title> · Live & upcoming events") and the iframe title. */
  async function embedNames(subject: React.ComponentProps<typeof CalendarPage>['subject'], onPast = false) {
    const view = renderCalendar({ subject });
    if (onPast)
      fireEvent.click(within(screen.getByRole('tablist', { name: 'When' })).getByRole('tab', { name: /Past/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Share' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Embed on a website' }));
    const dialog = await screen.findByTestId('events-embed-dialog');
    const code = within(dialog).getByText(/<iframe/).textContent as string;
    const heading = within(dialog).getByRole('heading', { name: 'Embed these events' });
    const names = {
      dialog: dialog.textContent as string,
      subtitle: heading.parentElement!.querySelector('p')!.textContent,
      frameTitle: code.match(/title="([^"]+)"/)![1],
    };
    view.unmount();
    return names;
  }

  // A Private calendar has no Share (LAB-3679), so only Members is left to check.
  it.each(['MEMBERS'] as const)(
    'a %s calendar’s embed lists its filters as All Events does, never its name or description',
    async (visibility) => {
      const { dialog, subtitle, frameTitle } = await embedNames({ type: 'custom', calendar: calendar({ visibility }) });
      expect(frameTitle).toBe('Protocol Labs events: AI &amp; Robotics · PL Venture · Lisbon · ai');
      expect(subtitle).toBe('AI & Robotics · PL Venture · Lisbon · ai · Live & upcoming events');
      const onPast = await embedNames({ type: 'custom', calendar: calendar({ visibility }) }, true);
      expect(onPast.subtitle).toBe('AI & Robotics · PL Venture · Lisbon · ai · Past events');
      expect(dialog).not.toContain('Lisbon AI');
      expect(dialog).not.toContain('AI meetups in Lisbon.');
    },
  );

  it('a Link calendar’s embed and a focus area’s carry their name', async () => {
    const link = await embedNames({ type: 'custom', calendar: calendar({ visibility: 'LINK', isOwner: false }) });
    expect(link.frameTitle).toBe('Protocol Labs events: Lisbon AI');
    expect(link.subtitle).toBe('Lisbon AI · Live & upcoming events');
    const focus = await embedNames({ type: 'focus', code: 'FA4' });
    expect(focus.frameTitle).toBe('Protocol Labs events: Neurotech');
    expect(focus.subtitle).toBe('Neurotech · Live & upcoming events');
    expect((await embedNames({ type: 'focus', code: 'FA4' }, true)).subtitle).toBe('Neurotech · Past events');
  });

  it('the embed path carries every list, the values encoded as All Events writes them, and Past', () => {
    const filters = { focus: ['FA1', 'FA3'], city: ['San Francisco', 'A|B'], host: ['PL'], topic: [] };
    const path = calendarEmbedPath(filters, true);
    expect(path).toBe('/events/embed?focus=FA1%7CFA3&city=San+Francisco%7CA%257CB&host=PL&when=past');
    // The embed reads back exactly the calendar's lists.
    const read = readFilters(new URLSearchParams(path.split('?')[1]));
    expect({ focus: read.focus, city: read.city, host: read.host, topic: read.topic }).toEqual(filters);
    expect(calendarEmbedPath({ focus: ['FA4'], city: [], host: [], topic: [] }, false)).toBe('/events/embed?focus=FA4');
  });
});
