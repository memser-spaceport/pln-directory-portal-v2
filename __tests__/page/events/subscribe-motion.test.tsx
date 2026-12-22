import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { toast as toastify } from 'react-toastify';

import { YourCalendarsCard } from '@/components/page/events/all-events/YourCalendarsCard/YourCalendarsCard';
import { CalendarsPage } from '@/components/page/events/calendars/CalendarsPage/CalendarsPage';
import { CalendarFollowButton } from '@/components/page/events/calendars/FollowButton/CalendarFollowButton';
import {
  cancelSubscribeMotion,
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

async function openCalendars() {
  render(
    <QueryClientProvider client={client}>
      <CalendarsPage
        result={{ ok: true, items: [allEventsItem({ uid: 'b', city: 'Berlin', focusAreas: ['FA4'] })] }}
        signedIn
        memberCity={null}
        serverTodayIso="2026-12-17"
      />
    </QueryClientProvider>,
  );
  await waitFor(() => expect(client.isFetching()).toBe(0));
}
const card = () => within(screen.getAllByTestId('focus-area-card').find((c) => c.textContent?.includes('Neurotech'))!);
const press = (detail = 1) =>
  fireEvent.click(card().getByRole('button', { name: 'Subscribe to Neurotech' }), { detail });
const row = () => document.querySelector<HTMLElement>('[data-follow-key="focus:FA4"]');
const chip = () => document.querySelector<HTMLElement>('[data-fly-chip]');
const frames = (n = 3) =>
  act(async () => {
    for (let i = 0; i < n; i += 1) await new Promise((r) => requestAnimationFrame(r));
  });
const land = () => act(async () => flights[flights.length - 1].onfinish?.());
/** The last toast, on the page, as the container would show it. */
const showToast = () => render(<div data-testid="toast">{toast.success.mock.lastCall[0]}</div>);

describe('the Calendars page', () => {
  it('flies a chip from the pressed button to the open row, which then lights up', async () => {
    await openCalendars();
    press();
    await frames();

    expect(row()).toHaveClass('rowIncoming');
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
    expect(row()).toHaveClass('cellLanded');
    expect(row()).not.toHaveClass('cellNew');
    await waitFor(() => expect(row()).not.toHaveClass('cellLanded'), { timeout: 3000 });
  });

  it('with the row off screen the chip fades at the edge, and the row grows in', async () => {
    rowTop = -500;
    await openCalendars();
    press();
    await frames();
    const keyframes = animate.mock.calls[0][0];
    expect(keyframes[4]).toEqual({ transform: 'translate(40px, -16px) scale(1)', opacity: 0, offset: 1 });
    await land();
    expect(row()).toHaveClass('cellNew');
  });

  it('a keyboard press lands in place: no chip, the row grows in', async () => {
    await openCalendars();
    press(0);
    await frames();
    expect(animate).not.toHaveBeenCalled();
    expect(chip()).toBeNull();
    expect(row()).toHaveClass('cellNew');
  });

  it('a refused subscribe takes the chip away and marks nothing', async () => {
    let refuse = () => {};
    api.followCalendarTarget.mockImplementation(
      () => new Promise((_, reject) => (refuse = () => reject(new Error('down')))),
    );
    await openCalendars();
    press();
    await frames();
    expect(chip()).not.toBeNull();
    await act(async () => refuse());
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(chip()).toBeNull();
    await land();
    expect(row()).toBeNull();
    expect(document.querySelector('.cellLanded, .cellNew, .rowIncoming')).toBeNull();
  });

  it('the toast’s Show scrolls to Your calendars, then plays the highlight again', async () => {
    await openCalendars();
    press();
    await frames();
    await land();
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    showToast();
    expect(screen.getByTestId('toast').querySelector('span')?.textContent).toBe("You're subscribed to Neurotech.");
    await waitFor(() => expect(row()).not.toHaveClass('cellLanded'), { timeout: 3000 });

    const dismiss = jest.spyOn(toastify, 'dismiss');
    const scroll = jest.spyOn(Element.prototype, 'scrollIntoView');
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(scroll).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' });
    expect(scroll.mock.contexts[0]).toBe(document.querySelector('[data-your-calendars]'));
    expect(dismiss).toHaveBeenCalledWith(toast.success.mock.lastCall[1].toastId);
    // Not before the scroll has landed.
    await act(async () => new Promise((r) => setTimeout(r, 250)));
    expect(row()).not.toHaveClass('cellNew');
    await waitFor(() => expect(row()).toHaveClass('cellNew'));
  });

  it('a new calendar flies from "Create calendar" once it is made, with its dot and pin', async () => {
    await openCalendars();
    fireEvent.click(screen.getByRole('button', { name: 'Create a calendar' }));
    fireEvent.change(await screen.findByLabelText(/^Name/), { target: { value: 'Neuro' } });
    const areas = within(screen.getByRole('group', { name: 'Focus areas' }));
    fireEvent.click(areas.getByRole('button', { name: 'Neurotech' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create calendar' }), { detail: 1 });
    await waitFor(() => expect(chip()).toHaveTextContent('Neuro'));
    expect(animate.mock.calls[0][0][0].transform).toBe('translate(650px, 416px) scale(0.9)');
    expect(chip()!.querySelectorAll('.flyDot')).toHaveLength(1);
    expect(chip()!.querySelectorAll('svg')).toHaveLength(1);
    await land();
    expect(document.querySelector(`[data-follow-key="cal:${made.uid}"]`)).toHaveClass('cellLanded');
    showToast();
    expect(screen.getByRole('button', { name: 'Show' })).toBeInTheDocument();
  });

  it('a page with no Your calendars has no chip and no Show', async () => {
    render(
      <QueryClientProvider client={client}>
        <CalendarFollowButton target={{ type: 'FOCUS_AREA', value: 'FA4' }} name="Neurotech" signedIn />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(client.isFetching()).toBe(0));
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe to Neurotech' }), { detail: 1 });
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    await frames();
    expect(animate).not.toHaveBeenCalled();
    showToast();
    expect(screen.queryByRole('button', { name: 'Show' })).toBeNull();
  });
});

describe('All Events’ Your calendars card', () => {
  /** The card twice, as All Events renders it: one copy hidden by the breakpoint. */
  async function openCards() {
    const card = <YourCalendarsCard signedIn liveItems={[]} todayIso="2026-12-17" cities={[]} onPickCity={jest.fn()} />;
    render(
      <QueryClientProvider client={client}>
        <div hidden>{card}</div>
        <div data-testid="side">{card}</div>
        <CalendarFollowButton target={{ type: 'FOCUS_AREA', value: 'FA4' }} name="Neurotech" signedIn />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(client.isFetching()).toBe(0));
    return {
      card: screen.getByTestId('side').firstElementChild as HTMLElement,
      row: () => screen.getByTestId('side').querySelector('[data-follow-key="focus:FA4"]'),
    };
  }
  const subscribe = (detail = 1) =>
    fireEvent.click(screen.getByRole('button', { name: 'Subscribe to Neurotech' }), { detail });

  it('the chip lands in the visible copy: the card lights up, the row lifts and the bell rings, then all rest', async () => {
    const { card, row } = await openCards();
    subscribe();
    await frames();
    expect(row()).toHaveClass('rowIncoming');
    expect(card).not.toHaveClass('cardPulse');
    await land();
    expect(card).toHaveClass('card', 'cardPulse');
    expect(row()).toHaveClass('rowLanded');
    expect(card.querySelector('h2 svg')).toHaveClass('titleGlyph', 'bellRing');

    await waitFor(() => expect(card).not.toHaveClass('cardPulse'), { timeout: 3000 });
    expect(row()).not.toHaveAttribute('class');
    expect(card.querySelector('h2 svg')).not.toHaveClass('bellRing');
  });

  it('Show pressed while the first highlight plays starts it over, the row growing in', async () => {
    const { card, row } = await openCards();
    subscribe();
    await frames();
    await land();
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    showToast();
    const scroll = jest.spyOn(Element.prototype, 'scrollIntoView');
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(scroll.mock.contexts[0]).toBe(card);
    await waitFor(() => expect(row()).toHaveClass('rowNew'));
  });

  it('a second press takes it back: no chip, nothing marked', async () => {
    const { card } = await openCards();
    subscribe();
    await frames();
    expect(chip()).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Subscribed to Neurotech' }), { detail: 1 });
    expect(chip()).toBeNull();
    await land();
    expect(card).not.toHaveClass('cardPulse');
  });
});

describe('the motion holds nothing up', () => {
  it('the API is called at the press and the toast shows while the chip is in the air', async () => {
    await openCalendars();
    press();
    await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1));
    expect(api.followCalendarTarget).toHaveBeenCalledTimes(1);
    await frames();
    expect(chip()).not.toBeNull();
  });

  it('a flight the browser fails to start still subscribes, toasts and shows the row', async () => {
    // No Web Animations API.
    delete (Element.prototype as { animate?: unknown }).animate;
    await openCalendars();
    press();
    await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1));
    await frames();
    expect(chip()).toBeNull();
    expect(row()).toHaveClass('cellNew');
  });

  it('a flight that never ends lets the row show anyway', async () => {
    await openCalendars();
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
    await openCalendars();
    press();
    await frames();
    expect(animate).not.toHaveBeenCalled();
    expect(chip()).toBeNull();
    expect(row()).toHaveClass('cellNew');
    expect(row()).not.toHaveClass('rowIncoming');

    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    showToast();
    const scroll = jest.spyOn(Element.prototype, 'scrollIntoView');
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(scroll).toHaveBeenCalledWith({ behavior: 'auto', block: 'center' });
  });
});
