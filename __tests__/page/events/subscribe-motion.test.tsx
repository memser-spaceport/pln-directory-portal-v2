import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { toast as toastify } from 'react-toastify';

import { YourCalendarsCard } from '@/components/page/events/all-events/YourCalendarsCard/YourCalendarsCard';
import { CalendarNotificationsProvider } from '@/components/page/events/calendars/CalendarNotificationsContext';
import { CalendarModalHost } from '@/components/page/events/calendars/CalendarModal/CalendarModal';
import { CalendarsPage } from '@/components/page/events/calendars/CalendarsPage/CalendarsPage';
import { CalendarFollowButton } from '@/components/page/events/calendars/FollowButton/CalendarFollowButton';
import {
  cancelSubscribeMotion,
  launchSubscribeMotion,
  useYourCalendarsMotion,
} from '@/components/page/events/calendars/subscribeMotion/subscribeMotion';
import { useCurrentUserStore } from '@/services/auth/store';
import { allEventsItem } from '@/services/events/all-events.fixtures';
import * as service from '@/services/events/calendars.service';
import type { CalendarFollowResult, EventCalendar, MyEventCalendars } from '@/services/events/calendars.types';

/*
 * LAB-3705: a new subscription flies from the pressed button into Your calendars and lights its row up, and the toast's
 * Show scrolls to it; the prototype's motion (events-page-redesign, 2026-12-21). Under reduced motion the row is marked
 * at once. A real QueryClient, so the row joins as it does in the app: at the press.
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

/** Where each element is: the row 200px down unless a test scrolls it away, any button at 600 / 400. */
let rowTop = 200;
let reduced = false;
const box = (left: number, top: number, width: number, height: number) =>
  ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top }) as DOMRect;
let flights: { onfinish?: () => void; oncancel?: () => void }[] = [];
const animate = jest.fn();
const realMatchMedia = window.matchMedia;
let mine = NOTHING;
let client: QueryClient;

beforeEach(() => {
  jest.clearAllMocks();
  rowTop = 200;
  reduced = false;
  flights = [];
  mine = NOTHING;
  animate.mockImplementation(() => {
    const flight = {};
    flights.push(flight);
    return flight;
  });
  // Only the chip's: the modal's library animates its own elements the same way.
  Element.prototype.animate = function (this: HTMLElement, ...args: unknown[]) {
    if (this.dataset.flyChip !== undefined) return animate(...args);
    return { cancel: jest.fn(), finished: Promise.resolve(), addEventListener: jest.fn() } as unknown as Animation;
  } as typeof Element.prototype.animate;
  // jsdom lays nothing out: every element in the page counts as visible.
  Object.defineProperty(HTMLElement.prototype, 'offsetParent', {
    configurable: true,
    get(this: HTMLElement) {
      return this.closest('[hidden]') ? null : this.parentElement;
    },
  });
  jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    if (this.dataset.followKey) return box(40, rowTop, 300, 58);
    return this.tagName === 'BUTTON' ? box(600, 400, 100, 32) : box(0, 0, 0, 0);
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
  // The store outlives a test.
  act(() => ['focus:FA4', `cal:${made.uid}`].forEach(cancelSubscribeMotion));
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
const chip = () => document.querySelector<HTMLElement>('[data-fly-chip]');
const frames = (n = 3) =>
  act(async () => {
    for (let i = 0; i < n; i += 1) await new Promise((r) => requestAnimationFrame(r));
  });
const land = () => act(async () => flights[flights.length - 1].onfinish?.());
/** The last toast, on the page, as the container would show it. */
const showToast = () => render(<div data-testid="toast">{toast.success.mock.lastCall[0]}</div>);

describe('All Events', () => {
  it('flies a chip from the pressed button to the open row, which then lights up', async () => {
    await openAllEvents();
    press();
    await frames();

    expect(row()).toHaveClass('rowIncoming');
    expect(card()).not.toHaveClass('cardPulse');
    expect(chip()).toHaveTextContent('Neurotech');
    expect(chip()).toHaveAttribute('aria-hidden', 'true');
    expect(chip()!.querySelectorAll('.flyDot')).toHaveLength(1);
    const [keyframes, options] = animate.mock.calls[0];
    // The button's centre is 650 / 416; the row starts at 40 / 200.
    expect(keyframes).toEqual([
      { transform: 'translate(650px, 416px) scale(0.9)', opacity: 0, offset: 0 },
      { transform: 'translate(650px, 408px) scale(1.06)', opacity: 1, offset: 0.14 },
      { transform: 'translate(314.5px, 128px) scale(1.04)', opacity: 1, offset: 0.5, easing: 'ease-in' },
      { transform: 'translate(40px, 194px) scale(1)', opacity: 1, offset: 0.88 },
      { transform: 'translate(40px, 200px) scale(1)', opacity: 1, offset: 1 },
    ]);
    expect(options).toEqual({ duration: 820, easing: 'cubic-bezier(0.45, 0, 0.25, 1)', fill: 'forwards' });

    await land();
    expect(chip()).toBeNull();
    expect(row()).not.toHaveClass('rowIncoming');
    // Already open: it only glows.
    expect(row()).toHaveClass('rowLanded');
    expect(row()).not.toHaveClass('rowNew');
    expect(card()).toHaveClass('card', 'cardPulse');
    expect(card().querySelector('h2 svg')).toHaveClass('titleGlyph', 'bellRing');
    await waitFor(() => expect(card()).not.toHaveClass('cardPulse'), { timeout: 3000 });
    expect(row()).not.toHaveAttribute('class');
    expect(card().querySelector('h2 svg')).not.toHaveClass('bellRing');
  });

  it('with the row off screen the chip fades at the edge, and the row grows in', async () => {
    rowTop = -500;
    await openAllEvents();
    press();
    await frames();
    const keyframes = animate.mock.calls[0][0];
    expect(keyframes[4]).toEqual({ transform: 'translate(40px, -16px) scale(1)', opacity: 0, offset: 1 });
    await land();
    expect(row()).toHaveClass('rowNew');
  });

  it('a keyboard press lands in place: no chip, the row grows in', async () => {
    await openAllEvents();
    press(0);
    await frames();
    expect(animate).not.toHaveBeenCalled();
    expect(chip()).toBeNull();
    expect(row()).toHaveClass('rowNew');
  });

  it('a refused subscribe takes the chip away and marks nothing', async () => {
    let refuse = () => {};
    api.followCalendarTarget.mockImplementation(
      () => new Promise((_, reject) => (refuse = () => reject(new Error('down')))),
    );
    await openAllEvents();
    press();
    await frames();
    expect(chip()).not.toBeNull();
    await act(async () => refuse());
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(chip()).toBeNull();
    await land();
    expect(row()).toBeNull();
    expect(document.querySelector('.rowLanded, .rowNew, .rowIncoming, .cardPulse')).toBeNull();
  });

  it('the toast’s Show scrolls to Your calendars, then plays the highlight again', async () => {
    await openAllEvents();
    press();
    await frames();
    await land();
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    showToast();
    expect(screen.getByTestId('toast').querySelector('span')?.textContent).toBe("You're subscribed to Neurotech.");
    await waitFor(() => expect(row()).not.toHaveClass('rowLanded'), { timeout: 3000 });

    const dismiss = jest.spyOn(toastify, 'dismiss');
    const scroll = jest.spyOn(Element.prototype, 'scrollIntoView');
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(scroll).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' });
    expect(scroll.mock.contexts[0]).toBe(card());
    const { toastId, className } = toast.success.mock.lastCall[1];
    expect(dismiss).toHaveBeenCalledWith(toastId);
    // Fits a phone (subscribe-motion-styles.test.ts).
    expect(className).toBe('toast');
    // Not before the scroll has landed.
    await act(async () => new Promise((r) => setTimeout(r, 250)));
    expect(row()).not.toHaveClass('rowNew');
    await waitFor(() => expect(row()).toHaveClass('rowNew'));
  });

  it('a new calendar flies from "Create calendar" once it is made, with its dot and pin', async () => {
    await openAllEvents();
    await createNeuro(within(side()).getByRole('button', { name: 'Create a calendar' }));
    await waitFor(() => expect(chip()).toHaveTextContent('Neuro'));
    expect(animate.mock.calls[0][0][0].transform).toBe('translate(650px, 416px) scale(0.9)');
    expect(chip()!.querySelectorAll('.flyDot')).toHaveLength(1);
    expect(chip()!.querySelectorAll('svg')).toHaveLength(1);
    await land();
    expect(row(`cal:${made.uid}`)).toHaveClass('rowLanded');
    showToast();
    expect(screen.getByRole('button', { name: 'Show' })).toBeInTheDocument();
  });

  describe('while calendars notify', () => {
    const notice = "You'll get notified about new events and changes.";
    const said = () => screen.getByTestId('toast').querySelector('span')?.textContent;

    it('a subscription flies, and its toast has the notice and a working Show', async () => {
      await openAllEvents(true);
      press();
      await frames();
      expect(chip()).toHaveTextContent('Neurotech');
      await land();
      await waitFor(() => expect(toast.success).toHaveBeenCalled());
      showToast();
      expect(said()).toBe(`You're subscribed to Neurotech. ${notice}`);
      expect(toast.success.mock.lastCall[1].className).toBe('toast');
      const scroll = jest.spyOn(Element.prototype, 'scrollIntoView');
      fireEvent.click(screen.getByRole('button', { name: 'Show' }));
      expect(scroll).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(row()).toHaveClass('rowNew'));
    });

    it('so do a new calendar and its toast', async () => {
      await openAllEvents(true);
      await createNeuro(within(side()).getByRole('button', { name: 'Create a calendar' }));
      await waitFor(() => expect(chip()).toHaveTextContent('Neuro'));
      showToast();
      expect(said()).toBe(`You're subscribed to Neuro. ${notice}`);
      expect(screen.getByRole('button', { name: 'Show' })).toBeInTheDocument();
    });
  });

  it('Show pressed while the first highlight plays starts it over, the row growing in', async () => {
    await openAllEvents();
    press();
    await frames();
    await land();
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    showToast();
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));
    await waitFor(() => expect(row()).toHaveClass('rowNew'));
  });

  it('Show on the toast of a subscription since taken back scrolls, and lights nothing up', async () => {
    api.unfollowCalendarTarget.mockImplementation(async (target) => {
      mine = NOTHING;
      return { ...target, following: false } as CalendarFollowResult;
    });
    await openAllEvents(false, followButton);
    press(0);
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    showToast();
    fireEvent.click(screen.getByRole('button', { name: 'Subscribed to Neurotech' }), { detail: 0 });
    await waitFor(() => expect(row()).toBeNull());

    const scroll = jest.spyOn(Element.prototype, 'scrollIntoView');
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(scroll).toHaveBeenCalledTimes(1);
    // Past the scroll's 450ms.
    await act(async () => new Promise((resolve) => setTimeout(resolve, 600)));
    expect(card()).not.toHaveClass('cardPulse');
    expect(card().querySelector('.bellRing')).toBeNull();
  });

  it('Show late in the first highlight plays a whole one: the first one’s timer does not cut it short', async () => {
    await openAllEvents();
    press(0);
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(row()).toHaveClass('rowNew');
    showToast();
    await act(async () => new Promise((resolve) => setTimeout(resolve, 1500)));
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));
    // The first highlight's 2600ms are over by now, the second's are not.
    await act(async () => new Promise((resolve) => setTimeout(resolve, 1500)));
    expect(row()).toHaveClass('rowNew');
  }, 10000);

  it('taken back before the chip is made: none is made later', async () => {
    await openAllEvents();
    press();
    act(() => cancelSubscribeMotion('focus:FA4'));
    await frames(4);
    expect(chip()).toBeNull();
    expect(animate).not.toHaveBeenCalled();
    expect(card()).not.toHaveClass('cardPulse');
  });

  it('of two that join while a third is lit up, the last one stays lit up', async () => {
    const cities = ['Berlin', 'Lisbon', 'Porto'];
    function Rows() {
      const { rowProps } = useYourCalendarsMotion();
      return cities.map((city) => <li key={city} {...rowProps(`city:${city.toLowerCase()}`)} />);
    }
    const lit = () => Array.from(document.querySelectorAll<HTMLElement>('.rowNew')).map((el) => el.dataset.followKey);
    render(<Rows />);
    const join = (city: string) =>
      launchSubscribeMotion({ from: null, target: { type: 'CITY', value: city }, label: city });
    act(() => join('Berlin'));
    expect(lit()).toEqual(['city:berlin']);
    act(() => {
      join('Lisbon');
      join('Porto');
    });
    await frames(4);
    expect(lit()).toEqual(['city:porto']);
    act(() => cancelSubscribeMotion('city:porto'));
  });

  it('a second press takes it back: no chip, nothing marked', async () => {
    await openAllEvents(false, followButton);
    press();
    await frames();
    expect(chip()).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Subscribed to Neurotech' }), { detail: 1, ...nextSpot() });
    expect(chip()).toBeNull();
    await land();
    expect(card()).not.toHaveClass('cardPulse');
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

/* The prototype's Calendars page and a calendar's own page have no motion and no Show. */
describe('pages without the card', () => {
  /** Lets a flight start if one would, then checks that none did and the toast is the plain sentence. */
  async function expectStill(name: string) {
    await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1));
    await frames();
    expect(animate).not.toHaveBeenCalled();
    expect(chip()).toBeNull();
    expect(document.querySelector('.rowIncoming, .rowNew, .rowLanded, .cardPulse, .bellRing')).toBeNull();
    expect(toast.success.mock.lastCall[1]).toEqual({ className: 'toast' });
    showToast();
    expect(screen.getByTestId('toast').textContent).toBe(`You're subscribed to ${name}.`);
    expect(screen.queryByRole('button', { name: 'Show' })).toBeNull();
  }
  const openCalendarsPage = () =>
    renderPage(
      <CalendarsPage result={{ ok: true, items: ITEMS }} signedIn memberCity={null} serverTodayIso="2026-12-17" />,
    );

  it('the Calendars page: a subscription joins its list with nothing moving', async () => {
    await openCalendarsPage();
    press();
    await expectStill('Neurotech');
    expect(within(screen.getByTestId('your-calendars')).getByText('Neurotech')).toBeInTheDocument();
  });

  it('the Calendars page: so does a new calendar', async () => {
    await openCalendarsPage();
    await createNeuro(screen.getByRole('button', { name: 'Create a calendar' }));
    await expectStill('Neuro');
    expect(within(screen.getByTestId('your-calendars')).getByText('Neuro')).toBeInTheDocument();
  });

  it('a calendar’s own page: Subscribe alone', async () => {
    await renderPage(followButton);
    press();
    await expectStill('Neurotech');
  });
});

describe('the motion holds nothing up', () => {
  it('the API is called at the press and the toast shows while the chip is in the air', async () => {
    await openAllEvents();
    press();
    await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1));
    expect(api.followCalendarTarget).toHaveBeenCalledTimes(1);
    await frames();
    expect(chip()).not.toBeNull();
  });

  it('a flight the browser fails to start still subscribes, toasts and shows the row', async () => {
    // No Web Animations API.
    delete (Element.prototype as { animate?: unknown }).animate;
    await openAllEvents();
    press();
    await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1));
    await frames();
    expect(chip()).toBeNull();
    expect(row()).toHaveClass('rowNew');
  });

  it('a flight that never ends lets the row show anyway', async () => {
    await openAllEvents();
    press();
    await frames();
    expect(row()).toHaveClass('rowIncoming');
    await waitFor(() => expect(row()).not.toHaveClass('rowIncoming'), { timeout: 2500 });
    expect(chip()).toBeNull();
  });
});

describe('reduced motion', () => {
  it('no chip and no smooth scroll; the row is marked at once', async () => {
    reduced = true;
    await openAllEvents();
    press();
    await frames();
    expect(animate).not.toHaveBeenCalled();
    expect(chip()).toBeNull();
    expect(row()).toHaveClass('rowNew');
    expect(row()).not.toHaveClass('rowIncoming');

    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    showToast();
    const scroll = jest.spyOn(Element.prototype, 'scrollIntoView');
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(scroll).toHaveBeenCalledWith({ behavior: 'auto', block: 'center' });
  });
});
