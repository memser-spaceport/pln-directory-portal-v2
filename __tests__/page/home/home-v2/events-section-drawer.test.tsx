import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { EventsSection } from '@/components/page/home/HomeV2/EventsSection';
import { EventsQueryKeys } from '@/services/events/constants';
import type { IHomeEvent } from '@/types/home.types';

/*
 * LAB-3220: with the event drawer flag on, a signed-in member's rail rows open the drawer over Home, "Going" marks
 * come from their own upcoming events, and the drawer's "yes" shows a toast with a link to their profile.
 */

const flag = { on: true };
jest.mock('@/utils/event-drawer', () => ({
  get SHOW_EVENT_DRAWER() {
    return flag.on;
  },
}));

type DrawerProps = {
  eventUid: string | null;
  source: string;
  onClose: () => void;
  onGoing?: (notice: { eventName: string }) => void;
};
const drawers: DrawerProps[] = [];
// next/dynamic would hand back a loading placeholder; render a stand-in that records what the rail passes.
jest.mock(
  'next/dynamic',
  () => () =>
    function EventDrawerStandIn(props: DrawerProps) {
      drawers.push(props);
      return <div data-testid="event-drawer" data-uid={props.eventUid} data-source={props.source} />;
    },
);

const analytics = { onEventClicked: jest.fn(), onSeeAllClicked: jest.fn() };
jest.mock('@/analytics/home.analytics', () => ({ useHomeAnalytics: () => analytics }));

const viewer: { currentUser: { uid: string } | null } = { currentUser: { uid: 'm1' } };
jest.mock('@/services/auth/store', () => ({ useCurrentUserStore: () => viewer }));

const going: { data: unknown; isError: boolean; enabled: boolean[] } = { data: [], isError: false, enabled: [] };
jest.mock('@/services/events/hooks/useMyUpcomingEventUids', () => ({
  useMyUpcomingEventUids: (enabled: boolean) => {
    going.enabled.push(enabled);
    return { data: going.data, isError: going.isError };
  },
}));

const queryClient = { setQueryData: jest.fn() };
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQueryClient: () => queryClient,
}));

const prefetchEvent = jest.fn();
jest.mock('@/services/events/hooks/useEventDrawerQueries', () => ({
  usePrefetchEventDetail: () => prefetchEvent,
}));
// The hover preloads the drawer's module; keep the real one (forms, calendar) out of this test.
jest.mock('@/components/page/events/EventDrawer/EventDrawer', () => ({ EventDrawer: () => null }));

const toastSuccess = jest.fn();
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: (...a: unknown[]) => toastSuccess(...a) } }));

const events: IHomeEvent[] = [
  {
    uid: 'e1',
    name: 'libp2p Day',
    startDate: '2026-11-20T09:00:00.000Z',
    endDate: '2026-11-20T18:00:00.000Z',
    timezone: null,
    location: 'Lisbon',
    locationUid: 'loc-1',
  },
  {
    uid: 'e2',
    name: 'FIL Builders',
    startDate: '2026-11-24T09:00:00.000Z',
    endDate: '2026-11-26T18:00:00.000Z',
    timezone: null,
    location: 'Berlin',
    locationUid: 'loc-2',
  },
];

const renderRail = (signedIn = true) => render(<EventsSection events={events} total={7} signedIn={signedIn} />);
const row = (name: string) => screen.getByText(name).closest('li') as HTMLElement;

async function click(el: HTMLElement) {
  await act(async () => {
    fireEvent.click(el);
  });
}

describe('Home rail opens the event drawer (LAB-3220)', () => {
  beforeEach(() => {
    flag.on = true;
    viewer.currentUser = { uid: 'm1' };
    going.data = [];
    going.isError = false;
    going.enabled = [];
    drawers.length = 0;
    jest.clearAllMocks();
  });

  it('opens the drawer on the pressed event over Home, and still sends home-event-clicked', async () => {
    renderRail();

    expect(screen.queryByTestId('event-drawer')).not.toBeInTheDocument();
    expect(within(row('FIL Builders')).queryByRole('link')).not.toBeInTheDocument();

    await click(screen.getByRole('button', { name: 'FIL Builders' }));

    const drawer = screen.getByTestId('event-drawer');
    expect(drawer).toHaveAttribute('data-uid', 'e2');
    expect(drawer).toHaveAttribute('data-source', 'home');
    expect(analytics.onEventClicked).toHaveBeenCalledWith({ event_uid: 'e2', position: 2, signed_in: true });
  });

  it('asks nothing on the row itself', () => {
    renderRail();

    expect(screen.queryByRole('button', { name: /going/i })).not.toBeInTheDocument();
  });

  it('closes the drawer, keeping it mounted with no event so its exit plays (LAB-3649)', async () => {
    renderRail();
    await click(screen.getByRole('button', { name: 'libp2p Day' }));

    await act(async () => drawers[drawers.length - 1].onClose());

    expect(screen.getByTestId('event-drawer')).not.toHaveAttribute('data-uid');
    expect(drawers[drawers.length - 1]).toMatchObject({ eventUid: null, onGoing: undefined });
  });

  it("marks the events the viewer is going to with 'Going' in place of the arrow", () => {
    going.data = ['e2'];
    renderRail();

    expect(within(row('FIL Builders')).getByText('Going')).toBeInTheDocument();
    expect(within(row('libp2p Day')).queryByText('Going')).not.toBeInTheDocument();
    expect(going.enabled).toContain(true);
  });

  it('after "Yes", marks the row and toasts a link to their profile', async () => {
    renderRail();
    await click(screen.getByRole('button', { name: 'libp2p Day' }));

    await act(async () => drawers[drawers.length - 1].onGoing?.({ eventName: 'libp2p Day' }));

    const [key, update] = queryClient.setQueryData.mock.calls[0];
    expect(key).toEqual([EventsQueryKeys.MY_UPCOMING_EVENT_UIDS, 'm1']);
    expect(update(['e9'])).toEqual(['e9', 'e1']);
    expect(update(undefined)).toEqual(['e1']);

    render(<>{toastSuccess.mock.calls[0][0]}</>);
    expect(screen.getByText(/libp2p Day is on your profile\./)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View profile' })).toHaveAttribute('href', '/members/m1');
  });

  it('without the viewer’s events (failed request), shows no marks and rows still open the drawer', async () => {
    going.data = undefined;
    going.isError = true;
    renderRail();

    expect(screen.queryByText('Going')).not.toBeInTheDocument();
    await click(screen.getByRole('button', { name: 'libp2p Day' }));
    expect(screen.getByTestId('event-drawer')).toHaveAttribute('data-uid', 'e1');
  });

  it('signed out with the flag on, opens the drawer and never asks for the viewer’s events (LAB-3271)', async () => {
    viewer.currentUser = null;
    going.data = ['e1'];
    renderRail(false);

    expect(screen.queryByRole('link', { name: 'libp2p Day' })).not.toBeInTheDocument();
    expect(screen.queryByText('Going')).not.toBeInTheDocument();
    expect(going.enabled.every((enabled) => enabled === false)).toBe(true);

    await click(screen.getByRole('button', { name: 'libp2p Day' }));

    expect(screen.getByTestId('event-drawer')).toHaveAttribute('data-uid', 'e1');
    expect(analytics.onEventClicked).toHaveBeenCalledWith({ event_uid: 'e1', position: 1, signed_in: false });
  });

  it('with the flag off, a signed-in member keeps the calendar links and sees no marks', () => {
    flag.on = false;
    going.data = ['e1'];
    renderRail();

    expect(screen.getByRole('link', { name: 'libp2p Day' })).toBeInTheDocument();
    expect(screen.queryByText('Going')).not.toBeInTheDocument();
    expect(going.enabled.every((enabled) => enabled === false)).toBe(true);
  });
});

describe('Home rail prepares the drawer before the press', () => {
  beforeEach(() => {
    flag.on = true;
    viewer.currentUser = { uid: 'm1' };
    going.data = [];
    drawers.length = 0;
    jest.clearAllMocks();
  });

  it('prefetches the event when the pointer reaches a row', () => {
    renderRail();

    fireEvent.pointerEnter(screen.getByRole('button', { name: 'FIL Builders' }));

    expect(prefetchEvent).toHaveBeenCalledWith('e2');
  });

  it('prefetches the event when a row gets keyboard focus', () => {
    renderRail();

    fireEvent.focus(screen.getByRole('button', { name: 'libp2p Day' }));

    expect(prefetchEvent).toHaveBeenCalledWith('e1');
  });

  it('prefetches for signed-out rows too, which open the drawer (LAB-3271)', () => {
    viewer.currentUser = null;
    renderRail(false);

    fireEvent.pointerEnter(screen.getByRole('button', { name: 'FIL Builders' }));

    expect(prefetchEvent).toHaveBeenCalledWith('e2');
  });

  it('prefetches nothing with the flag off, where rows stay links', () => {
    flag.on = false;
    renderRail(false);

    fireEvent.pointerEnter(screen.getByRole('link', { name: 'FIL Builders' }));

    expect(prefetchEvent).not.toHaveBeenCalled();
  });
});

describe('Home rail "See all" count', () => {
  it('says "event" for one and "events" for more', () => {
    const { unmount } = render(<EventsSection events={events} total={1} signedIn />);
    expect(screen.getByRole('link', { name: 'See all 1 event' })).toBeInTheDocument();
    unmount();

    render(<EventsSection events={events} total={7} signedIn />);
    expect(screen.getByRole('link', { name: 'See all 7 events' })).toBeInTheDocument();
  });
});

describe('Home rail attendee count (LAB-3271)', () => {
  const withCounts = (counts: (number | undefined)[]) =>
    events.map((ev, i) => (counts[i] === undefined ? ev : { ...ev, goingCount: counts[i] }));

  it('shows "N going" when the count is 1 or more', () => {
    render(<EventsSection events={withCounts([1, 12])} total={2} signedIn />);

    expect(row('libp2p Day')).toHaveTextContent('Lisbon · 1 going');
    expect(row('FIL Builders')).toHaveTextContent('Berlin · 12 going');
  });

  it('shows no count for 0, or when the API sends none', () => {
    render(<EventsSection events={withCounts([0, undefined])} total={2} signedIn={false} />);

    expect(row('libp2p Day')).not.toHaveTextContent(/going/);
    expect(row('FIL Builders')).not.toHaveTextContent(/going/);
  });
});

describe('Home rail dates', () => {
  it("reads the tile and the range in the event's time zone, as All Events does", () => {
    const losAngeles: IHomeEvent = {
      uid: 'la',
      name: 'QA cutover',
      startDate: '2026-12-10T18:00:00.000Z',
      endDate: '2026-12-11T01:00:00.000Z',
      timezone: 'America/Los_Angeles',
      location: 'Los Angeles',
    };
    render(<EventsSection events={[losAngeles]} total={1} signedIn />);

    expect(row('QA cutover')).toHaveTextContent(/^DEC10QA cutover/);
    expect(row('QA cutover')).not.toHaveTextContent('Dec 10–11');
  });
});
