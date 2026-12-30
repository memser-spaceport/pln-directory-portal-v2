import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { AllEventsPage, type AllEventsPageProps } from '@/components/page/events/all-events/AllEventsPage';
import { CalendarNotificationsProvider } from '@/components/page/events/calendars/CalendarNotificationsContext';
import { useAllEventsFilterStore } from '@/services/events/all-events-filters.store';
import { allEventsItem as item, namedHosts } from '@/services/events/all-events.fixtures';
import { useCalendarModalStore } from '@/services/events/calendar-modal.store';
import type { CalendarNotificationsAnswer, EventCalendar, MyEventCalendars } from '@/services/events/calendars.types';

/*
 * LAB-3663 / LAB-3666: calendars on All Events, behind NEXT_PUBLIC_SHOW_EVENT_CALENDARS. Flag off, nothing new shows.
 * Flag on: the view header (a combination: Save as calendar or Saved as), the "Your calendars" card, where one
 * subscribes (LAB-3808), "Save as calendar" in the chips bar and the calendar modal.
 */

const flags = { calendars: true };
// The member's own calendar email setting (LAB-3751): read for the toast while calendars email.
// The browser's own read of an unknown switch has its own test (calendar-notifications-answer.test.tsx).
jest.mock('@/services/events/hooks/useCalendarNotificationsAnswer', () => ({
  useCalendarNotificationsAnswer: (fromServer: unknown) => fromServer,
}));
jest.mock('@/services/members/hooks/useGetCalendarUpdateEmailsSetting', () => ({
  useGetCalendarUpdateEmailsSetting: () => ({
    data: { calendarUpdateEmailsEnabled: true, calendars: [] },
  }),
}));
jest.mock('@/utils/events-page', () => ({
  ...jest.requireActual('@/utils/events-page'),
  get SHOW_EVENT_CALENDARS() {
    return flags.calendars;
  },
}));

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), prefetch: jest.fn(), refresh: jest.fn() }),
  usePathname: () => '/events/all',
  useSearchParams: () => new URLSearchParams(window.location.search),
}));
jest.mock('next/dynamic', () => () => () => null);
// The real Link prefetches in the browser unless told not to; here `prefetch` is readable on the anchor.
jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ prefetch, children, ...rest }: { prefetch?: boolean; children?: React.ReactNode }) => (
    <a data-prefetch={String(prefetch)} {...rest}>
      {children}
    </a>
  ),
}));
jest.mock('@/components/page/events/EventDrawer/EventDrawer', () => ({ EventDrawer: () => null }));
jest.mock('@/analytics/events.analytics', () => ({
  useEventsAnalytics: () => new Proxy({}, { get: () => jest.fn() }),
}));
const calendarAnalytics = {
  onCalendarCreated: jest.fn(),
  onCalendarEdited: jest.fn(),
  onCalendarDeleted: jest.fn(),
  onCalendarFollowed: jest.fn(),
  onCalendarUnfollowed: jest.fn(),
  onCalendarSaveOpened: jest.fn(),
  onCalendarsCardClicked: jest.fn(),
};
jest.mock('@/analytics/event-calendars.analytics', () => ({
  ...jest.requireActual('@/analytics/event-calendars.analytics'),
  useEventCalendarsAnalytics: () => calendarAnalytics,
}));
jest.mock('@/hooks/useOneTimeCallout', () => ({ useOneTimeCallout: () => ({ open: false, dismiss: jest.fn() }) }));
const going = { uids: [] as string[] };
jest.mock('@/services/events/hooks/useMyUpcomingEventUids', () => ({
  useMyUpcomingEventUids: (enabled: boolean) => ({ data: enabled ? going.uids : undefined }),
}));
jest.mock('@/components/page/events/contributors/EventContributorsSection', () => ({
  EventContributorsSection: () => null,
}));
jest.mock('@/services/events/hooks/usePastEvents', () => ({ usePastEvents: () => ({ data: [] }) }));
jest.mock('@/services/events/hooks/useMyPastEventUids', () => ({ useMyPastEventUids: () => ({ data: [] }) }));
// The lede's browser fallback (LAB-3654) reads the tiles' query; not under test here.
jest.mock('@/services/events/hooks/useContributorsSummary', () => ({
  useContributorsSummary: () => ({ data: undefined }),
}));
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQueryClient: () => ({ setQueryData: jest.fn() }),
}));
jest.mock('@/services/events/hooks/useEventDrawerQueries', () => ({ usePrefetchEventDetail: () => jest.fn() }));
jest.mock('@/components/page/events/all-events/LocationDialog', () => ({ LocationDialog: () => null }));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('react-calendar', () => ({ __esModule: true, default: () => null }));
const goToLogin = jest.fn();
jest.mock('@/components/core/login/utils/loginRedirect', () => ({ useLoginRedirect: () => goToLogin }));
const { toast } = jest.requireMock('@/components/core/ToastContainer');

/** The calendars API hooks: "mine" as the test sets it, and the writes as spies. */
const api = {
  mine: undefined as MyEventCalendars | undefined,
  mineError: false,
  mineEnabled: [] as boolean[],
  follow: jest.fn(),
  unfollow: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};
const mutation = (fn: jest.Mock) => ({
  mutate: (vars: unknown, opts?: { onSuccess?: (r: unknown) => void; onError?: (e: unknown) => void }) => {
    Promise.resolve(fn(vars)).then(
      (r) => opts?.onSuccess?.(r),
      (e) => opts?.onError?.(e),
    );
  },
  mutateAsync: (vars: unknown) => Promise.resolve(fn(vars)),
  isPending: false,
});
jest.mock('@/services/events/hooks/useEventSubmission', () => ({
  useHostSuggestions: () => ({ data: undefined, isError: false }),
}));
jest.mock('@/services/events/hooks/useEventCalendars', () => ({
  useEventFacets: () => ({ data: undefined, isError: false }),
  useMyEventCalendars: (enabled = true) => {
    api.mineEnabled.push(enabled);
    return {
      data: enabled ? api.mine : undefined,
      isPending: enabled && !api.mine && !api.mineError,
      isError: enabled && api.mineError,
    };
  },
  useFollowCalendarTarget: () => mutation(api.follow),
  useUnfollowCalendarTarget: () => mutation(api.unfollow),
  useCreateEventCalendar: () => mutation(api.create),
  useUpdateEventCalendar: () => mutation(api.update),
  useDeleteEventCalendar: () => mutation(api.remove),
}));

export const calendar = (over: Partial<EventCalendar> = {}): EventCalendar => ({
  uid: 'c1',
  name: 'Rights & AI',
  description: null,
  filters: { focus: ['FA3', 'FA1'], city: [], host: [], topic: [] },
  visibility: 'PRIVATE',
  owner: { uid: 'm1', name: 'Me', image: null },
  isOwner: true,
  isFollowed: false,
  createdAt: '2030-11-01T00:00:00.000Z',
  updatedAt: '2030-11-01T00:00:00.000Z',
  ...over,
});
const NOTHING: MyEventCalendars = { created: [], followed: { focusAreas: [], cities: [], calendars: [] } };

function sample() {
  return [
    item({
      uid: 'a1',
      name: 'AI Berlin',
      city: 'Berlin',
      focusAreas: ['FA3'],
      startDay: '2030-12-03',
      endDay: '2030-12-03',
    }),
    item({
      uid: 'a2',
      name: 'AI Lisbon',
      city: 'Lisbon',
      focusAreas: ['FA3'],
      hosts: namedHosts('PL Venture'),
      startDay: '2030-12-05',
      endDay: '2030-12-06',
    }),
    item({
      uid: 'r1',
      name: 'Rights Lisbon',
      city: 'Lisbon',
      focusAreas: ['FA1'],
      startDay: '2030-12-08',
      endDay: '2030-12-08',
    }),
    item({
      uid: 'n1',
      name: 'Neuro Berlin',
      city: 'Berlin',
      focusAreas: ['FA4'],
      tags: ['bci'],
      startDay: '2030-12-10',
      endDay: '2030-12-10',
    }),
  ];
}

function renderPage(
  url = '/events/all',
  over: Partial<AllEventsPageProps> = {},
  notifications: CalendarNotificationsAnswer = { inApp: false, email: false },
) {
  window.history.replaceState(null, '', url);
  useAllEventsFilterStore.setState({ params: new URLSearchParams(url.split('?')[1] ?? ''), _clearImmediate: false });
  return render(
    <CalendarNotificationsProvider value={notifications}>
      <AllEventsPage
        result={{ ok: true, items: sample() }}
        signedIn
        viewerUid="m1"
        memberCity={null}
        serverNow={Date.now()}
        serverTodayIso="2030-12-01"
        submitHref="/events/submit"
        {...over}
      />
    </CalendarNotificationsProvider>,
  );
}

const viewHeader = () => document.querySelector('section[aria-labelledby="view-title"]') as HTMLElement | null;
const cityHeader = () => document.querySelector('section[aria-labelledby="city-title"]') as HTMLElement | null;

/** The chips from 1024px; below it the sticky head has its own row (LAB-3823). CSS shows one of them. */
const chipRow = () =>
  screen
    .queryAllByRole('group', { name: 'Applied filters' })
    .find((row) => !row.closest('[data-testid="events-sticky-controls"]')) ?? null;

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2030-12-01T10:00:00') });
  flags.calendars = true;
  api.mine = NOTHING;
  api.mineEnabled = [];
  api.mineError = false;
  going.uids = [];
  useCalendarModalStore.setState({ modal: null });
  jest.clearAllMocks();
});
afterEach(() => {
  act(() => jest.runOnlyPendingTimers());
  jest.useRealTimers();
});

describe('flag off: All Events as before', () => {
  beforeEach(() => {
    flags.calendars = false;
  });

  it('shows no view header for focus areas, and no Follow on the city header', () => {
    renderPage('/events/all?focus=FA3');
    expect(viewHeader()).toBeNull();
    renderPage('/events/all?city=Berlin');
    expect(cityHeader()).not.toBeNull();
    expect(within(cityHeader() as HTMLElement).queryByRole('button', { name: /Follow|Subscri/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Save as calendar/ })).toBeNull();
  });

  it('keeps the city header for one city with a focus area, and asks the calendars API nothing', () => {
    renderPage('/events/all?city=Berlin&focus=FA3|FA4');
    expect(cityHeader()).not.toBeNull();
    expect(viewHeader()).toBeNull();
    expect(api.mineEnabled.every((enabled) => !enabled)).toBe(true);
  });
});

describe('the view header', () => {
  it('one focus area: its cover, name, what it covers, the count and its page', () => {
    renderPage('/events/all?focus=FA3');
    const header = viewHeader() as HTMLElement;
    expect(within(header).getByRole('heading', { name: 'AI & Robotics' })).toBeInTheDocument();
    expect(within(header).getByRole('button', { name: 'All focus areas' })).toBeInTheDocument();
    expect(header).toHaveTextContent(
      'Decentralized AI, agents, open models and robotics: building AI that is verifiable, open and owned by its users.',
    );
    expect(header).toHaveTextContent('2 live & upcoming events · Dec 3 – 6');
    expect(within(header).getByRole('link', { name: 'Open AI & Robotics’s page' })).toHaveAttribute(
      'href',
      '/events/calendars/focus-areas/ai-robotics',
    );
    expect(header.querySelector('[data-testid="event-cover"]')).not.toBeNull();
    expect(screen.queryByRole('button', { name: /Save as calendar/ })).toBeNull();
  });

  // LAB-3808: one subscribes in "Your calendars", not beside the filters.
  it.each([true, false])('one focus area or one city: no Subscribe (signed in: %s)', (signedIn) => {
    const viewer = signedIn ? {} : { signedIn, viewerUid: null };
    renderPage('/events/all?focus=FA3', viewer);
    expect(within(viewHeader() as HTMLElement).queryByRole('button', { name: /Subscri/ })).toBeNull();
    document.body.innerHTML = '';
    api.mine = { ...NOTHING, followed: { focusAreas: [], cities: ['berlin'], calendars: [] } };
    renderPage('/events/all?city=Berlin', viewer);
    expect(within(cityHeader() as HTMLElement).queryByRole('button', { name: /Subscri/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Save as calendar/ })).toBeNull();
  });

  it('a combination: the first name, +N with the rest, and Save as calendar instead of Follow', () => {
    renderPage('/events/all?focus=FA3|FA1&city=Lisbon|Berlin');
    const header = viewHeader() as HTMLElement;
    expect(within(header).getByRole('heading', { level: 2 })).toHaveAttribute(
      'aria-label',
      'AI & Robotics + Digital Human Rights in Lisbon, Berlin',
    );
    expect(within(header).getAllByLabelText('and Digital Human Rights').length).toBeGreaterThan(0);
    expect(within(header).getAllByLabelText('and Berlin').length).toBeGreaterThan(0);
    expect(within(header).getByRole('button', { name: 'All events' })).toBeInTheDocument();
    expect(within(header).queryByRole('button', { name: /^(Follow|Subscri)/ })).toBeNull();
    expect(within(header).queryByText(/’s page/)).toBeNull();
    expect(header.querySelector('[data-testid="event-cover"]')).toBeNull();
    // Each list is OR, lists together AND: AI or Rights, in Lisbon or Berlin.
    expect(header).toHaveTextContent('3 live & upcoming events');
  });

  it('Save as calendar opens the modal prefilled with the focus areas, cities, hosts and topics', () => {
    renderPage('/events/all?focus=FA3|FA4&host=PL%20Venture&topic=bci&search=x');
    fireEvent.click(within(viewHeader() as HTMLElement).getByRole('button', { name: 'Save as calendar' }));
    expect(useCalendarModalStore.getState().modal).toEqual({
      mode: 'create',
      initial: { focus: ['FA3', 'FA4'], city: [], host: ['PL Venture'], topic: ['bci'] },
      source: 'header',
    });
    expect(calendarAnalytics.onCalendarSaveOpened).toHaveBeenCalledWith({ from: 'header' });
  });

  it('shows "Saved as <name>" when a calendar of yours is exactly the view, in any order', () => {
    api.mine = { ...NOTHING, created: [calendar()] };
    renderPage('/events/all?focus=FA1|FA3');
    const header = viewHeader() as HTMLElement;
    expect(within(header).getByRole('link', { name: 'Saved as Rights & AI' })).toHaveAttribute(
      'href',
      '/events/calendars/c1',
    );
    expect(within(header).queryByRole('button', { name: 'Save as calendar' })).toBeNull();
  });

  it('a calendar with a host is not the view, nor is a view with a city more', () => {
    api.mine = {
      ...NOTHING,
      created: [calendar({ filters: { focus: ['FA1', 'FA3'], city: [], host: ['PL'], topic: [] } })],
    };
    renderPage('/events/all?focus=FA1|FA3');
    expect(within(viewHeader() as HTMLElement).getByRole('button', { name: 'Save as calendar' })).toBeInTheDocument();
    api.mine = { ...NOTHING, created: [calendar()] };
    renderPage('/events/all?focus=FA1|FA3&city=Berlin');
    expect(within(viewHeader() as HTMLElement).queryByRole('link', { name: /Saved as/ })).toBeNull();
  });

  it('one city with a focus area is a combination; one city alone keeps its city header', () => {
    renderPage('/events/all?city=Berlin&focus=FA3');
    expect(cityHeader()).toBeNull();
    expect(within(viewHeader() as HTMLElement).getByRole('heading', { level: 2 })).toHaveAttribute(
      'aria-label',
      'AI & Robotics in Berlin',
    );
    // One area with a city is a combination: no area description.
    expect(viewHeader()).not.toHaveTextContent('Decentralized AI, agents');
    document.body.innerHTML = '';
    renderPage('/events/all?city=Berlin');
    expect(viewHeader()).toBeNull();
    expect(cityHeader()).not.toBeNull();
  });

  it('back clears the focus areas and cities, and keeps the other filters', () => {
    renderPage('/events/all?focus=FA3&city=Berlin|Lisbon&host=PL%20Venture');
    fireEvent.click(within(viewHeader() as HTMLElement).getByRole('button', { name: 'All events' }));
    const params = useAllEventsFilterStore.getState().params;
    expect([params.get('focus'), params.get('city'), params.get('host')]).toEqual([null, null, 'PL Venture']);
  });

  it('on Past, counts the past events', () => {
    renderPage('/events/all?focus=FA3&when=past');
    expect(viewHeader()).toHaveTextContent('0 past events');
  });
});

it('signed out, Save as calendar opens the sign-in prompt', () => {
  renderPage('/events/all?focus=FA4|FA1', { signedIn: false, viewerUid: null });
  fireEvent.click(screen.getByRole('button', { name: 'Save as calendar' }));
  expect(goToLogin).toHaveBeenCalledTimes(1);
  expect(useCalendarModalStore.getState().modal).toBeNull();
});

describe('the "Your calendars" card', () => {
  const sidePane = () => document.querySelector('.sidePane') as HTMLElement;
  const yourCard = () => within(sidePane()).getByRole('region', { name: 'Your calendars' });
  const rowNames = () =>
    within(yourCard())
      .queryAllByRole('listitem')
      .map((li) => (li.firstElementChild as HTMLElement).getAttribute('aria-label'));

  const FULL: MyEventCalendars = {
    created: [
      calendar(),
      calendar({
        uid: 'c2',
        name: 'Lisbon hosts',
        visibility: 'MEMBERS',
        filters: { focus: [], city: ['lisbon'], host: ['PL Venture'], topic: [] },
      }),
    ],
    followed: {
      focusAreas: ['FA1', 'FA4'],
      cities: ['berlin'],
      calendars: [
        calendar({
          uid: 's1',
          name: 'Shared neuro',
          isOwner: false,
          visibility: 'LINK',
          filters: { focus: ['FA4'], city: [], host: [], topic: [] },
        }),
      ],
    },
  };

  it('flag off: no card', () => {
    flags.calendars = false;
    renderPage();
    expect(screen.queryByRole('region', { name: 'Your calendars' })).toBeNull();
  });

  it('sits between "You\'re going" and "Near you", in the side column and in the tiles above the list', () => {
    going.uids = ['a1'];
    renderPage('/events/all', { memberCity: 'Berlin' });
    const names = within(sidePane())
      .getAllByRole('region')
      .map((r) => r.querySelector('h2')?.textContent);
    expect(names.slice(0, 3)).toEqual(["You're going", 'Your calendars', expect.stringMatching(/Berlin/)]);
    const tiles = within(document.querySelector('.strip') as HTMLElement).getAllByRole('button', { expanded: false });
    expect(tiles.map((tile) => tile.textContent)).toEqual([
      expect.stringMatching(/^You're going/),
      expect.stringMatching(/^Calendars/),
      expect.stringMatching(/^Near you/),
    ]);
  });

  describe('as a tile below 1200px (LAB-3823)', () => {
    const strip = () => document.querySelector('.strip') as HTMLElement;
    const tile = () => within(strip()).getByRole('button', { name: /^Calendars/ });

    it.each([
      ['counts what the card lists', FULL, false, 'Calendars 6'],
      ['says so with none', NOTHING, false, 'Calendars None yet'],
      // Neither a number nor "None yet": a screen reader hears the name alone.
      ['claims nothing while the list loads', undefined, false, 'Calendars'],
      ['claims nothing when the list failed', undefined, true, 'Calendars'],
    ])('%s', (_what, mine, failed, name) => {
      api.mine = mine;
      api.mineError = failed;
      renderPage();
      expect(tile()).toHaveAccessibleName(name);
      if (!mine) expect(tile()).toHaveTextContent('–');
    });

    it('signed out it is the only tile, with the four areas; it starts with "Create a calendar" and ends with "Browse calendars"', () => {
      renderPage('/events/all', { signedIn: false, viewerUid: null, memberCity: undefined });
      expect(within(strip()).getAllByRole('button')).toEqual([tile()]);
      expect(tile()).toHaveAccessibleName('Calendars None yet');
      fireEvent.click(tile());
      const panel = within(strip()).getByRole('region', { name: 'Calendars' });
      const controls = Array.from(panel.querySelectorAll('a, button'));
      expect(controls[0].textContent).toBe('Create a calendar');
      expect(controls[controls.length - 1].textContent).toBe('Browse calendars');
      expect(within(panel).getAllByRole('button', { name: /^Subscribe to/ })).toHaveLength(4);
    });
  });

  it('lists created calendars (a lock on Private), then followed focus areas, cities and calendars, with counts', () => {
    api.mine = FULL;
    renderPage();
    expect(rowNames()).toEqual([
      'Rights & AI, private, 3 events',
      'Lisbon hosts, 1 event',
      'Digital Human Rights, 1 event',
      'Neurotech, 1 event',
      'berlin, 2 events',
      'Shared neuro, 1 event',
    ]);
    expect(within(yourCard()).getAllByLabelText('Private')).toHaveLength(1);
    expect(within(yourCard()).getByRole('link', { name: /^Rights & AI/ })).toHaveAttribute(
      'href',
      '/events/calendars/c1',
    );
    expect(within(yourCard()).getByRole('link', { name: /^Neurotech/ })).toHaveAttribute(
      'href',
      '/events/calendars/focus-areas/neurotech',
    );
    expect(within(yourCard()).getByRole('link', { name: /^Shared neuro/ })).toHaveAttribute(
      'href',
      '/events/calendars/s1',
    );
  });

  it('a city row filters the page to that city in place, and is marked while it does', () => {
    api.mine = FULL;
    renderPage();
    fireEvent.click(within(yourCard()).getByRole('button', { name: /^berlin/ }));
    expect(useAllEventsFilterStore.getState().params.get('city')).toBe('berlin');
    expect(calendarAnalytics.onCalendarsCardClicked).toHaveBeenCalledWith({ action: 'city' });
    document.body.innerHTML = '';
    renderPage('/events/all?city=Berlin');
    expect(within(yourCard()).getByRole('button', { name: /^berlin/ })).toHaveAttribute('aria-current', 'true');
  });

  const areas = () =>
    within(yourCard())
      .queryAllByRole('listitem')
      .map((li) => [
        within(li).getByRole('link').textContent,
        within(li).getByRole('link').getAttribute('href'),
        within(li).getByRole('button').getAttribute('aria-label'),
      ]);
  const FOUR_AREAS = [
    ['Digital Human Rights 1 event', 'digital-human-rights', 'Subscribe to Digital Human Rights'],
    ['Economies & Governance 0 events', 'economies-governance', 'Subscribe to Economies & Governance'],
    ['AI & Robotics 2 events', 'ai-robotics', 'Subscribe to AI & Robotics'],
    ['Neurotech 1 event', 'neurotech', 'Subscribe to Neurotech'],
  ].map(([text, slug, button]) => [text, `/events/calendars/focus-areas/${slug}`, button]);
  const expectDoors = () => {
    expect(within(yourCard()).getByRole('link', { name: 'Browse calendars' })).toHaveAttribute(
      'href',
      '/events/calendars',
    );
    expect(within(yourCard()).getByRole('button', { name: 'Create a calendar' })).toHaveTextContent(/^Create$/);
  };

  it('with nothing made or followed: the line and the four focus areas, each with Subscribe (LAB-3808)', () => {
    renderPage();
    expect(yourCard()).toHaveTextContent('Subscribe to a focus area or a city, or create your own calendar.');
    expect(areas()).toEqual(FOUR_AREAS);
    expectDoors();
  });

  it('the four areas’ pages are not prefetched: most visitors see these links on every visit', () => {
    renderPage();
    const links = within(yourCard())
      .getAllByRole('listitem')
      .map((li) => within(li).getByRole('link').dataset.prefetch);
    expect(links).toEqual(['false', 'false', 'false', 'false']);
  });

  it('with one calendar: that row alone, and no Subscribe', () => {
    api.mine = { ...NOTHING, followed: { focusAreas: [], cities: ['Berlin'], calendars: [] } };
    renderPage();
    expect(rowNames()).toEqual(['Berlin, 2 events']);
    expect(within(yourCard()).queryByRole('button', { name: /Subscri/ })).toBeNull();
    expectDoors();
  });

  it('while the list loads: no line and no areas, which the member may already have', () => {
    api.mine = undefined;
    renderPage();
    expect(yourCard().querySelector('p')).toBeNull();
    expect(within(yourCard()).queryAllByRole('listitem')).toHaveLength(0);
    expectDoors();
  });

  it('when the list fails to load: the line that claims nothing, and no areas', () => {
    api.mine = undefined;
    api.mineError = true;
    renderPage();
    expect(yourCard()).toHaveTextContent('Subscribe to a focus area or a city, or create your own calendar.');
    expect(within(yourCard()).queryAllByRole('listitem')).toHaveLength(0);
    expectDoors();
  });

  it('Subscribe follows the area, toasts it and records the press as the card’s; its row opens its page', async () => {
    api.follow.mockResolvedValue({ following: true, type: 'FOCUS_AREA', value: 'FA3' });
    renderPage();
    fireEvent.click(within(yourCard()).getByRole('button', { name: 'Subscribe to AI & Robotics' }), { detail: 1 });
    expect(api.follow.mock.calls).toEqual([[{ target: { type: 'FOCUS_AREA', value: 'FA3' }, calendar: undefined }]]);
    await act(async () => {});
    const { container } = render(<div>{toast.success.mock.calls[0][0]}</div>);
    expect(container.textContent).toContain("You're subscribed to AI & Robotics.");
    expect(calendarAnalytics.onCalendarFollowed.mock.calls).toEqual([[{ type: 'FOCUS_AREA', source: 'card' }]]);
    expect(calendarAnalytics.onCalendarsCardClicked).not.toHaveBeenCalled();
    fireEvent.click(within(yourCard()).getByRole('link', { name: /^Neurotech/ }));
    expect(calendarAnalytics.onCalendarsCardClicked.mock.calls).toEqual([[{ action: 'suggested-focus-area' }]]);
  });

  describe('the empty line and the notifications switch (LAB-3751)', () => {
    const OFF_LINE = 'Subscribe to a focus area or a city, or create your own calendar.';
    const ON_LINE = 'No calendars yet. Subscribe to one to get notified about its new events and changes.';
    const lineWith = (value: CalendarNotificationsAnswer, over: Partial<AllEventsPageProps> = {}) => {
      renderPage('/events/all', over, value);
      return yourCard().querySelector('p')?.textContent;
    };

    it('on: says what subscribing gives, signed out too', () => {
      expect(lineWith({ inApp: true, email: false })).toBe(ON_LINE);
      document.body.innerHTML = '';
      expect(lineWith({ inApp: true, email: false }, { signedIn: false, viewerUid: null })).toBe(ON_LINE);
    });

    it('on with calendar emails: the same line, with no email part (LAB-3751, copy from Vova)', () => {
      expect(lineWith({ inApp: true, email: true })).toBe(ON_LINE);
    });

    it('on with calendar emails, but the list failed to load: the off line', () => {
      api.mine = undefined;
      api.mineError = true;
      expect(lineWith({ inApp: true, email: true })).toBe(OFF_LINE);
    });

    it('off, or email alone: promises nothing', () => {
      expect(lineWith({ inApp: false, email: false })).toBe(OFF_LINE);
      document.body.innerHTML = '';
      expect(lineWith({ inApp: false, email: true })).toBe(OFF_LINE);
    });

    it('unknown: promises nothing, and does not say nothing comes', () => {
      expect(lineWith('unknown')).toBe(OFF_LINE);
      expect(yourCard().textContent).not.toMatch(/notif|email/i);
    });

    it('on, but the list failed to load: does not say the member has no calendars', () => {
      api.mine = undefined;
      api.mineError = true;
      expect(lineWith({ inApp: true, email: false })).toBe(OFF_LINE);
    });

    it('on, with a calendar or while the list loads: no line', () => {
      api.mine = FULL;
      expect(lineWith({ inApp: true, email: false })).toBeUndefined();
      document.body.innerHTML = '';
      api.mine = undefined;
      expect(lineWith({ inApp: true, email: false })).toBeUndefined();
    });
  });

  it('Create opens the empty modal; Browse is recorded', () => {
    renderPage();
    fireEvent.click(within(yourCard()).getByRole('button', { name: 'Create a calendar' }));
    expect(useCalendarModalStore.getState().modal).toEqual({
      mode: 'create',
      initial: { focus: [], city: [], host: [], topic: [] },
      source: 'card',
    });
    fireEvent.click(within(yourCard()).getByRole('link', { name: 'Browse calendars' }));
    expect(calendarAnalytics.onCalendarsCardClicked.mock.calls).toEqual([
      [{ action: 'create' }],
      [{ action: 'browse' }],
    ]);
  });

  it('signed out: the same card; Subscribe and Create ask to sign in and change nothing', () => {
    renderPage('/events/all', { signedIn: false, viewerUid: null });
    expect(yourCard()).toHaveTextContent('Subscribe to a focus area or a city, or create your own calendar.');
    expect(areas()).toEqual(FOUR_AREAS);
    expectDoors();
    fireEvent.click(within(yourCard()).getByRole('button', { name: 'Subscribe to Neurotech' }));
    expect(goToLogin).toHaveBeenCalledTimes(1);
    fireEvent.click(within(yourCard()).getByRole('button', { name: 'Create a calendar' }));
    expect(goToLogin).toHaveBeenCalledTimes(2);
    expect(api.follow).not.toHaveBeenCalled();
    expect(calendarAnalytics.onCalendarFollowed).not.toHaveBeenCalled();
    expect(useCalendarModalStore.getState().modal).toBeNull();
    expect(api.mineEnabled.every((enabled) => !enabled)).toBe(true);
  });
});

describe('"Save as calendar" beside the chips, and the modal on the page', () => {
  const chips = chipRow;

  it('shows after "Clear all" for a host or topic, and opens the page\'s modal with every calendar filter', () => {
    renderPage('/events/all?focus=FA4&host=PL%20Venture&topic=bci');
    const bar = chips() as HTMLElement;
    const buttons = within(bar).getAllByRole('button');
    expect(buttons.map((b) => b.textContent).slice(-2)).toEqual(['Clear all', 'Save as calendar']);
    fireEvent.click(within(bar).getByRole('button', { name: 'Save as calendar' }));
    expect(calendarAnalytics.onCalendarSaveOpened).toHaveBeenCalledWith({ from: 'chips' });
    const modal = screen.getByTestId('calendar-modal');
    expect(within(modal).getByRole('heading', { name: 'Create a calendar' })).toBeInTheDocument();
    expect(
      within(within(modal).getByRole('group', { name: 'Topics' })).getByRole('button', { name: '#bci' }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(within(modal).getByRole('button', { name: 'Neurotech' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(modal).getByRole('button', { name: 'PL Venture' })).toHaveAttribute('aria-pressed', 'true');
  });

  it("is last in the sticky head's chips too, by the same rule (LAB-3823)", () => {
    renderPage('/events/all?focus=FA4&host=PL%20Venture');
    const last = () => {
      const head = screen.getByTestId('events-sticky-controls');
      const row = within(head).getByRole('group', { name: 'Applied filters' });
      return within(row).getAllByRole('button').at(-1)?.textContent;
    };
    expect(last()).toBe('Save as calendar');
    act(() => useAllEventsFilterStore.getState().setParam('host', undefined));
    expect(last()).toBe('Clear all');
  });

  it('is not there with focus areas and cities alone, whose view header has it (LAB-3750)', () => {
    renderPage('/events/all?focus=FA4&city=Lisbon');
    expect(
      within(chips() as HTMLElement)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Neurotech', 'Lisbon', 'Clear all']);
    // Any other chip brings it back, as before.
    act(() => useAllEventsFilterStore.getState().setParam('mode', 'Online'));
    expect(within(chips() as HTMLElement).getByRole('button', { name: 'Save as calendar' })).toBeInTheDocument();
  });

  it('is not there for filters a calendar cannot keep, nor with the flag off', () => {
    renderPage('/events/all?mode=Virtual');
    expect(chips()).not.toBeNull();
    expect(within(chips() as HTMLElement).queryByRole('button', { name: 'Save as calendar' })).toBeNull();
    document.body.innerHTML = '';
    flags.calendars = false;
    renderPage('/events/all?host=PL%20Venture');
    expect(within(chips() as HTMLElement).queryByRole('button', { name: 'Save as calendar' })).toBeNull();
    act(() => useCalendarModalStore.getState().openCreate(NOTHING_FILTERS, 'card'));
    expect(screen.queryByTestId('calendar-modal')).toBeNull();
  });

  it('signed out, it asks to sign in', () => {
    renderPage('/events/all?host=PL%20Venture', { signedIn: false, viewerUid: null });
    fireEvent.click(within(chips() as HTMLElement).getByRole('button', { name: 'Save as calendar' }));
    expect(goToLogin).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('calendar-modal')).toBeNull();
  });

  it("the card's Create opens the modal empty, counting over the live events", () => {
    renderPage();
    fireEvent.click(within(sidePaneEl()).getByRole('button', { name: 'Create a calendar' }));
    const modal = screen.getByTestId('calendar-modal');
    expect(modal).toHaveTextContent('Pick at least one filter');
    fireEvent.click(within(modal).getByRole('button', { name: 'Neurotech' }));
    expect(modal).toHaveTextContent('1 upcoming event matches');
  });
});

const NOTHING_FILTERS = { focus: [], city: [], host: [], topic: [] };
const sidePaneEl = () => document.querySelector('.sidePane') as HTMLElement;
