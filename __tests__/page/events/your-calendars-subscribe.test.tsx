import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { toast as toastify } from 'react-toastify';

import { SideTiles } from '@/components/page/events/all-events/SideTiles/SideTiles';
import { YourCalendarsCard } from '@/components/page/events/all-events/YourCalendarsCard/YourCalendarsCard';
import { CalendarNotificationsProvider } from '@/components/page/events/calendars/CalendarNotificationsContext';
import { CalendarModalHost } from '@/components/page/events/calendars/CalendarModal/CalendarModal';
import { CalendarsPage } from '@/components/page/events/calendars/CalendarsPage/CalendarsPage';
import { CalendarFollowButton } from '@/components/page/events/calendars/FollowButton/CalendarFollowButton';
import { useCurrentUserStore } from '@/services/auth/store';
import { allEventsItem } from '@/services/events/all-events.fixtures';
import * as service from '@/services/events/calendars.service';
import type { CalendarFollowResult, EventCalendar, MyEventCalendars } from '@/services/events/calendars.types';

/*
 * Subscribing on All Events (LAB-3705, LAB-3808): the row joins "Your calendars" at the press, and the toast's Show
 * scrolls to the card. A real QueryClient, so the row joins as it does in the app. The flying chip and the highlight of
 * 2026-12-21 left the prototype on 2026-12-29 (LAB-3823).
 */

jest.unmock('@tanstack/react-query');
jest.mock('@/services/events/calendars.service', () => ({
  ...jest.requireActual('@/services/events/calendars.service'),
  getMyEventCalendars: jest.fn(),
  getEventFacets: jest.fn(() => new Promise(() => {})),
  followCalendarTarget: jest.fn(),
  unfollowCalendarTarget: jest.fn(),
  createEventCalendar: jest.fn(),
}));
const api = service as jest.Mocked<typeof service>;
jest.mock('@/analytics/event-calendars.analytics', () => ({
  ...jest.requireActual('@/analytics/event-calendars.analytics'),
  useEventCalendarsAnalytics: () => new Proxy({}, { get: () => () => undefined }),
}));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
const { toast } = jest.requireMock('@/components/core/ToastContainer');

const NOTHING: MyEventCalendars = { created: [], followed: { focusAreas: [], cities: [], calendars: [] } };
const made: EventCalendar = {
  uid: 'AbCdEfGhIjKlMnOpQrStUv',
  name: 'Neuro',
  description: null,
  filters: { focus: ['FA4'], city: ['Berlin'], host: [], topic: [] },
  visibility: 'PRIVATE',
  owner: { uid: 'm1', name: 'Me', image: null },
  isOwner: true,
  isFollowed: false,
  createdAt: '2030-11-01T00:00:00.000Z',
  updatedAt: '2030-11-01T00:00:00.000Z',
};

let reduced = false;
const realMatchMedia = window.matchMedia;
let mine = NOTHING;
let client: QueryClient;

beforeEach(() => {
  jest.clearAllMocks();
  reduced = false;
  mine = NOTHING;
  // The modal's library animates its own elements.
  Element.prototype.animate = (() => ({
    cancel: jest.fn(),
    finished: Promise.resolve(),
    addEventListener: jest.fn(),
  })) as unknown as typeof Element.prototype.animate;
  // jsdom lays nothing out: every element in the page counts as visible.
  Object.defineProperty(HTMLElement.prototype, 'offsetParent', {
    configurable: true,
    get(this: HTMLElement) {
      return this.closest('[hidden]') ? null : this.parentElement;
    },
  });
  window.matchMedia = ((query: string) => ({
    matches: reduced && query.includes('prefers-reduced-motion'),
    media: query,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    addListener: jest.fn(),
    removeListener: jest.fn(),
  })) as unknown as typeof window.matchMedia;
  client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  useCurrentUserStore.setState({ currentUser: { uid: 'm1' } as never });
  api.getMyEventCalendars.mockImplementation(async () => mine);
  api.followCalendarTarget.mockImplementation(async (target) => {
    mine = { ...NOTHING, followed: { ...NOTHING.followed, focusAreas: ['FA4'] } };
    return { ...target, following: true } as CalendarFollowResult;
  });
  api.createEventCalendar.mockImplementation(async () => {
    mine = { ...NOTHING, created: [made] };
    return made;
  });
  window.localStorage.clear();
});
afterEach(() => {
  jest.restoreAllMocks();
  window.matchMedia = realMatchMedia;
  delete (Element.prototype as { animate?: unknown }).animate;
  delete (HTMLElement.prototype as { offsetParent?: unknown }).offsetParent;
});

const ITEMS = [allEventsItem({ uid: 'b', city: 'Berlin', focusAreas: ['FA4'] })];
const renderPage = async (page: React.ReactElement) => {
  render(<QueryClientProvider client={client}>{page}</QueryClientProvider>);
  await waitFor(() => expect(client.isFetching()).toBe(0));
};
/** A Subscribe that stays after its press, as on a calendar's own page. */
const followButton = (
  <CalendarFollowButton
    target={{ type: 'FOCUS_AREA', value: 'FA4' }}
    name="Neurotech"
    signedIn
    source="calendar-page"
  />
);
/** All Events in small: the modal, and the card twice, one copy hidden by the breakpoint. */
function openAllEvents(inApp = false, more?: React.ReactNode) {
  const copy = (
    <YourCalendarsCard signedIn liveItems={ITEMS} todayIso="2026-12-17" cities={[]} onPickCity={jest.fn()} />
  );
  return renderPage(
    <CalendarNotificationsProvider value={{ inApp, email: false }}>
      <div hidden>{copy}</div>
      <div data-testid="side">{copy}</div>
      {more}
      <CalendarModalHost items={ITEMS} todayIso="2026-12-17" />
    </CalendarNotificationsProvider>,
  );
}
/** Each press on its own spot: a click where the last one was is ignored for 500ms, into the next test too. */
let spot = 0;
const nextSpot = () => ({ clientX: (spot += 100), clientY: 0 });
const press = (detail = 1) =>
  fireEvent.click(screen.getAllByRole('button', { name: 'Subscribe to Neurotech' })[0], { detail, ...nextSpot() });
const side = () => screen.getByTestId('side');
const card = () => side().firstElementChild as HTMLElement;
const row = (key = 'focus:FA4') => side().querySelector<HTMLElement>(`[data-follow-key="${key}"]`);
async function createNeuro(opener: HTMLElement) {
  fireEvent.click(opener);
  fireEvent.change(await screen.findByLabelText(/^Name/), { target: { value: 'Neuro' } });
  const areas = within(screen.getByRole('group', { name: 'Focus areas' }));
  fireEvent.click(areas.getByRole('button', { name: 'Neurotech' }));
  fireEvent.click(screen.getByRole('button', { name: 'Create calendar' }), { detail: 1, ...nextSpot() });
}
/** The last toast, on the page, as the container would show it. */
const showToast = () => render(<div data-testid="toast">{toast.success.mock.lastCall[0]}</div>);

describe('the toast of a new subscription', () => {
  const notice = "You'll get notified about new events and changes.";
  const said = () => screen.getByTestId('toast').querySelector('span')?.textContent;

  it.each([
    [false, "You're subscribed to Neurotech."],
    [true, `You're subscribed to Neurotech. ${notice}`],
  ])('comes with Show, which closes it and scrolls to the visible card (calendars notify: %s)', async (inApp, text) => {
    await openAllEvents(inApp);
    press();
    await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1));
    showToast();
    expect(said()).toBe(text);

    const dismiss = jest.spyOn(toastify, 'dismiss');
    const scroll = jest.spyOn(Element.prototype, 'scrollIntoView');
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(scroll).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' });
    expect(scroll.mock.contexts[0]).toBe(card());
    const { toastId, className } = toast.success.mock.lastCall[1];
    expect(dismiss).toHaveBeenCalledWith(toastId);
    // Fits a phone (subscribed-toast-styles.test.ts).
    expect(className).toBe('toast');
  });

  it('a new calendar joins the card, with the same toast', async () => {
    await openAllEvents(true);
    await createNeuro(within(side()).getByRole('button', { name: 'Create a calendar' }));
    await waitFor(() => expect(row(`cal:${made.uid}`)).not.toBeNull());
    showToast();
    expect(said()).toBe(`You're subscribed to Neuro. ${notice}`);
    expect(screen.getByRole('button', { name: 'Show' })).toBeInTheDocument();
  });

  it('Show does not scroll smoothly for a visitor who asks for reduced motion', async () => {
    reduced = true;
    await openAllEvents();
    press();
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    showToast();
    const scroll = jest.spyOn(Element.prototype, 'scrollIntoView');
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(scroll).toHaveBeenCalledWith({ behavior: 'auto', block: 'center' });
  });
});

/*
 * LAB-3808: on All Events one subscribes in the card itself. The real QueryClient matters here: the pressed row goes at
 * the press, and React Query drops the callbacks of a component that is gone.
 */
describe('Subscribe in the card', () => {
  const subscribe = (name: string) => within(side()).getByRole('button', { name: `Subscribe to ${name}` });
  const areas = () => within(side()).queryAllByRole('button', { name: /^Subscribe to/ });

  it('the four areas go at the press, the new row takes their place, and the toast still comes', async () => {
    await openAllEvents();
    expect(areas()).toHaveLength(4);
    let answer = () => {};
    api.followCalendarTarget.mockImplementation(
      (target) =>
        new Promise((resolve) => {
          answer = () => {
            mine = { ...NOTHING, followed: { ...NOTHING.followed, focusAreas: ['FA4'] } };
            resolve({ ...target, following: true } as CalendarFollowResult);
          };
        }),
    );
    press();
    await waitFor(() => expect(row()).not.toBeNull());
    expect(areas()).toHaveLength(0);
    expect(toast.success).not.toHaveBeenCalled();
    await act(async () => answer());
    await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1));
    expect(toast.error).not.toHaveBeenCalled();
    expect(api.followCalendarTarget).toHaveBeenCalledTimes(1);
    expect(api.followCalendarTarget).toHaveBeenCalledWith({ type: 'FOCUS_AREA', value: 'FA4' });
  });

  it('refused, though the list then fails to load too: the areas come back with the error', async () => {
    await openAllEvents(true);
    api.followCalendarTarget.mockRejectedValue(new Error('down'));
    api.getMyEventCalendars.mockRejectedValue(new service.CalendarApiError(400, 'down'));
    press();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Could not update your calendars. Try again.'));
    await waitFor(() => expect(client.isFetching()).toBe(0));
    expect(areas()).toHaveLength(4);
    expect(card()).toHaveTextContent('No calendars yet.');
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('a list that loaded once shows no empty line when a later read fails', async () => {
    mine = { ...NOTHING, followed: { ...NOTHING.followed, focusAreas: ['FA4'] } };
    await openAllEvents();
    api.getMyEventCalendars.mockRejectedValue(new service.CalendarApiError(400, 'down'));
    await act(async () => client.refetchQueries());
    await waitFor(() =>
      expect(
        client
          .getQueryCache()
          .getAll()
          .map((q) => q.state.status),
      ).toContain('error'),
    );
    expect(row()).not.toBeNull();
    expect(card().querySelector('p')).toBeNull();
  });

  describe('a second press', () => {
    let column = 0;
    beforeEach(() => (column -= 1000));
    const at = (x: number, y: number, detail = 2) => ({ clientX: column + x, clientY: y, detail });
    /** What moved up under the pointer: in the card, or under it. */
    async function pressTwice(second: ReturnType<typeof at>, wait = 0) {
      const opened = jest.fn((event: React.MouseEvent) => event.preventDefault());
      await openAllEvents(false, <button type="button" onClick={opened} aria-label="An event" />);
      fireEvent.click(subscribe('Neurotech'), at(300, 280, 1));
      if (wait) await act(async () => new Promise((resolve) => setTimeout(resolve, wait)));
      const browse = within(side()).getByRole('link', { name: 'Browse calendars' });
      const browseLeft = fireEvent.click(browse, second);
      fireEvent.click(screen.getByRole('button', { name: 'An event' }), second);
      return { browseLeft, opened: opened.mock.calls.length };
    }

    it('right after, on the same spot: does nothing, in the card or under it', async () => {
      expect(await pressTwice(at(304, 276))).toEqual({ browseLeft: false, opened: 0 });
    });
    it('somewhere else: works', async () => {
      expect((await pressTwice(at(300, 320))).opened).toBe(1);
    });
    it('by a key: works', async () => {
      expect((await pressTwice(at(300, 280, 0))).opened).toBe(1);
    });
    it('later on the same spot: works', async () => {
      expect((await pressTwice(at(300, 280, 1), 550)).opened).toBe(1);
    });
  });

  describe('a second Enter', () => {
    /** Subscribe by Enter, then the new row's link, which has the focus by now. */
    async function subscribeByKey() {
      await openAllEvents();
      subscribe('Neurotech').focus();
      press(0);
      await waitFor(() => expect(row()?.querySelector('a')).toHaveFocus());
      return row()!.querySelector('a')!;
    }
    const later = () => act(async () => new Promise((resolve) => setTimeout(resolve, 550)));

    it('right after: does not open the new row', async () => {
      const link = await subscribeByKey();
      expect(fireEvent.click(link, { detail: 0 })).toBe(false);
      await later();
    });
    it('later: opens it', async () => {
      const link = await subscribeByKey();
      await later();
      const opened = jest.fn((event: MouseEvent) => event.preventDefault());
      link.addEventListener('click', opened);
      fireEvent.click(link, { detail: 0 });
      expect(opened).toHaveBeenCalledTimes(1);
    });
    it('held down: the repeats open nothing, however long, until the key is up', async () => {
      const link = await subscribeByKey();
      await later();
      expect(fireEvent.keyDown(link, { key: 'Enter', repeat: true })).toBe(false);
      fireEvent.keyUp(link, { key: 'Enter' });
      expect(fireEvent.keyDown(link, { key: 'Enter', repeat: true })).toBe(true);
    });
  });

  describe('the focus', () => {
    const area = () => row()?.querySelector('a');

    it('goes from the pressed Subscribe to the new row', async () => {
      await openAllEvents();
      expect(document.body).toHaveFocus();
      subscribe('Neurotech').focus();
      press(0);
      await waitFor(() => expect(area()).toHaveFocus());
    });

    it('goes back to Subscribe when the API refuses', async () => {
      await openAllEvents();
      let refuse = () => {};
      api.followCalendarTarget.mockImplementation(
        () => new Promise((_, reject) => (refuse = () => reject(new Error('down')))),
      );
      subscribe('Neurotech').focus();
      press(0);
      await waitFor(() => expect(area()).toHaveFocus());
      await act(async () => refuse());
      await waitFor(() => expect(subscribe('Neurotech')).toHaveFocus());
    });

    it('stays where the member moved it before the API refused', async () => {
      await openAllEvents(false, <input aria-label="Search" />);
      let refuse = () => {};
      api.followCalendarTarget.mockImplementation(
        () => new Promise((_, reject) => (refuse = () => reject(new Error('down')))),
      );
      subscribe('Neurotech').focus();
      press(0);
      await waitFor(() => expect(area()).toHaveFocus());
      screen.getByRole('textbox', { name: 'Search' }).focus();
      await act(async () => refuse());
      await waitFor(() => expect(areas()).toHaveLength(4));
      expect(screen.getByRole('textbox', { name: 'Search' })).toHaveFocus();
    });
  });
});

/* LAB-3823: below 1200px the card's content is in a tile, closed until it is pressed. */
describe('in the Calendars tile', () => {
  const opened = jest.fn();
  const openTiles = () =>
    renderPage(
      <>
        <SideTiles
          onOpenTile={opened}
          tiles={[
            { id: 'going', glyph: null, label: "You're going", value: '1', body: 'Going body' },
            {
              id: 'calendars',
              glyph: null,
              label: 'Calendars',
              value: '0',
              body: (
                <YourCalendarsCard
                  signedIn
                  inTile
                  liveItems={ITEMS}
                  todayIso="2026-12-17"
                  cities={[]}
                  onPickCity={jest.fn()}
                />
              ),
            },
          ]}
        />
        {followButton}
      </>,
    );
  const tile = (name: RegExp) => screen.getByRole('button', { name });

  it('a Subscribe still shows its toast after another tile is opened', async () => {
    let answer = () => {};
    api.followCalendarTarget.mockImplementation(
      (target) =>
        new Promise((resolve) => (answer = () => resolve({ ...target, following: true } as CalendarFollowResult))),
    );
    await openTiles();
    fireEvent.click(tile(/^Calendars/));
    fireEvent.click(
      within(screen.getByRole('region', { name: 'Calendars' })).getByRole('button', { name: 'Subscribe to Neurotech' }),
      { detail: 1, ...nextSpot() },
    );
    await waitFor(() => expect(api.followCalendarTarget).toHaveBeenCalled());
    fireEvent.click(tile(/^You're going/));
    expect(screen.queryByRole('region', { name: 'Calendars' })).toBeNull();
    await act(async () => answer());
    await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1));
  });

  it('the toast’s Show opens the closed tile first, then scrolls to it, and is no tile press', async () => {
    await openTiles();
    fireEvent.click(tile(/^Subscribe to Neurotech/), { detail: 1, ...nextSpot() });
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    showToast();
    const expandedAtScroll: (string | null)[] = [];
    jest
      .spyOn(Element.prototype, 'scrollIntoView')
      .mockImplementation(() => void expandedAtScroll.push(tile(/^Calendars/).getAttribute('aria-expanded')));
    expect(tile(/^Calendars/)).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(expandedAtScroll).toEqual(['true']);
    expect(opened).not.toHaveBeenCalled();
  });
});

/* The Calendars page and a calendar's own page: the toast has no Show. */
describe('pages without the card', () => {
  async function expectPlainToast(name: string) {
    await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1));
    expect(toast.success.mock.lastCall[1]).toEqual({ className: 'toast' });
    showToast();
    expect(screen.getByTestId('toast').textContent).toBe(`You're subscribed to ${name}.`);
    expect(screen.queryByRole('button', { name: 'Show' })).toBeNull();
  }
  const openCalendarsPage = () =>
    renderPage(
      <CalendarsPage result={{ ok: true, items: ITEMS }} signedIn memberCity={null} serverTodayIso="2026-12-17" />,
    );

  it('the Calendars page: a subscription joins its list', async () => {
    await openCalendarsPage();
    press();
    await expectPlainToast('Neurotech');
    expect(within(screen.getByTestId('your-calendars')).getByText('Neurotech')).toBeInTheDocument();
  });

  it('the Calendars page: so does a new calendar', async () => {
    await openCalendarsPage();
    await createNeuro(screen.getByRole('button', { name: 'Create a calendar' }));
    await expectPlainToast('Neuro');
    expect(within(screen.getByTestId('your-calendars')).getByText('Neuro')).toBeInTheDocument();
  });

  it('a calendar’s own page: Subscribe alone', async () => {
    await renderPage(followButton);
    press();
    await expectPlainToast('Neurotech');
  });
});
