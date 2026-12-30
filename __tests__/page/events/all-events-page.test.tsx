import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';

import { AllEventsPage, type AllEventsPageProps } from '@/components/page/events/all-events/AllEventsPage';
import { useAllEventsFilterStore } from '@/services/events/all-events-filters.store';
import type { AllEventsItem } from '@/services/events/all-events.types';
import { allEventsItem as item, namedHosts } from '@/services/events/all-events.fixtures';

// The Node build, which the server runs; jsdom would resolve the browser build, which needs MessageChannel.
const { renderToString } = require('react-dom/server.node');

/*
 * LAB-3247 slice A (LAB-3317): the native All Events page. Header, Near you / Add location, Browse by city and the city
 * scope, the toolbar, rail and chips, the List, the states, `?event=` and the page's analytics.
 */

const refresh = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), prefetch: jest.fn(), refresh }),
  usePathname: () => '/events/all',
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

type DrawerProps = {
  eventUid: string | null;
  source: string;
  embed?: boolean;
  onClose: () => void;
  sequence?: string[];
  onNavigate?: (uid: string) => void;
};
jest.mock(
  'next/dynamic',
  () => () =>
    function EventDrawerStandIn(props: DrawerProps) {
      if (!props.eventUid) return null;
      return (
        <div
          data-testid="event-drawer"
          data-uid={props.eventUid}
          data-source={props.source}
          data-embed={String(!!props.embed)}
          data-sequence={(props.sequence ?? []).join(',')}
        >
          <button type="button" onClick={props.onClose}>
            Close drawer
          </button>
          <button
            type="button"
            onClick={() => {
              const seq = props.sequence ?? [];
              props.onNavigate?.(seq[seq.indexOf(props.eventUid as string) + 1]);
            }}
          >
            Next event
          </button>
        </div>
      );
    },
);
jest.mock('@/components/page/events/EventDrawer/EventDrawer', () => ({ EventDrawer: () => null }));

const analytics = {
  onEventsViewChanged: jest.fn(),
  onEventsWhenChanged: jest.fn(),
  onEventsYearChanged: jest.fn(),
  onEventsFiltersApplied: jest.fn(),
  onEventsCitySelected: jest.fn(),
  onEventsPastUnfolded: jest.fn(),
  onEventsSideCardClicked: jest.fn(),
  onEventsSideTileOpened: jest.fn(),
  onSubmitEventButtonClicked: jest.fn(),
  onEventsSubmissionsMenuOpened: jest.fn(),
  onEventsMySubmissionsClicked: jest.fn(),
  onGoToEventsButtonClicked: jest.fn(),
  onEventsEmbedLinkCopied: jest.fn(),
  onEventsEmbedCodeCopied: jest.fn(),
  onEventsEmbedViewed: jest.fn(),
  onEventsLocationDialogOpened: jest.fn(),
  onEventsLocationSaved: jest.fn(),
  onEventsLedeContributorsClicked: jest.fn(),
};
jest.mock('@/analytics/events.analytics', () => ({ useEventsAnalytics: () => analytics }));

// The share tip's storage (`useOneTimeCallout`, own suite): open until dismissed, or dismissed before the visit.
const shareTip = { startsOpen: false };
const mockShareTipKey = jest.fn();
const mockShareTipDismiss = jest.fn();
jest.mock('@/hooks/useOneTimeCallout', () => {
  const { useState } = jest.requireActual('react');
  return {
    useOneTimeCallout: (key: string) => {
      mockShareTipKey(key);
      const [dismissedHere, setDismissedHere] = useState(false);
      return {
        open: shareTip.startsOpen && !dismissedHere,
        dismiss: () => {
          mockShareTipDismiss(key);
          setDismissedHere(true);
        },
      };
    },
  };
});

const going = { uids: [] as string[], enabled: [] as boolean[] };
jest.mock('@/services/events/hooks/useMyUpcomingEventUids', () => ({
  useMyUpcomingEventUids: (enabled: boolean) => {
    going.enabled.push(enabled);
    return { data: enabled ? going.uids : undefined };
  },
}));
// LAB-3418: past events have their own suite (all-events-past.test.tsx); here there are none.
// The Event contributors tiles (LAB-3646): only where they go here; their own suite is event-contributors-section.test.tsx.
jest.mock('@/components/page/events/contributors/EventContributorsSection', () => ({
  EventContributorsSection: () => <div data-testid="event-contributors" />,
}));
jest.mock('@/services/events/hooks/usePastEvents', () => ({ usePastEvents: () => ({ data: [] }) }));
// The lede's browser fallback (LAB-3654): the tiles' summary query, read only when the server's counts are missing.
const summaryQuery: { enabled: boolean[]; data?: { teams: { total: number }; people: { total: number } } } = {
  enabled: [],
};
jest.mock('@/services/events/hooks/useContributorsSummary', () => ({
  useContributorsSummary: ({ enabled = true }: { enabled?: boolean } = {}) => {
    summaryQuery.enabled.push(enabled);
    return { data: enabled ? summaryQuery.data : undefined };
  },
}));
/** The chips from 1024px; below it the sticky head has its own row (LAB-3823). CSS shows one of them. */
const chipRow = () =>
  screen
    .queryAllByRole('group', { name: 'Applied filters' })
    .find((row) => !row.closest('[data-testid="events-sticky-controls"]')) ?? null;

beforeEach(() => {
  summaryQuery.enabled = [];
  summaryQuery.data = undefined;
});
jest.mock('@/services/events/hooks/useMyPastEventUids', () => ({ useMyPastEventUids: () => ({ data: [] }) }));
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQueryClient: () => ({ setQueryData: jest.fn() }),
}));
const prefetchEventDetail = jest.fn();
const prefetchOptions: { last?: { anonymous?: boolean } } = {};
jest.mock('@/services/events/hooks/useEventDrawerQueries', () => ({
  usePrefetchEventDetail: (options?: { anonymous?: boolean }) => {
    prefetchOptions.last = options;
    return prefetchEventDetail;
  },
}));
// The location dialog (LAB-3394) has its own test; here a stand-in says which row opened it.
jest.mock('@/components/page/events/all-events/LocationDialog', () => ({
  LocationDialog: (props: { from: string; viewerUid: string; onClose: () => void }) => (
    <div role="dialog" aria-label="Your location" data-from={props.from} data-uid={props.viewerUid}>
      <button type="button" onClick={props.onClose}>
        Cancel
      </button>
    </div>
  ),
}));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
// The Calendar's month picker (LAB-3460) is react-calendar, which ships ESM only; its own suite has a stand-in.
jest.mock('react-calendar', () => ({ __esModule: true, default: () => null }));
const { toast } = jest.requireMock('@/components/core/ToastContainer');

const CITIES = ['Lisbon', 'Dubai', 'Paris', 'Berlin', 'Tokyo', 'Denver', 'Bangalore'];

/** Lisbon ×4 (one online-only elsewhere), then one event in each other city. */
function sample(): AllEventsItem[] {
  return [
    ...[1, 2, 3, 4].map((n) =>
      item({
        uid: `lis${n}`,
        name: `Lisbon event ${n}`,
        startDate: `2030-12-0${n}T09:00:00Z`,
        startDay: `2030-12-0${n}`,
        endDay: `2030-12-0${n}`,
      }),
    ),
    item({
      uid: 'dai',
      name: 'DAI Summit',
      city: 'Bangalore',
      place: 'Bangalore, India',
      startDay: '2030-12-03',
      endDay: '2030-12-04',
      startTime: '9:00 AM',
      zone: 'UTC+5:30',
      hosts: namedHosts('Protocol Labs'),
      goingCount: 3,
      faces: [{ uid: 'f1', name: 'Ann', image: null }],
    }),
    item({
      uid: 'call',
      name: 'Community Call',
      city: null,
      place: null,
      mode: 'Virtual',
      startDay: '2030-12-05',
      endDay: '2030-12-05',
    }),
    ...CITIES.slice(1, 6).map((city, i) =>
      item({
        uid: city.toLowerCase(),
        name: `${city} meetup`,
        city,
        place: city,
        mode: i === 0 ? 'Hybrid' : 'In-Person',
        startDay: `2030-12-1${i}`,
        endDay: `2030-12-1${i}`,
      }),
    ),
  ];
}

function renderPage(over: Partial<AllEventsPageProps> = {}, url = '/events/all') {
  window.history.replaceState(null, '', url);
  return render(
    <AllEventsPage
      result={{ ok: true, items: sample() }}
      signedIn={false}
      viewerUid={null}
      memberCity={undefined}
      serverNow={Date.now()}
      serverTodayIso="2030-12-01"
      submitHref="https://irl.example/auth/labos?returnUrl=%2Fevents%2Fadd"
      {...over}
    />,
  );
}

const signedIn = (memberCity: string | null) => ({ signedIn: true, viewerUid: 'm1', memberCity });
const storeParams = () => useAllEventsFilterStore.getState().params;
/** An event's card in the list (or the view on show), not its row in a side card (LAB-3576). */
const card = (name: string) => {
  const list = document.querySelector('[data-live-start]') as HTMLElement | null;
  return (list ? within(list) : screen).getByRole('button', { name: new RegExp(name) });
};
/** The toolbar's door; the phone bar has a "Filters" button of its own. */
const filtersDoor = () => document.querySelector('[aria-controls="events-filters"]') as HTMLElement;
/** The rail, opened from "More filters" if it is closed (it starts closed since LAB-3576). */
const openRail = () => {
  const door = document.querySelector('[aria-controls="events-filters"]') as HTMLElement;
  if (!document.getElementById('events-filters')) fireEvent.click(door);
  return document.getElementById('events-filters') as HTMLElement;
};
/** The Live & upcoming tab's count (LAB-3418), in every view (Calendar too since LAB-3460). */
const toolbarCount = () => screen.getByRole('tab', { name: /^Live & upcoming/ }).textContent;

/** A side card in the side column (LAB-3576: the cards also render above the list for narrow screens). */
const sidePane = () => document.querySelector('.sidePane') as HTMLElement;
const sideRegion = (name: string | RegExp) => within(sidePane()).getByRole('region', { name });
const sideRegionOrNull = (name: string | RegExp) =>
  sidePane() ? within(sidePane()).queryByRole('region', { name }) : null;

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2030-12-01T10:00:00') });
  useAllEventsFilterStore.setState({ params: new URLSearchParams(), _clearImmediate: false });
  going.uids = [];
  going.enabled = [];
  jest.clearAllMocks();
});
afterEach(() => {
  act(() => jest.runOnlyPendingTimers());
  jest.useRealTimers();
});

describe('header and List', () => {
  it('links the production submit address, with no events app link and no iframe (LAB-3420)', () => {
    const { container } = renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Events' })).toBeInTheDocument();
    // The header has one markup for phones and wider screens, so no link means none on any viewport.
    const header = container.querySelector('header') as HTMLElement;
    // No contributor counts handed down: the sentence ends after "workshops" (LAB-3654).
    expect(within(header).getByText('Meetups, conferences and workshops.')).toBeInTheDocument();
    expect(header).not.toHaveTextContent(/Protocol Labs network/);
    expect(within(header).queryByRole('link', { name: /Open PL Events/ })).toBeNull();
    // "Submit an event" left the header for the sticky bars (LAB-3576), and is for a signed-in member only.
    expect(within(header).queryAllByRole('link')).toHaveLength(0);
    expect(screen.queryByRole('link', { name: /PL Events/ })).toBeNull();
    expect(screen.queryByRole('link', { name: /Submit an event/ })).toBeNull();
    expect(analytics.onGoToEventsButtonClicked).not.toHaveBeenCalled();
    expect(container.querySelector('iframe')).toBeNull();
    expect(toolbarCount()).toBe('Live & upcoming 11');
  });

  describe('the description says who runs the events (LAB-3654)', () => {
    const lede = (container: HTMLElement) => (container.querySelector('header') as HTMLElement).querySelector('p')!;
    const arrowIn = (link: HTMLElement) => link.querySelector('svg');

    it('reads "run by N teams and N people" with each count a link to its tab, the arrow on the last', () => {
      const { container } = renderPage({ contributors: { teams: 67, people: 130 } });
      expect(lede(container)).toHaveTextContent(/^Meetups, conferences and workshops, run by 67 teams and 130 people$/);
      const teams = within(lede(container)).getByRole('link', { name: '67 teams' });
      const people = within(lede(container)).getByRole('link', { name: '130 people' });
      expect(teams).toHaveAttribute('href', '/events/contributors?tab=teams');
      expect(people).toHaveAttribute('href', '/events/contributors');
      expect(arrowIn(teams)).toBeNull();
      expect(arrowIn(people)).not.toBeNull();
      expect(within(lede(container)).getAllByRole('link')).toHaveLength(2);
    });

    it('records which link was pressed', () => {
      const { container } = renderPage({ contributors: { teams: 67, people: 130 } });
      fireEvent.click(within(lede(container)).getByRole('link', { name: '67 teams' }));
      expect(analytics.onEventsLedeContributorsClicked).toHaveBeenLastCalledWith({ tab: 'teams' });
      fireEvent.click(within(lede(container)).getByRole('link', { name: '130 people' }));
      expect(analytics.onEventsLedeContributorsClicked).toHaveBeenLastCalledWith({ tab: 'people' });
      expect(analytics.onEventsLedeContributorsClicked).toHaveBeenCalledTimes(2);
    });

    it('says "1 team" and "1 person"', () => {
      const { container } = renderPage({ contributors: { teams: 1, people: 1 } });
      expect(lede(container)).toHaveTextContent(/^Meetups, conferences and workshops, run by 1 team and 1 person$/);
      expect(within(lede(container)).getByRole('link', { name: '1 team' })).toBeInTheDocument();
      expect(within(lede(container)).getByRole('link', { name: '1 person' })).toBeInTheDocument();
    });

    it('drops a count of 0, and the arrow moves to the link that is left', () => {
      const first = renderPage({ contributors: { teams: 0, people: 12 } });
      expect(lede(first.container)).toHaveTextContent(/^Meetups, conferences and workshops, run by 12 people$/);
      expect(within(lede(first.container)).getAllByRole('link')).toHaveLength(1);
      expect(arrowIn(within(lede(first.container)).getByRole('link', { name: '12 people' }))).not.toBeNull();
      first.unmount();

      const second = renderPage({ contributors: { teams: 5, people: 0 } });
      expect(lede(second.container)).toHaveTextContent(/^Meetups, conferences and workshops, run by 5 teams$/);
      const teams = within(lede(second.container)).getByRole('link', { name: '5 teams' });
      expect(teams).toHaveAttribute('href', '/events/contributors?tab=teams');
      expect(arrowIn(teams)).not.toBeNull();
      expect(within(lede(second.container)).getAllByRole('link')).toHaveLength(1);
    });

    describe('when the server had no counts in time', () => {
      it("fills the links in from the tiles' query once it answers", () => {
        summaryQuery.data = { teams: { total: 4 }, people: { total: 9 } };
        const { container } = renderPage({ contributors: null });
        expect(lede(container)).toHaveTextContent(/^Meetups, conferences and workshops, run by 4 teams and 9 people$/);
        expect(within(lede(container)).getByRole('link', { name: '9 people' })).toHaveAttribute(
          'href',
          '/events/contributors',
        );
        expect(summaryQuery.enabled).toContain(true);
      });

      it('keeps the short sentence while the query has not answered', () => {
        const { container } = renderPage({ contributors: null });
        expect(lede(container)).toHaveTextContent(/^Meetups, conferences and workshops\.$/);
        expect(summaryQuery.enabled).toContain(true);
      });

      it('asks for nothing when the server had the counts', () => {
        summaryQuery.data = { teams: { total: 4 }, people: { total: 9 } };
        const { container } = renderPage({ contributors: { teams: 67, people: 130 } });
        expect(lede(container)).toHaveTextContent(/run by 67 teams and 130 people$/);
        expect(summaryQuery.enabled).not.toContain(true);
      });

      it('asks for nothing in the embed', () => {
        summaryQuery.data = { teams: { total: 4 }, people: { total: 9 } };
        renderPage({ embed: true, contributors: undefined });
        expect(summaryQuery.enabled).not.toContain(true);
      });
    });

    it.each([
      ['failed to load', null],
      ['both 0', { teams: 0, people: 0 }],
    ])('ends after "workshops" with no links when the counts %s', (_, contributors) => {
      const { container } = renderPage({ contributors });
      expect(lede(container)).toHaveTextContent(/^Meetups, conferences and workshops\.$/);
      expect(within(lede(container)).queryAllByRole('link')).toHaveLength(0);
      expect(lede(container).querySelector('svg')).toBeNull();
    });

    it('is the same for a signed-in member; My Submissions left the header (LAB-3823)', () => {
      const { container } = renderPage({
        ...signedIn('Berlin'),
        submitInApp: true,
        contributors: { teams: 67, people: 130 },
      });
      expect(lede(container)).toHaveTextContent(/^Meetups, conferences and workshops, run by 67 teams and 130 people$/);
      const header = container.querySelector('header') as HTMLElement;
      expect(within(header).getAllByRole('link')).toHaveLength(2);
    });

    it('never shows in the embed, which has no header', () => {
      renderPage({ embed: true, contributors: { teams: 67, people: 130 } }, '/events/embed');
      expect(document.querySelector('header')).toBeNull();
      expect(screen.queryByRole('link', { name: '67 teams' })).toBeNull();
      expect(analytics.onEventsLedeContributorsClicked).not.toHaveBeenCalled();
    });
  });

  it('gives a signed-in member "Submit an event" in the toolbar and the Filters bar, to the portal in a new tab (LAB-3576)', () => {
    const { container } = renderPage(signedIn('Berlin'));
    const header = container.querySelector('header') as HTMLElement;
    expect(within(header).queryByRole('link', { name: /Submit an event/ })).toBeNull();
    const head = screen.getByTestId('events-sticky-controls');
    const links = within(head).getAllByRole('link', { name: 'Submit an event' });
    // One for 1024px and up (the toolbar), one below it (the Filters bar); CSS shows one.
    expect(links).toHaveLength(2);
    expect(links[0].closest('[data-events-toolbar]')).not.toBeNull();
    expect(links[1].closest('[data-events-filterbar]')).not.toBeNull();
    links.forEach((link) => {
      expect(link).toHaveAttribute('href', 'https://irl.example/auth/labos?returnUrl=%2Fevents%2Fadd');
      expect(link).toHaveAttribute('target', '_blank');
      expect(link.className).toMatch(/fill/);
      expect(link.className).toMatch(/primary/);
    });
    fireEvent.click(links[0]);
    expect(analytics.onSubmitEventButtonClicked).toHaveBeenCalledTimes(1);
  });

  describe('the Submissions menu, with events submitted in LabOS (LAB-3823)', () => {
    const inLabOS = () => ({ ...signedIn('Berlin'), submitHref: '/events/submit', submitInApp: true });
    const triggers = () => screen.getAllByRole('button', { name: 'Submissions' });

    it('takes the place of "Submit an event" in the toolbar and the Filters bar; both items open in the same tab', () => {
      renderPage(inLabOS());
      // One for 1024px and up, one below it; CSS shows one.
      expect(triggers().map((button) => !!button.closest('[data-events-toolbar]'))).toEqual([true, false]);
      expect(triggers()[1].closest('[data-events-filterbar]')).not.toBeNull();
      expect(screen.queryByRole('link', { name: 'Submit an event' })).toBeNull();

      fireEvent.click(triggers()[1]);
      expect(analytics.onEventsSubmissionsMenuOpened).toHaveBeenCalledTimes(1);
      const items = screen.getAllByRole('menuitem');
      expect(items.map((item) => [item.textContent, item.getAttribute('href')])).toEqual([
        ['Submit an event', '/events/submit'],
        ['My submissions', '/events/mine'],
      ]);
      items.forEach((item) => expect(item).not.toHaveAttribute('target'));
    });

    it.each([
      ['Submit an event', 'onSubmitEventButtonClicked'],
      ['My submissions', 'onEventsMySubmissionsClicked'],
    ] as const)('"%s" records its press', (name, event) => {
      renderPage(inLabOS());
      fireEvent.click(triggers()[0]);
      const item = screen.getByRole('menuitem', { name });
      // jsdom does not navigate.
      item.addEventListener('click', (e) => e.preventDefault());
      fireEvent.click(item);
      expect(analytics[event]).toHaveBeenCalledTimes(1);
      const other =
        event === 'onSubmitEventButtonClicked' ? 'onEventsMySubmissionsClicked' : 'onSubmitEventButtonClicked';
      expect(analytics[other]).not.toHaveBeenCalled();
    });

    it('is not there for a signed-out visitor', () => {
      renderPage({ submitHref: '/events/submit', submitInApp: true });
      expect(screen.queryByRole('button', { name: 'Submissions' })).toBeNull();
    });
  });

  it('reads a multi-day card in its own zone, with host, place and faces', () => {
    renderPage();
    const dai = card('DAI Summit');
    expect(within(dai).getByText('9:00 AM UTC+5:30 · Day 1 of 2')).toBeInTheDocument();
    expect(within(dai).getByText('By Protocol Labs')).toBeInTheDocument();
    expect(within(dai).getByText('Bangalore, India')).toBeInTheDocument();
    expect(within(dai).getByText('3 going')).toBeInTheDocument();
  });

  it('says "Online" for an online event and "also online" for a hybrid one', () => {
    renderPage();
    expect(within(card('Community Call')).getByText('Online')).toBeInTheDocument();
    expect(within(card('Dubai meetup')).getByText('Dubai · also online')).toBeInTheDocument();
  });

  it('moves a card’s count when the viewer says they are going or not, though the list is cached', () => {
    going.uids = [];
    const props = { ...signedIn('Berlin'), serverNow: Date.now(), result: { ok: true as const, items: sample() } };
    const { rerender } = render(
      <AllEventsPage {...props} serverTodayIso="2030-12-01" submitHref="https://irl.example/submit" />,
    );
    expect(within(card('DAI Summit')).getByText('3 going')).toBeInTheDocument();

    going.uids = ['dai'];
    rerender(<AllEventsPage {...props} serverTodayIso="2030-12-01" submitHref="https://irl.example/submit" />);
    expect(within(card('DAI Summit')).getByText('4 going')).toBeInTheDocument();

    going.uids = [];
    rerender(<AllEventsPage {...props} serverTodayIso="2030-12-01" submitHref="https://irl.example/submit" />);
    expect(within(card('DAI Summit')).getByText('3 going')).toBeInTheDocument();
  });

  it('marks an event the viewer is going to with the Going pill, and only that one', () => {
    going.uids = ['dai'];
    renderPage(signedIn('Berlin'));
    expect(within(card('DAI Summit')).getByText('Going')).toBeInTheDocument();
    expect(screen.getAllByText('Going')).toHaveLength(1);
  });
});

describe('the Live pill (LAB-3425)', () => {
  // The clock is 10:00 in the zone the tests run in, so these are built from instants around it.
  const iso = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
  const day = { startDay: '2030-12-01', endDay: '2030-12-01' };
  const around = () => [
    item({ uid: 'now', name: 'On now', startDate: iso(-30), endDate: iso(1.5), ...day }),
    item({ uid: 'soon', name: 'Starts soon', startDate: iso(1), endDate: iso(90), ...day }),
    item({
      uid: 'fest',
      name: 'Festival',
      startDate: iso(-3000),
      endDate: iso(3000),
      startDay: '2030-11-29',
      endDay: '2030-12-03',
    }),
  ];
  let hydrated: { container: HTMLElement; root?: ReturnType<typeof hydrateRoot> } | null = null;
  afterEach(() => {
    act(() => hydrated?.root?.unmount());
    hydrated?.container.remove();
    hydrated = null;
    jest.restoreAllMocks();
  });
  const live = () =>
    screen.queryAllByText('Live').map((el) => el.closest('[data-event-uid]')?.getAttribute('data-event-uid'));
  const render3 = (over: Partial<AllEventsPageProps> = {}, url?: string) =>
    renderPage({ result: { ok: true, items: around() }, ...over }, url);

  it('starts the time line of the cards under way, and only theirs', () => {
    render3();
    expect(live().sort()).toEqual(['fest', 'now']);
    const line = within(card('On now')).getByText('Live').parentElement as HTMLElement;
    expect(line).toHaveTextContent(/^Live 9:00 AM UTC\+0$/);
    expect(within(card('Festival')).getByText('Live').parentElement).toHaveTextContent(
      /^Live 9:00 AM UTC\+0 · Day 3 of 5$/,
    );
    // A screen reader hears the word apart from the time.
    expect(screen.getByRole('button', { name: /^Live 9:00 AM UTC\+0 ?On now/ })).toBeInTheDocument();
  });

  it('shows in the embed’s List too', () => {
    render3({ embed: true }, '/events/embed');
    expect(live().sort()).toEqual(['fest', 'now']);
  });

  it('appears at the start and goes at the end while the page stays open', () => {
    render3();
    expect(live().sort()).toEqual(['fest', 'now']);
    act(() => jest.advanceTimersByTime(59_999));
    expect(live().sort()).toEqual(['fest', 'now']);
    act(() => jest.advanceTimersByTime(1));
    expect(live().sort()).toEqual(['fest', 'now', 'soon']);
    // "On now" ends at half past the minute: at that instant it leaves the list, pill and all (LAB-3418).
    act(() => jest.advanceTimersByTime(29_999));
    expect(card('On now')).toBeInTheDocument();
    act(() => jest.advanceTimersByTime(1));
    expect(live().sort()).toEqual(['fest', 'soon']);
    expect(screen.queryByText('On now')).toBeNull();
  });

  it('ticks on the minute, whenever in the minute the page opened', () => {
    jest.setSystemTime(new Date('2030-12-01T10:00:40'));
    const items = [item({ uid: 'top', name: 'Top of the minute', startDate: iso(20 / 60), endDate: iso(90), ...day })];
    renderPage({ result: { ok: true, items } });
    act(() => jest.advanceTimersByTime(19_999));
    expect(live()).toEqual([]);
    act(() => jest.advanceTimersByTime(1));
    expect(live()).toEqual(['top']);
  });

  it('shows the page when the browser does not know an event’s zone', () => {
    const [, , fest] = around();
    renderPage({ result: { ok: true, items: [{ ...fest, timezone: 'Mars/Olympus_Mons' }] } });
    expect(live()).toEqual(['fest']);
  });

  it('listens to the tab only while it is open', () => {
    const add = jest.spyOn(document, 'addEventListener');
    const remove = jest.spyOn(document, 'removeEventListener');
    const handlers = (spy: jest.SpyInstance) =>
      spy.mock.calls.filter(([type]) => type === 'visibilitychange').map(([, handler]) => handler);
    const { unmount } = render3();
    const added = handlers(add);
    expect(added.length).toBeGreaterThan(0);
    unmount();
    expect(new Set(handlers(remove))).toEqual(new Set(added));
  });

  it('is right as soon as a hidden tab is shown again', () => {
    render3();
    jest.setSystemTime(Date.now() + 5 * 60_000);
    expect(live().sort()).toEqual(['fest', 'now']);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(live().sort()).toEqual(['fest', 'soon']);
  });

  it('runs one timer for the whole list, and stops it on leaving', () => {
    const before = jest.getTimerCount();
    const one = renderPage({ result: { ok: true, items: around().slice(0, 1) } });
    const withOne = jest.getTimerCount();
    one.unmount();
    // The view switch's pill (framer-motion, LAB-3648) has one animation frame queued; let it run out.
    act(() => jest.advanceTimersByTime(20));
    expect(jest.getTimerCount()).toBe(before);
    render3();
    expect(jest.getTimerCount()).toBe(withOne);
  });

  it('hydrates the server’s HTML without a mismatch, then follows the browser’s clock', async () => {
    window.history.replaceState(null, '', '/events/all');
    const page = (
      <AllEventsPage
        result={{ ok: true, items: around() }}
        signedIn={false}
        viewerUid={null}
        memberCity={undefined}
        serverNow={Date.now()}
        serverTodayIso="2030-12-01"
        submitHref="https://irl.example/submit"
      />
    );
    const container = document.createElement('div');
    container.innerHTML = renderToString(page);
    document.body.appendChild(container);
    hydrated = { container };
    expect(live().sort()).toEqual(['fest', 'now']);

    // The HTML reaches the browser five minutes later: "On now" is over and "Starts soon" has started.
    jest.setSystemTime(Date.now() + 5 * 60_000);
    const onRecoverableError = jest.fn();
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await act(async () => {
      hydrated = { container, root: hydrateRoot(container, page, { onRecoverableError }) };
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(consoleError.mock.calls.filter(([message]) => /hydrat/i.test(String(message)))).toEqual([]);
    expect(live().sort()).toEqual(['fest', 'soon']);
  });
});

describe('the switches are tabs (LAB-3425)', () => {
  const tabs = (name: string) =>
    within(screen.getByRole('tablist', { name }))
      .getAllByRole('tab')
      .map((tab) => [tab.textContent, tab.tagName, tab.getAttribute('aria-selected')]);

  it('keeps the roles, names and selection of List | Schedule and Week | Month', () => {
    renderPage();
    expect(tabs('View')).toEqual([
      ['List', 'BUTTON', 'true'],
      ['Schedule', 'BUTTON', 'false'],
    ]);
    fireEvent.click(screen.getByRole('tab', { name: 'Schedule' }));
    expect(tabs('View')).toEqual([
      ['List', 'BUTTON', 'false'],
      ['Schedule', 'BUTTON', 'true'],
    ]);
    expect(tabs('Schedule mode')).toEqual([
      ['Week', 'BUTTON', 'false'],
      ['Month', 'BUTTON', 'true'],
    ]);
    // The toolbar keeps its When tabs and their counts in Calendar (LAB-3460).
    expect(screen.queryByRole('heading', { name: /^Coming up/ })).toBeNull();
    expect(toolbarCount()).toBe('Live & upcoming 11');
  });

  it('takes every tab in with the keyboard', () => {
    renderPage({}, '/events/all?view=schedule');
    screen.getAllByRole('tab').forEach((tab) => {
      tab.focus();
      expect(tab).toHaveFocus();
      expect(tab.tabIndex).toBe(0);
    });
  });

  // LAB-3648: the view switch's white is one pill that slides (PillSwitch); the switch does what it did before.
  it('moves the view, the address and the pill on a press, records it once, and nothing for the view on show', () => {
    renderPage();
    const viewTab = (name: string) => within(screen.getByRole('tablist', { name: 'View' })).getByRole('tab', { name });
    const pills = () => screen.getByRole('tablist', { name: 'View' }).querySelectorAll('[class*="viewPill"]');
    expect(pills()).toHaveLength(1);
    expect(viewTab('List')).toContainElement(pills()[0] as HTMLElement);

    fireEvent.click(viewTab('Schedule'));
    act(() => jest.runOnlyPendingTimers());
    expect(storeParams().get('view')).toBe('schedule');
    expect(new URLSearchParams(window.location.search).get('view')).toBe('schedule');
    expect(analytics.onEventsViewChanged).toHaveBeenCalledTimes(1);
    expect(analytics.onEventsViewChanged).toHaveBeenLastCalledWith({ view: 'calendar', mode: 'month' });
    expect(viewTab('Schedule')).toHaveAttribute('aria-selected', 'true');
    expect(viewTab('Schedule').className).toContain('viewBtnActive');
    expect(viewTab('List').className).not.toContain('viewBtnActive');
    expect(pills()).toHaveLength(1);
    expect(viewTab('Schedule')).toContainElement(pills()[0] as HTMLElement);
    expect(screen.getByTestId('events-calendar')).toBeInTheDocument();

    fireEvent.click(viewTab('Schedule'));
    expect(analytics.onEventsViewChanged).toHaveBeenCalledTimes(1);

    fireEvent.click(viewTab('List'));
    act(() => jest.runOnlyPendingTimers());
    expect(storeParams().get('view')).toBeNull();
    expect(new URLSearchParams(window.location.search).get('view')).toBeNull();
    expect(analytics.onEventsViewChanged).toHaveBeenLastCalledWith({ view: 'list' });
    expect(viewTab('List')).toContainElement(pills()[0] as HTMLElement);
  });
});

/*
 * LAB-3665: the Calendar view is Schedule. The address says `view=schedule`; `view=calendar`, from links and embeds made
 * before, still opens it. Analytics keep `calendar`, so the PostHog series stay one.
 */
describe('the Schedule view (LAB-3665)', () => {
  const writeText = jest.fn();
  beforeEach(() => {
    writeText.mockReset().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  });
  const viewTablist = () => screen.getByRole('tablist', { name: 'View' });
  const viewLabels = () =>
    within(viewTablist())
      .getAllByRole('tab')
      .map((tab) => tab.textContent);
  const selectedView = () => within(viewTablist()).getByRole('tab', { selected: true }).textContent;
  const addressView = () => new URLSearchParams(window.location.search).get('view');
  const footLink = () => screen.getByRole('link', { name: /All events on PL Directory/ });

  it('names the view Schedule in the view switch, and no view reads Calendar', () => {
    renderPage();
    expect(viewLabels()).toContain('Schedule');
    expect(viewLabels()).not.toContain('Calendar');
  });

  it.each(['schedule', 'calendar'])('opens Schedule for `view=%s` and leaves the address as it came', (value) => {
    renderPage({}, `/events/all?view=${value}&cal=week`);
    act(() => jest.runOnlyPendingTimers());
    expect(selectedView()).toBe('Schedule');
    expect(screen.getByTestId('events-calendar')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Week' })).toHaveAttribute('aria-selected', 'true');
    expect(addressView()).toBe(value);
  });

  it('writes `view=schedule` on a press on Schedule, and records `calendar`', () => {
    renderPage();
    fireEvent.click(within(viewTablist()).getByRole('tab', { name: 'Schedule' }));
    act(() => jest.runOnlyPendingTimers());
    expect(addressView()).toBe('schedule');
    expect(storeParams().get('view')).toBe('schedule');
    expect(analytics.onEventsViewChanged).toHaveBeenLastCalledWith({ view: 'calendar', mode: 'month' });
  });

  it('names it Schedule in the phone view picker, and a pick writes `view=schedule`', async () => {
    renderPage();
    const picker = screen.getByRole('button', { name: /^List/ });
    await act(async () => fireEvent.click(picker));
    const items = await screen.findAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toContain('Schedule');
    expect(items.map((item) => item.textContent)).not.toContain('Calendar');
    await act(async () => fireEvent.click(screen.getByRole('menuitem', { name: 'Schedule' })));
    act(() => jest.runOnlyPendingTimers());
    expect(addressView()).toBe('schedule');
    expect(screen.getByRole('button', { name: /^Schedule/ })).toBeInTheDocument();
    expect(analytics.onEventsViewChanged).toHaveBeenLastCalledWith({ view: 'calendar', mode: 'month' });
  });

  it('shares and embeds `view=schedule` from a link that still says `view=calendar`', async () => {
    renderPage({}, '/events/all?view=calendar&cal=month&city=Lisbon');
    fireEvent.click(within(screen.getByRole('banner')).getByRole('button', { name: 'Share' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('menuitem', { name: 'Copy link' }));
    });
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/events/all?view=schedule&cal=month&city=Lisbon`);

    fireEvent.click(screen.getByRole('menuitem', { name: 'Embed on a website' }));
    act(() => jest.advanceTimersByTime(0));
    const dialog = screen.getByRole('dialog', { name: 'Embed these events' });
    expect(within(dialog).getByText('Month schedule · Lisbon')).toBeInTheDocument();
    expect(dialog.querySelector('iframe')).toHaveAttribute('src', '/events/embed?view=schedule&cal=month&city=Lisbon');
    expect(within(dialog).getByLabelText('Embed code').textContent).toContain(
      `${window.location.origin}/events/embed?view=schedule&amp;cal=month&amp;city=Lisbon`,
    );
    await act(async () => fireEvent.click(within(dialog).getByRole('button', { name: 'Copy link' })));
    expect(writeText).toHaveBeenLastCalledWith(
      `${window.location.origin}/events/embed?view=schedule&cal=month&city=Lisbon`,
    );
    expect(analytics.onEventsEmbedLinkCopied).toHaveBeenCalledWith(expect.objectContaining({ view: 'calendar' }));
  });

  it.each(['schedule', 'calendar'])(
    'opens Schedule in the embed for `view=%s`, records `calendar` and links to `view=schedule`',
    (value) => {
      renderPage({ embed: true }, `/events/embed?view=${value}&cal=week&mode=Online`);
      expect(screen.getByTestId('events-calendar')).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: 'Week' })).toHaveAttribute('aria-selected', 'true');
      expect(analytics.onEventsEmbedViewed).toHaveBeenCalledWith(expect.objectContaining({ view: 'calendar' }));
      expect(footLink()).toHaveAttribute('href', '/events/all?view=schedule&cal=week&mode=Online');
    },
  );
});

describe('the applied filters in the sticky head below 1024px (LAB-3823)', () => {
  const head = () => screen.getByTestId('events-sticky-controls');
  const row = () => within(head()).queryByRole('group', { name: 'Applied filters' });
  const line = () => document.querySelector('.stickyChips') as HTMLElement;
  const texts = () =>
    within(row()!)
      .getAllByRole('button')
      .map((button) => button.textContent);

  it('reads the count, then every filter with focus areas and cities, then "Clear all"', () => {
    renderPage({}, '/events/all?focus=FA4&city=Lisbon&mode=Online');
    expect(line().firstElementChild).toHaveTextContent(/^0 events$/);
    expect(texts()).toEqual(['Neurotech', 'Lisbon', 'Online', 'Clear all']);
  });

  it('is one line that scrolls, and reads a new count aloud', () => {
    renderPage({}, '/events/all?city=Dubai');
    expect(row()).toHaveClass('scrolling');
    expect(line().firstElementChild).toHaveAttribute('aria-live', 'polite');
  });

  // The list, not a button: a second Enter there would press it.
  it('follows the removed chip, and hands the focus to the next one, then to the list', () => {
    renderPage({}, '/events/all?city=Dubai&mode=Hybrid');
    const chip = (name: string) => within(row()!).getByRole('button', { name: `Remove filter ${name}` });
    chip('Dubai').focus();
    fireEvent.click(chip('Dubai'));
    expect(storeParams().toString()).toBe('mode=Hybrid');
    expect(line().firstElementChild).toHaveTextContent(/^1 event$/);
    expect(chip('Hybrid')).toHaveFocus();
    fireEvent.click(chip('Hybrid'));
    expect(row()).toBeNull();
    expect(screen.getByRole('group', { name: 'Events list' })).toHaveFocus();
  });

  it('with one filter has "Clear all" too, which keeps the view and leaves no row', () => {
    renderPage({}, '/events/all?view=schedule&focus=FA4');
    const clear = within(row()!).getByRole('button', { name: 'Clear all' });
    clear.focus();
    fireEvent.click(clear);
    expect(screen.getByRole('group', { name: 'Events list' })).toHaveFocus();
    expect(storeParams().toString()).toBe('view=schedule');
    expect(row()).toBeNull();
    expect(line()).toHaveClass('stickyChipsNone');
    expect(line().textContent).toBe('');
  });
});

describe('the tiles above the list below 1200px (LAB-3823)', () => {
  const strip = () => document.querySelector('.strip') as HTMLElement;
  const tile = (name: RegExp) => within(strip()).getByRole('button', { name });

  it('counts every event near you, though it lists 3; "Change" is at the foot', () => {
    renderPage(signedIn('Lisbon'));
    fireEvent.click(tile(/^Near you 4 events$/));
    const panel = within(within(strip()).getByRole('region', { name: 'Near you' }));
    expect(panel.getAllByRole('listitem')).toHaveLength(3);
    // The tile is the heading.
    expect(panel.queryByRole('heading')).toBeNull();
    expect(panel.getByRole('button', { name: 'All Lisbon events' })).toBeInTheDocument();
    fireEvent.click(panel.getByRole('button', { name: 'Change your location' }));
    expect(analytics.onEventsLocationDialogOpened).toHaveBeenCalledWith({ from: 'change' });
  });

  it.each([
    ['Reykjavik', /^Near you 0 events$/, 'Nothing coming up in Reykjavik yet.'],
    [null, /^Near you Set city$/, "Add your location to your profile and we'll show what's coming up nearby."],
  ])('with the location %s it reads so', (city, name, text) => {
    renderPage(signedIn(city));
    fireEvent.click(tile(name));
    expect(within(within(strip()).getByRole('region', { name: 'Near you' })).getByText(text)).toBeInTheDocument();
  });

  it('is closed on load, opens one at a time and records only an opening', () => {
    going.uids = ['lis1'];
    renderPage(signedIn('Lisbon'));
    const [goingTile, near] = [tile(/^You're going/), tile(/^Near you/)];
    const open = () => [goingTile, near].map((button) => button.getAttribute('aria-expanded'));
    const panels = () =>
      within(strip())
        .queryAllByRole('region')
        .map((region) => region.id);
    expect(open()).toEqual(['false', 'false']);
    expect(panels()).toEqual([]);
    fireEvent.click(goingTile);
    expect(panels()).toEqual([goingTile.getAttribute('aria-controls')]);
    fireEvent.click(near);
    expect(open()).toEqual(['false', 'true']);
    expect(panels()).toEqual([near.getAttribute('aria-controls')]);
    fireEvent.click(near);
    expect(panels()).toEqual([]);
    expect(analytics.onEventsSideTileOpened.mock.calls).toEqual([[{ card: 'going' }], [{ card: 'near-you' }]]);
  });

  it('a tile that went while open comes back closed: "All Lisbon events", then the city cleared', () => {
    going.uids = ['lis1'];
    renderPage(signedIn('Lisbon'));
    fireEvent.click(tile(/^Near you/));
    const panel = within(strip()).getByRole('region', { name: 'Near you' });
    fireEvent.click(within(panel).getByRole('button', { name: 'All Lisbon events' }));
    expect(within(strip()).queryByRole('button', { name: /^Near you/ })).toBeNull();
    fireEvent.click(within(chipRow()!).getByRole('button', { name: 'Clear all' }));
    expect(tile(/^Near you/)).toHaveAttribute('aria-expanded', 'false');
    expect(within(strip()).queryByRole('region')).toBeNull();
  });

  it('is not there with nothing to show: signed out, with calendars off', () => {
    renderPage();
    expect(strip()).toBeNull();
  });
});

describe('Near you (LAB-3540 section 0.1)', () => {
  const nearCard = (city: string) => sideRegion(`Near you in ${city}`);
  const rows = (region: HTMLElement) =>
    Array.from(region.querySelectorAll('[data-event-uid]')).map((t) => t.getAttribute('data-event-uid'));

  it('shows the 3 soonest events in the member’s city under the side calendar, as date tiles', () => {
    renderPage(signedIn('lisbon, portugal'));
    const near = nearCard('Lisbon');
    expect(rows(near)).toEqual(['lis1', 'lis2', 'lis3']);
    const calendar = screen.getByRole('navigation', { name: 'Jump to a date' });
    expect(calendar.compareDocumentPosition(near) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(near).getByRole('button', { name: /Lisbon event 1/ })).toBeInTheDocument();
  });

  it('opens an event from its row, and "All Lisbon events" picks the city', () => {
    renderPage(signedIn('Lisbon'));
    fireEvent.click(within(nearCard('Lisbon')).getByRole('button', { name: /Lisbon event 1/ }));
    expect(storeParams().get('event')).toBe('lis1');
    fireEvent.click(within(nearCard('Lisbon')).getByRole('button', { name: 'All Lisbon events' }));
    expect(storeParams().get('city')).toBe('Lisbon');
    expect(analytics.onEventsCitySelected).toHaveBeenCalledWith({ city: 'Lisbon', from: 'near-you' });
  });

  it('asks a member with no location to add one on their profile (LAB-3540 section 0.1)', () => {
    renderPage(signedIn(null));
    const near = sideRegion('Events near you');
    expect(within(near).getByText('See events near you')).toBeInTheDocument();
    expect(within(near).getByRole('link', { name: 'Add location' })).toHaveAttribute('href', '/members/m1');
    expect(within(near).queryByRole('button', { name: 'Add location' })).toBeNull();
    expect(screen.queryByRole('dialog', { name: 'Your location' })).toBeNull();
  });

  it('lets a member with a location change it from beside the heading (LAB-3394)', () => {
    renderPage(signedIn('Lisbon'));
    fireEvent.click(within(nearCard('Lisbon')).getByRole('button', { name: 'Change your location' }));
    expect(screen.getByRole('dialog', { name: 'Your location' })).toHaveAttribute('data-from', 'change');
    expect(analytics.onEventsLocationDialogOpened).toHaveBeenCalledWith({ from: 'change' });
  });

  it('offers to change a location with no upcoming event in it (LAB-3394)', () => {
    renderPage(signedIn('Reykjavik'));
    const near = nearCard('Reykjavik');
    expect(within(near).getByText('Nothing coming up in Reykjavik yet.')).toBeInTheDocument();
    expect(within(near).queryByRole('button', { name: 'Change your location' })).toBeNull();
    fireEvent.click(within(near).getByRole('button', { name: 'Change location' }));
    expect(screen.getByRole('dialog', { name: 'Your location' })).toHaveAttribute('data-from', 'no-events');
  });

  it('shows on List’s Live & upcoming with no city picked: with other filters, not in Calendar or Past', () => {
    const { unmount } = renderPage(signedIn('Lisbon'));
    expect(nearCard('Lisbon')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Schedule/ }));
    expect(sideRegionOrNull('Near you in Lisbon')).toBeNull();
    unmount();

    const filtered = renderPage(signedIn('Lisbon'), '/events/all?mode=Hybrid');
    expect(nearCard('Lisbon')).toBeInTheDocument();
    filtered.unmount();

    const past = renderPage(signedIn('Lisbon'), '/events/all?when=past');
    expect(sideRegionOrNull('Near you in Lisbon')).toBeNull();
    past.unmount();

    renderPage(signedIn(null), '/events/all?view=schedule');
    expect(screen.queryByText('See events near you')).toBeNull();
  });

  it('has no location section above the list, no Browse by city and no list heading', () => {
    renderPage(signedIn('Lisbon'));
    expect(screen.queryByRole('heading', { name: 'Browse by city' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'All live & upcoming' })).toBeNull();
    expect(nearCard('Lisbon').closest('.sidePane')).not.toBeNull();
  });

  it('shows a chosen city as its pressed location pill in Calendar, where the city header does not show (LAB-3576)', () => {
    renderPage(signedIn('Lisbon'), '/events/all?view=schedule&city=Dubai');
    expect(screen.queryByRole('heading', { name: 'Dubai' })).toBeNull();
    const location = screen.getByRole('group', { name: 'Location' });
    expect(within(location).getByRole('button', { name: /^Dubai/, pressed: true })).toBeInTheDocument();
  });

  it('gives way to the city header when a city is chosen', () => {
    renderPage(signedIn('Lisbon'), '/events/all?city=Dubai');
    expect(screen.queryByText(/Near you in/)).toBeNull();
  });

  it('shows nothing to a signed-out visitor, and never asks for their going events', () => {
    renderPage();
    expect(screen.queryByText(/Near you in/)).toBeNull();
    expect(screen.queryByText('See events near you')).toBeNull();
    expect(going.enabled.every((e) => e === false)).toBe(true);
  });
});

describe('the city header (LAB-3540 section 5)', () => {
  it('scopes the page to one city with gradient art and its code, and leaves it again', () => {
    renderPage({}, '/events/all?city=Dubai');
    expect(screen.getByRole('heading', { name: 'Dubai' })).toBeInTheDocument();
    expect(screen.getByText('DUB')).toBeInTheDocument();
    expect(screen.getByText('DUB').closest('[data-testid="event-cover"]')).not.toBeNull();
    expect(toolbarCount()).toBe('Live & upcoming 1');
    expect(screen.getByText(/1 live & upcoming event · Dec 10 · Times in Dubai time \(UTC\+0\)/)).toBeInTheDocument();
    expect(screen.queryByText('Lisbon event 1')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'All cities' }));
    expect(storeParams().get('city')).toBeNull();
    expect(analytics.onEventsCitySelected).not.toHaveBeenCalled();
    expect(screen.getAllByText('Lisbon event 1').length).toBeGreaterThan(0);
  });
});

describe('filters', () => {
  it('shows the rail on desktop, and the toolbar closes and opens it', () => {
    renderPage(signedIn('Berlin'));
    const rail = openRail();
    expect(within(rail).getByText('Search events')).toBeInTheDocument();
    expect(within(rail).getByText("Events I'm going to")).toBeInTheDocument();
    expect(within(rail).getByText('Mode')).toBeInTheDocument();
    expect(filtersDoor()).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(within(rail).getByRole('button', { name: 'Hide filters' }));
    expect(document.getElementById('events-filters')).toBeNull();
    fireEvent.click(filtersDoor());
    expect(document.getElementById('events-filters')).not.toBeNull();
  });

  it('leaves out a facet with one value, and the going switch when signed out', () => {
    renderPage({ result: { ok: true, items: [item({ uid: 'a' }), item({ uid: 'b', city: 'Dubai' })] } });
    const rail = openRail();
    expect(within(rail).queryByText('Mode')).toBeNull();
    expect(within(rail).getByText('City')).toBeInTheDocument();
    expect(within(rail).queryByText("Events I'm going to")).toBeNull();
  });

  it('offers Access type, Focus area, Topic and Host once the events carry them, and hides them before', () => {
    const detailed = [
      item({ uid: 'a', access: 'PAID', hosts: namedHosts('Protocol Labs'), focusAreas: ['FA3'], tags: ['AI'] }),
      item({
        uid: 'b',
        city: 'Dubai',
        access: 'INVITE ONLY',
        hosts: namedHosts('Filecoin Foundation'),
        focusAreas: ['FA4'],
        tags: ['Storage'],
      }),
    ];
    const { unmount } = renderPage({ result: { ok: true, items: detailed } });
    let rail = openRail();
    const titles = ['Focus area', 'Host', 'City', 'Topic', 'Access type'];
    titles.forEach((title) => expect(within(rail).getByText(title)).toBeInTheDocument());
    // LAB-3540 section 0.4: Search, Focus area, Host, City, Topic, Mode, Access type, then Show.
    const text = rail.textContent ?? '';
    expect(titles.map((t) => text.indexOf(t))).toEqual([...titles.map((t) => text.indexOf(t))].sort((x, y) => x - y));
    // LAB-3404: names, never codes.
    expect(within(rail).getByText('AI & Robotics')).toBeInTheDocument();
    expect(text).not.toMatch(/FA\d/);
    unmount();

    renderPage();
    rail = openRail();
    ['Access type', 'Focus area', 'Topic'].forEach((title) => expect(within(rail).queryByText(title)).toBeNull());
  });

  it('narrows the events by host and shows it as a chip', () => {
    renderPage({}, '/events/all?host=Protocol Labs');
    expect(toolbarCount()).toBe('Live & upcoming 1');
    expect(screen.getByText('DAI Summit')).toBeInTheDocument();
    fireEvent.click(within(chipRow()!).getByRole('button', { name: 'Remove filter Protocol Labs' }));
    expect(storeParams().get('host')).toBeNull();
  });

  it('Access type offers "RSVP", and an old ?access=Free link shows an RSVP chip (LAB-3407)', () => {
    const items = [item({ uid: 'a', name: 'Open night', access: 'FREE w/ RSVP' }), item({ uid: 'b', access: 'PAID' })];
    renderPage({ result: { ok: true, items } }, '/events/all?access=Free');
    expect(toolbarCount()).toBe('Live & upcoming 1');
    expect(screen.getByText('Open night')).toBeInTheDocument();
    expect(within(chipRow()!).getByRole('button', { name: 'Remove filter RSVP' })).toBeInTheDocument();
    // The card names how you get in only when it isn't the usual RSVP.
    expect(screen.queryByText('RSVP to save your spot')).toBeNull();
    const rail = openRail();
    expect(within(rail).getByText('RSVP')).toBeInTheDocument();
    expect(within(rail).queryByText('Free')).toBeNull();
  });

  it('a focus area shows as its pressed pill, by name, and the link keeps the code (LAB-3404, LAB-3540)', () => {
    renderPage({}, '/events/all?focus=FA4');
    fireEvent.click(filtersDoor());
    const pills = screen.getByRole('group', { name: 'Focus areas' });
    fireEvent.click(within(pills).getByRole('button', { name: /^Neurotech/, pressed: true }));
    expect(storeParams().get('focus')).toBeNull();
  });

  it('an applied focus area no event has still shows its name in the rail (LAB-3404)', () => {
    renderPage({}, '/events/all?focus=FA2');
    const rail = openRail();
    expect(within(rail).getByText('Economies & Governance')).toBeInTheDocument();
    expect(rail.textContent).not.toMatch(/FA\d/);
  });

  it('removes one chip and the count follows', () => {
    renderPage({}, '/events/all?mode=Hybrid&host=Protocol Labs|Filecoin Foundation');
    expect(within(filtersDoor()).getByText('3')).toBeInTheDocument();
    fireEvent.click(within(chipRow()!).getByRole('button', { name: 'Remove filter Protocol Labs' }));
    expect(storeParams().get('host')).toBe('Filecoin Foundation');
    expect(within(filtersDoor()).getByText('2')).toBeInTheDocument();
  });

  it('"More filters" counts neither Focus area nor City, in the filter row and the phone bar alike (LAB-3576)', () => {
    renderPage({}, '/events/all?mode=Hybrid&city=Dubai|Lisbon&focus=FA4');
    expect(filtersDoor()).toHaveTextContent('More filters1');
    expect(within(chipRow()!).getByRole('button', { name: 'Remove filter Hybrid' })).toBeInTheDocument();
  });

  it('the location pills are the City filter: in-person and hybrid cities of the tab, busiest first (LAB-3576)', () => {
    const items = [
      item({ uid: 'a', city: 'Dubai', mode: 'In-Person' }),
      item({ uid: 'b', city: 'Lisbon', mode: 'Hybrid' }),
      item({ uid: 'c', city: 'Lisbon', mode: 'In-Person' }),
      item({ uid: 'd', city: 'Online town', mode: 'Virtual' }),
    ];
    renderPage({ result: { ok: true, items } });
    const location = screen.getByRole('group', { name: 'Location' });
    expect(
      within(location)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['All locations', 'Lisbon 2', 'Dubai 1']);
    fireEvent.click(within(location).getByRole('button', { name: /^Dubai/ }));
    expect(storeParams().get('city')).toBe('Dubai');
    expect(analytics.onEventsCitySelected).toHaveBeenCalledWith({ city: 'Dubai', from: 'pill' });
    expect(toolbarCount()).toBe('Live & upcoming 1');
    // A city picked from a pill is no "More filters" count.
    expect(within(filtersDoor()).queryByText('1')).toBeNull();
  });

  it('every applied filter is a chip, focus areas and cities too: ?focus=FA4&city=Lisbon&mode=Online (LAB-3750)', () => {
    renderPage({}, '/events/all?focus=FA4&city=Lisbon&mode=Online');
    const chips = within(chipRow()!).getAllByRole('button', { name: /^Remove filter/ });
    expect(chips.map((b) => b.textContent)).toEqual(['Neurotech', 'Lisbon', 'Online']);
    expect(within(filtersDoor()).getByText('1')).toBeInTheDocument();
    // The rail's City follows the pill.
    expect(within(openRail()).getByRole('checkbox', { name: /Lisbon/ })).toBeChecked();
  });

  it('the embed has no sticky head, pill rows or "Submit an event" (LAB-3576)', () => {
    renderPage({ ...signedIn('Lisbon'), embed: true }, '/events/embed');
    expect(screen.queryByTestId('events-sticky-controls')).toBeNull();
    expect(screen.queryByRole('group', { name: 'Location' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Submit an event' })).toBeNull();
  });

  describe('the one filter row (LAB-3750)', () => {
    const row = () => screen.getByTestId('events-filter-row');
    const picker = () => within(row()).getByRole('button', { name: /^Location:/ });
    const option = (name: RegExp | string) => screen.getByRole('option', { name });

    it('has the picker, the four areas with counts and More filters last, and no "All" pill', () => {
      renderPage();
      expect(
        within(row())
          .getAllByRole('button')
          .map((b) => b.textContent),
      ).toEqual([
        'Anywhere',
        'Digital Human Rights 0',
        'Economies & Governance 0',
        'AI & Robotics 0',
        'Neurotech 0',
        'More filters',
      ]);
      // More filters left the toolbar for this row; Share is by the title too.
      const toolbar = document.querySelector('[data-events-toolbar]') as HTMLElement;
      expect(within(toolbar).queryByRole('button', { name: /More filters/ })).toBeNull();
      expect(within(screen.getByRole('banner')).getByRole('button', { name: 'Share' })).toBeInTheDocument();
    });

    it('"Anywhere" counts every event of the tab, online ones too and whatever is filtered', () => {
      renderPage({}, '/events/all?mode=Hybrid');
      expect(toolbarCount()).toBe('Live & upcoming 1');
      fireEvent.click(picker());
      // 11 events, one of them online with no city.
      expect(option(/^Anywhere/)).toHaveTextContent('Anywhere 11');
      expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
        'Anywhere 11',
        'Lisbon 4',
        'Bangalore 1',
        'Berlin 1',
        'Denver 1',
        'Dubai 1',
        'Paris 1',
        'Tokyo 1',
      ]);
    });

    it("a ticked city is the City filter: the address, the pills, the chip, and the pill rows' two events", () => {
      renderPage();
      fireEvent.click(picker());
      fireEvent.click(option(/^Dubai/));
      expect(storeParams().get('city')).toBe('Dubai');
      expect(toolbarCount()).toBe('Live & upcoming 1');
      expect(analytics.onEventsCitySelected.mock.calls).toEqual([[{ city: 'Dubai', from: 'pill' }]]);
      expect(within(chipRow()!).getByRole('button', { name: 'Remove filter Dubai' })).toBeInTheDocument();
      // It stays open for a second one, which is no single city: no second event.
      fireEvent.click(option(/^Paris/));
      expect(storeParams().get('city')).toBe('Dubai|Paris');
      expect(picker()).toHaveTextContent('Dubai +1');
      expect(analytics.onEventsCitySelected).toHaveBeenCalledTimes(1);
      act(() => void jest.advanceTimersByTime(300));
      expect(analytics.onEventsFiltersApplied.mock.calls).toEqual([[{ key: 'city', values: ['Dubai', 'Paris'] }]]);
    });

    it('typing in the city search filters nothing and records nothing', () => {
      renderPage();
      fireEvent.click(picker());
      fireEvent.change(screen.getByRole('combobox', { name: 'Search by your city' }), { target: { value: 'dub' } });
      act(() => void jest.advanceTimersByTime(1000));
      expect(storeParams().toString()).toBe('');
      expect(toolbarCount()).toBe('Live & upcoming 11');
      expect(analytics.onEventsFiltersApplied).not.toHaveBeenCalled();
      expect(analytics.onEventsCitySelected).not.toHaveBeenCalled();
    });

    it('a focus area alone has its chip and "Clear all", and they undo it', () => {
      renderPage({}, '/events/all?view=schedule');
      expect(chipRow()).toBeNull();
      const area = within(row()).getByRole('button', { name: /^Neurotech/ });
      fireEvent.click(area);
      expect(storeParams().get('focus')).toBe('FA4');
      expect(area).toHaveAttribute('aria-pressed', 'true');
      fireEvent.click(within(chipRow()!).getByRole('button', { name: 'Remove filter Neurotech' }));
      expect(storeParams().get('focus')).toBeNull();
      expect(chipRow()).toBeNull();
      fireEvent.click(area);
      fireEvent.click(within(chipRow()!).getByRole('button', { name: 'Clear all' }));
      expect(storeParams().toString()).toBe('view=schedule');
    });

    it('has one Share, by the title at every width (LAB-3823); it gets the focus back from the Embed dialog', () => {
      renderPage({}, '/events/all?mode=Hybrid');
      const share = screen.getByRole('button', { name: 'Share' });
      expect(screen.getByRole('banner')).toContainElement(share);
      fireEvent.click(share);
      expect(screen.getByText(/^Opens the/)).toHaveTextContent('Opens the List view, filtered to Hybrid.');
      fireEvent.click(screen.getByRole('menuitem', { name: 'Embed on a website' }));
      act(() => void jest.advanceTimersByTime(500));
      expect(screen.getByRole('dialog', { name: 'Embed these events' })).toBeInTheDocument();
      fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
      act(() => void jest.advanceTimersByTime(500));
      expect(share).toHaveFocus();
    });

    describe('short of room', () => {
      const areas = () => within(row()).getByRole('group', { name: 'Focus area' });
      const fades = () => ['--fade-left', '--fade-right'].map((side) => areas().style.getPropertyValue(side));
      const size = (scrollWidth: number, clientWidth: number) => {
        Object.defineProperty(areas(), 'scrollWidth', { configurable: true, value: scrollWidth });
        Object.defineProperty(areas(), 'clientWidth', { configurable: true, value: clientWidth });
      };

      it('the areas fade only at a side with more to show', () => {
        renderPage();
        expect(fades()).toEqual(['0px', '0px']);
        size(700, 330);
        // Opening the filter rail takes the room: no window resize tells it.
        fireEvent.click(filtersDoor());
        expect(fades()).toEqual(['0px', '20px']);
        areas().scrollLeft = 100;
        fireEvent.scroll(areas());
        expect(fades()).toEqual(['20px', '20px']);
        areas().scrollLeft = 370;
        fireEvent.scroll(areas());
        expect(fades()).toEqual(['20px', '0px']);
        size(700, 700);
        areas().scrollLeft = 0;
        fireEvent(window, new Event('resize'));
        expect(fades()).toEqual(['0px', '0px']);
      });
    });

    it('an area the keyboard reaches scrolls into view; one a mouse presses stays under the pointer', () => {
      renderPage();
      const area = within(row()).getByRole('button', { name: /^Neurotech/ });
      const real = Element.prototype.scrollIntoView;
      const scrollIntoView = jest.fn();
      Element.prototype.scrollIntoView = scrollIntoView;
      const matches = jest.spyOn(area, 'matches');
      try {
        matches.mockReturnValue(false);
        fireEvent.focus(area);
        expect(scrollIntoView).not.toHaveBeenCalled();
        matches.mockReturnValue(true);
        fireEvent.focus(area);
        expect(matches).toHaveBeenLastCalledWith(':focus-visible');
        expect(scrollIntoView.mock.contexts).toEqual([area]);
        expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
      } finally {
        Element.prototype.scrollIntoView = real;
      }
    });

    it('has no Share while the events failed to load', () => {
      renderPage({ result: { ok: false } as AllEventsPageProps['result'] });
      expect(screen.getByRole('heading', { level: 1, name: 'Events' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Share' })).toBeNull();
    });
  });

  it('starts with the rail closed; "More filters" opens it (LAB-3576)', () => {
    renderPage();
    expect(document.getElementById('events-filters')).toBeNull();
    expect(filtersDoor()).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(filtersDoor());
    expect(document.getElementById('events-filters')).not.toBeNull();
  });

  it('shows only the events the member is going to', () => {
    going.uids = ['dai', 'call'];
    renderPage(signedIn('Berlin'), '/events/all?going=true');
    expect(toolbarCount()).toBe('Live & upcoming 2');
  });

  it('says nothing matches and clears the filters, keeping the open drawer', () => {
    renderPage({}, '/events/all?search=zzz&event=dai');
    expect(screen.getByText('No live or upcoming events match')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show all events' }));
    expect(storeParams().get('search')).toBeNull();
    expect(storeParams().get('event')).toBe('dai');
    expect(screen.getByText('Lisbon event 1')).toBeInTheDocument();
  });

  it('restores the view and filters from a copied link', () => {
    renderPage({}, '/events/all?view=schedule&mode=Online');
    expect(storeParams().get('view')).toBe('schedule');
    expect(storeParams().get('mode')).toBe('Online');
    expect(toolbarCount()).toBe('Live & upcoming 1');
  });
});

describe('states', () => {
  it('keeps the header and offers Try again when the events fail to load', () => {
    renderPage({ result: { ok: false } });
    expect(screen.getByRole('heading', { level: 1, name: 'Events' })).toBeInTheDocument();
    expect(screen.getByText('Events couldn’t load'.replace('’', "'"))).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(refresh).toHaveBeenCalled();
  });
});

describe('the drawer', () => {
  it('opens on landing from `?event=`, marks the card, and closing clears the address', () => {
    renderPage({}, '/events/all?event=dai');
    expect(screen.getByTestId('event-drawer')).toHaveAttribute('data-uid', 'dai');
    expect(screen.getByTestId('event-drawer')).toHaveAttribute('data-source', 'all-events');
    expect(card('DAI Summit').className).toMatch(/highlight/);

    fireEvent.click(screen.getByRole('button', { name: 'Close drawer' }));
    expect(storeParams().get('event')).toBeNull();
    expect(screen.queryByTestId('event-drawer')).toBeNull();
    // The linked event stays marked until another one is opened.
    expect(card('DAI Summit').className).toMatch(/highlight/);
    fireEvent.click(card('Community Call'));
    expect(storeParams().get('event')).toBe('call');
    expect(card('DAI Summit').className).not.toMatch(/highlight/);
  });

  it('LAB-3361: hands the drawer the events on show, in order, and next opens the following one', () => {
    renderPage({}, '/events/all?event=dai');
    const drawer = () => screen.getByTestId('event-drawer');
    const sequence = drawer().getAttribute('data-sequence')!.split(',');
    const shown = Array.from(document.querySelectorAll<HTMLElement>('[data-event-uid]'))
      .map((el) => el.dataset.eventUid as string)
      .filter((uid, i, all) => all.indexOf(uid) === i);
    expect(sequence.join(' ')).toBe(shown.join(' '));
    const next = sequence[sequence.indexOf('dai') + 1];
    fireEvent.click(screen.getByRole('button', { name: 'Next event' }));
    expect(storeParams().get('event')).toBe(next);
    expect(drawer()).toHaveAttribute('data-uid', next);
  });

  // LAB-3751: a notice about an event, pressed in the bell on this very page. Next only pushes the address.
  describe('a link to an event while the page is open', () => {
    const page = () => (
      <AllEventsPage
        result={{ ok: true, items: sample() }}
        signedIn={false}
        viewerUid={null}
        memberCity={undefined}
        serverNow={Date.now()}
        serverTodayIso="2030-12-01"
        submitHref="https://irl.example/add"
      />
    );
    const open = (url: string) => {
      window.history.replaceState(null, '', url);
      const { rerender } = render(page());
      const follow = (href: string) => {
        window.history.pushState(null, '', href);
        rerender(page());
      };
      const write = () => act(() => void jest.advanceTimersByTime(50));
      // Next renders the page again for its own `pushState` too, a moment later.
      const settle = () => {
        write();
        rerender(page());
      };
      return { follow, settle, write };
    };
    const close = () => fireEvent.click(screen.getByRole('button', { name: 'Close drawer' }));
    const drawer = () => screen.queryByTestId('event-drawer');

    it('opens that event, and the address stays the link’s', () => {
      const { follow, settle } = open('/events/all?focus=FA4');
      settle();
      follow('/events/all?event=dai');
      expect(drawer()).toHaveAttribute('data-uid', 'dai');
      settle();
      expect(window.location.search).toBe('?event=dai');
      follow('/events/all?event=call');
      expect(drawer()).toHaveAttribute('data-uid', 'call');
    });

    it('opens an event the visitor had opened and closed, or left with Back', () => {
      const { follow, settle } = open('/events/all');
      settle();
      fireEvent.click(card('DAI Summit'));
      settle();
      close();
      settle();
      follow('/events/all?event=dai');
      expect(drawer()).toHaveAttribute('data-uid', 'dai');
      close();
      settle();

      fireEvent.click(card('DAI Summit'));
      settle();
      window.history.replaceState(null, '', '/events/all');
      act(() => void window.dispatchEvent(new PopStateEvent('popstate')));
      settle();
      expect(drawer()).toBeNull();
      follow('/events/all?event=dai');
      expect(drawer()).toHaveAttribute('data-uid', 'dai');
    });

    it('goes from an opened event to a linked one, and by a link back to the first', () => {
      const { follow, settle } = open('/events/all');
      settle();
      fireEvent.click(card('DAI Summit'));
      settle();
      follow('/events/all?event=call');
      expect(drawer()).toHaveAttribute('data-uid', 'call');
      settle();
      follow('/events/all?event=dai');
      expect(drawer()).toHaveAttribute('data-uid', 'dai');
    });

    it('does not reopen an event closed before its own address change came through', () => {
      const { settle, write } = open('/events/all');
      settle();
      fireEvent.click(card('DAI Summit'));
      write();
      expect(window.location.search).toBe('?event=dai');
      close();
      expect(drawer()).toBeNull();
      settle();
      expect(drawer()).toBeNull();
      expect(window.location.search).toBe('');
    });
  });

  it('LAB-3361: the list narrows with the filters', () => {
    renderPage({}, '/events/all?event=dai&mode=Online');
    const sequence = screen.getByTestId('event-drawer').getAttribute('data-sequence')!.split(',');
    const shown = Array.from(document.querySelectorAll<HTMLElement>('[data-event-uid]')).map(
      (el) => el.dataset.eventUid,
    );
    expect(new Set(sequence)).toEqual(new Set(shown));
  });
});

// Scrolling Past (~600 cards) under the pointer passed it over every card, and each one was prefetched: 429s.
describe('prefetch on the way to a press', () => {
  const hover = (el: HTMLElement, ms: number) => {
    fireEvent.pointerEnter(el);
    act(() => jest.advanceTimersByTime(ms));
  };

  it('loads nothing while the pointer only passes over a card (under 150ms)', () => {
    renderPage();
    hover(card('DAI Summit'), 149);
    fireEvent.pointerLeave(card('DAI Summit'));
    hover(card('Community Call'), 100);
    expect(prefetchEventDetail).not.toHaveBeenCalled();
  });

  it('loads the event once the pointer rests on its card for 150ms', () => {
    renderPage();
    hover(card('DAI Summit'), 150);
    expect(prefetchEventDetail).toHaveBeenCalledTimes(1);
    expect(prefetchEventDetail).toHaveBeenCalledWith('dai');
  });

  it('cancels when the pointer leaves the card, or moves on to another one, first', () => {
    renderPage();
    hover(card('DAI Summit'), 100);
    fireEvent.pointerLeave(card('DAI Summit'));
    act(() => jest.advanceTimersByTime(500));
    expect(prefetchEventDetail).not.toHaveBeenCalled();

    hover(card('DAI Summit'), 100);
    hover(card('Community Call'), 150);
    expect(prefetchEventDetail.mock.calls).toEqual([['call']]);
  });

  it('cancels when the page goes away first', () => {
    const { unmount } = renderPage();
    hover(card('DAI Summit'), 100);
    unmount();
    act(() => jest.advanceTimersByTime(500));
    expect(prefetchEventDetail).not.toHaveBeenCalled();
  });

  it('loads at once on keyboard focus', () => {
    renderPage();
    fireEvent.focus(card('DAI Summit'));
    expect(prefetchEventDetail).toHaveBeenCalledWith('dai');
  });
});

describe('analytics', () => {
  it('records nothing on landing from a filtered link', () => {
    renderPage({}, '/events/all?mode=Online&city=Dubai');
    act(() => jest.advanceTimersByTime(1000));
    expect(analytics.onEventsFiltersApplied).not.toHaveBeenCalled();
    expect(analytics.onEventsCitySelected).not.toHaveBeenCalled();
  });

  it('records a filter the member changes, once it settles', async () => {
    renderPage();
    // Browse by city is gone (LAB-3540); the store is what the rail's City filter writes.
    act(() => useAllEventsFilterStore.getState().setParam('city', 'Paris'));
    act(() => jest.advanceTimersByTime(400));
    await waitFor(() =>
      expect(analytics.onEventsFiltersApplied).toHaveBeenCalledWith({ key: 'city', values: ['Paris'] }),
    );
  });
});

/*
 * LAB-3320: the Calendar view. Today is Sunday 2030-12-01; Lisbon events on Dec 1–4, DAI Summit Dec 3–4, the
 * Community Call (online) on Dec 5, then one event a day Dec 10–14 (Dubai is hybrid).
 */
describe('Calendar', () => {
  const calendar = () => screen.getByTestId('events-calendar');
  const label = () => within(calendar()).getByRole('heading', { level: 3 }).textContent;
  const inGrid = (uid: string) =>
    calendar().querySelector(`[class*="boardGrid"] [data-event-uid="${uid}"]`) as HTMLElement | null;

  it('is offered next to List, opens on Month from 960px, and records the switch with its mode', () => {
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: /Schedule/ }));
    expect(storeParams().get('view')).toBe('schedule');
    expect(analytics.onEventsViewChanged).toHaveBeenCalledWith({ view: 'calendar', mode: 'month' });
    expect(within(calendar()).getByRole('tab', { name: 'Month', selected: true })).toBeInTheDocument();
    expect(label()).toBe('December 2030');
    expect(screen.queryByText(/Near you in/)).toBeNull();
  });

  it('shows an event across days as one card over its days, and one-day events in their day', () => {
    renderPage({}, '/events/all?view=schedule&cal=week');
    fireEvent.click(screen.getByRole('button', { name: 'Next week' }));
    expect(label()).toBe('Dec 2 – Dec 8, 2030');
    expect(inGrid('dai')?.style.gridColumn).toBe('2 / 4');
    expect(within(inGrid('dai') as HTMLElement).getByText(/Dec 3 – 4 · Bangalore/)).toBeInTheDocument();
    expect(inGrid('lis2')?.parentElement?.style.gridColumn).toBe('1');
    expect(within(inGrid('call') as HTMLElement).getByText('Online · UTC+0')).toBeInTheDocument();
    expect(within(inGrid('call') as HTMLElement).getByText('9:00 AM – 6:00 PM')).toBeInTheDocument();
    // Phones: the same cards by day, the four busy days only.
    expect(calendar().querySelectorAll('[class*="stackDay"]')).toHaveLength(4);
  });

  it('says so for a quiet week, and Today comes back', () => {
    renderPage({}, '/events/all?view=schedule&cal=week');
    fireEvent.click(screen.getByRole('button', { name: 'Next week' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next week' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next week' }));
    expect(label()).toBe('Dec 16 – Dec 22, 2030');
    expect(within(calendar()).getByText('Nothing this week.')).toBeInTheDocument();
    fireEvent.click(within(calendar()).getByRole('button', { name: 'Today' }));
    expect(label()).toBe('Nov 25 – Dec 1, 2030');
  });

  it('opens a day number’s week from Month', () => {
    renderPage({}, '/events/all?view=schedule&cal=month');
    expect(label()).toBe('December 2030');
    fireEvent.click(screen.getByRole('button', { name: 'Tuesday, December 10: open the week' }));
    expect(label()).toBe('Dec 9 – Dec 15, 2030');
    expect(storeParams().get('cal')).toBe('week');
    expect(analytics.onEventsViewChanged).toHaveBeenCalledWith({ view: 'calendar', mode: 'week' });
  });

  it('opens Month on the month of the week in view', () => {
    renderPage({}, '/events/all?view=schedule&cal=week');
    fireEvent.click(screen.getByRole('button', { name: 'Previous week' }));
    expect(label()).toBe('Nov 18 – Nov 24, 2030');
    fireEvent.click(screen.getByRole('tab', { name: 'Month' }));
    expect(label()).toBe('November 2030');
    expect(storeParams().get('cal')).toBe('month');
    expect(analytics.onEventsViewChanged).toHaveBeenCalledWith({ view: 'calendar', mode: 'month' });
    fireEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(label()).toBe('December 2030');
    expect(calendar().querySelector('[data-event-uid="dubai"]')?.textContent).toBe('9:00 AM Dubai meetup');
  });

  it('opens a linked event’s week with its card marked and its drawer open', () => {
    renderPage({}, '/events/all?view=schedule&cal=week&event=denver');
    expect(label()).toBe('Dec 9 – Dec 15, 2030');
    expect(inGrid('denver')?.className).toMatch(/cardHighlight/);
    expect(screen.getByTestId('event-drawer')).toHaveAttribute('data-uid', 'denver');
  });

  it('opens the drawer from a card', () => {
    renderPage({}, '/events/all?view=schedule&cal=week');
    fireEvent.click(inGrid('lis1') as HTMLElement);
    expect(storeParams().get('event')).toBe('lis1');
    expect(screen.getByTestId('event-drawer')).toHaveAttribute('data-uid', 'lis1');
  });

  it('keeps the filters, and says when nothing matches', () => {
    renderPage({}, '/events/all?view=schedule&cal=week&mode=Online');
    // Today's week, although its only online event is next week (LAB-3353: no jump to the first busy week).
    expect(label()).toBe('Nov 25 – Dec 1, 2030');
    expect(within(calendar()).getByText('Nothing this week.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Next week' }));
    expect(label()).toBe('Dec 2 – Dec 8, 2030');
    expect(inGrid('call')).not.toBeNull();
    expect(inGrid('lis2')).toBeNull();
  });

  it('shows the empty state with no match', () => {
    renderPage({}, '/events/all?view=schedule&search=zzz');
    expect(screen.queryByTestId('events-calendar')).toBeNull();
    expect(screen.getByText('No live or upcoming events match')).toBeInTheDocument();
  });
});

/* Review fixes (LAB-3247): analytics that never drop a change, the city header, and the no-Map and unknown-event links. */
describe('review fixes', () => {
  it('still records a filter change when the member opens an event right after', async () => {
    renderPage();
    // Browse by city is gone (LAB-3540); the store is what the rail's City filter writes.
    act(() => useAllEventsFilterStore.getState().setParam('city', 'Paris'));
    fireEvent.click(card('Paris meetup'));
    expect(storeParams().get('event')).toBe('paris');
    act(() => jest.advanceTimersByTime(400));
    await waitFor(() =>
      expect(analytics.onEventsFiltersApplied).toHaveBeenCalledWith({ key: 'city', values: ['Paris'] }),
    );
  });

  it('records each cleared filter by its own key', () => {
    renderPage({}, '/events/all?mode=Hybrid&city=Dubai');
    fireEvent.click(within(chipRow()!).getByRole('button', { name: 'Clear all' }));
    expect(analytics.onEventsFiltersApplied).toHaveBeenCalledWith({ key: 'mode', values: [] });
    expect(analytics.onEventsFiltersApplied).toHaveBeenCalledWith({ key: 'city', values: [] });
    expect(analytics.onEventsFiltersApplied).not.toHaveBeenCalledWith(expect.objectContaining({ key: 'all' }));
  });

  it('gives the city header the dates of the events it counts', () => {
    renderPage({}, '/events/all?city=Lisbon&search=event%204');
    expect(screen.getByText(/^1 live & upcoming event · Dec 4 · Times in Lisbon time/)).toBeInTheDocument();
  });

  it('opens the List for `?view=map` while there is no Map', () => {
    renderPage({}, '/events/all?view=map');
    expect(screen.getByRole('tab', { name: /List/, selected: true })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Map/ })).toBeNull();
    expect(screen.queryByTestId('events-calendar')).toBeNull();
  });

  it('hands an unknown linked event to the drawer and marks nothing', () => {
    const { container } = renderPage({}, '/events/all?view=schedule&cal=week&event=gone');
    expect(screen.getByTestId('event-drawer')).toHaveAttribute('data-uid', 'gone');
    expect(container.querySelector('[class*="ighlight"]')).toBeNull();
    expect(within(screen.getByTestId('events-calendar')).getByRole('heading', { level: 3 }).textContent).toBe(
      'Nov 25 – Dec 1, 2030',
    );
  });
});

describe('Embed dialog (LAB-3352, LAB-3365)', () => {
  const writeText = jest.fn();
  beforeEach(() => {
    writeText.mockReset().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  });
  // Embed is in the Share menu since LAB-3540 (section 0.2).
  const shareBtn = () => within(screen.getByRole('banner')).getByRole('button', { name: 'Share' });
  const dialog = () => screen.getByRole('dialog', { name: 'Embed these events' });
  const openDialog = () => {
    fireEvent.click(shareBtn());
    fireEvent.click(screen.getByRole('menuitem', { name: 'Embed on a website' }));
    act(() => jest.advanceTimersByTime(0));
    return dialog();
  };
  const preview = () => dialog().querySelector('iframe') as HTMLIFrameElement;
  const code = () => within(dialog()).getByLabelText('Embed code').textContent ?? '';
  const press = (name: string) => act(async () => fireEvent.click(within(dialog()).getByRole('button', { name })));
  const copiedUrl = () => new URL(writeText.mock.calls[0][0]);

  it('sits by the title, as Share (LAB-3750)', () => {
    renderPage();
    expect(screen.getByRole('banner')).toContainElement(shareBtn());
  });

  it('opens the dialog instead of copying', () => {
    renderPage();
    expect(openDialog()).toBeInTheDocument();
    expect(writeText).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('names the view and filters, previews them and titles the code with them', () => {
    renderPage({}, '/events/all?view=schedule&cal=month&city=Lisbon');
    openDialog();
    expect(within(dialog()).getByText('Month schedule · Lisbon')).toBeInTheDocument();
    expect(preview()).toHaveAttribute('src', '/events/embed?view=schedule&cal=month&city=Lisbon');
    expect(preview()).toHaveAttribute('title', 'Preview: Protocol Labs events: Lisbon');
    expect(code()).toBe(
      `<iframe src="${window.location.origin}/events/embed?view=schedule&amp;cal=month&amp;city=Lisbon" width="100%" height="640" style="border: 1px solid #e2e8f0; border-radius: 12px;" title="Protocol Labs events: Lisbon" allow="clipboard-write" loading="lazy"></iframe>`,
    );
    expect(within(dialog()).getByText(/New events that match appear on their own/)).toBeInTheDocument();
  });

  it('says "All live & upcoming events" with no filter, and copies the plain code', async () => {
    renderPage();
    openDialog();
    expect(within(dialog()).getByText('List view · All live & upcoming events')).toBeInTheDocument();
    await press('Copy code');
    expect(writeText).toHaveBeenCalledWith(
      `<iframe src="${window.location.origin}/events/embed" width="100%" height="640" style="border: 1px solid #e2e8f0; border-radius: 12px;" title="Protocol Labs events" allow="clipboard-write" loading="lazy"></iframe>`,
    );
    expect(within(dialog()).getByRole('button', { name: 'Code copied' })).toBeInTheDocument();
    expect(analytics.onEventsEmbedCodeCopied).toHaveBeenCalledWith({
      view: 'list',
      filters_count: 0,
      details: 'embed',
    });
    expect(analytics.onEventsEmbedLinkCopied).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(2000));
    expect(within(dialog()).getByRole('button', { name: 'Copy code' })).toBeInTheDocument();
  });

  it('copies the embed link with the view and filters, never going or the open event', async () => {
    renderPage(
      { signedIn: true, viewerUid: 'm1', memberCity: 'Lisbon' },
      '/events/all?view=schedule&cal=month&mode=Online&going=true&event=dai&search=call&utm_source=x',
    );
    openDialog();
    expect(within(dialog()).getByText('Month schedule · “call” · Online')).toBeInTheDocument();
    await press('Copy link');
    expect(copiedUrl().origin + copiedUrl().pathname).toBe(`${window.location.origin}/events/embed`);
    expect([...copiedUrl().searchParams]).toEqual([
      ['view', 'schedule'],
      ['cal', 'month'],
      ['search', 'call'],
      ['mode', 'Online'],
    ]);
    expect(within(dialog()).getByRole('button', { name: 'Link copied' })).toBeInTheDocument();
    expect(within(dialog()).getByRole('button', { name: 'Copy code' })).toBeInTheDocument();
    expect(toast.success).not.toHaveBeenCalled();
    expect(analytics.onEventsEmbedLinkCopied).toHaveBeenCalledWith({
      view: 'calendar',
      filters_count: 2,
      details: 'embed',
    });
  });

  it('embeds the calendar mode on show when the address has none', () => {
    renderPage({}, '/events/all?view=schedule');
    openDialog();
    expect(within(dialog()).getByText('Month schedule · All live & upcoming events')).toBeInTheDocument();
    expect(preview()).toHaveAttribute('src', '/events/embed?view=schedule&cal=month');
  });

  it('lets the host open event details on LabOS instead, in the link, the code and the preview (LAB-3392)', async () => {
    renderPage({}, '/events/all?view=schedule&cal=month&city=Lisbon');
    openDialog();
    const option = within(dialog()).getByRole('checkbox', { name: 'Open event details on LabOS' });
    expect(option).not.toBeChecked();
    fireEvent.click(option);
    expect(option).toBeChecked();
    expect(preview()).toHaveAttribute('src', '/events/embed?view=schedule&cal=month&city=Lisbon&details=labos');
    expect(code()).toContain(
      `src="${window.location.origin}/events/embed?view=schedule&amp;cal=month&amp;city=Lisbon&amp;details=labos"`,
    );
    await press('Copy link');
    expect(writeText).toHaveBeenCalledWith(
      `${window.location.origin}/events/embed?view=schedule&cal=month&city=Lisbon&details=labos`,
    );
    expect(analytics.onEventsEmbedLinkCopied).toHaveBeenCalledWith({
      view: 'calendar',
      filters_count: 1,
      details: 'labos',
    });
  });

  it('adds `details` as the only parameter of the plain embed, and starts unticked on the next opening', () => {
    renderPage();
    openDialog();
    fireEvent.click(within(dialog()).getByRole('checkbox', { name: 'Open event details on LabOS' }));
    expect(preview()).toHaveAttribute('src', '/events/embed?details=labos');
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Close' }));
    act(() => jest.advanceTimersByTime(300));
    openDialog();
    expect(within(dialog()).getByRole('checkbox', { name: 'Open event details on LabOS' })).not.toBeChecked();
    expect(preview()).toHaveAttribute('src', '/events/embed');
  });

  it('escapes the search text in the code', () => {
    renderPage({}, `/events/all?search=${encodeURIComponent('a"<b')}`);
    openDialog();
    expect(code()).toContain('title="Protocol Labs events: “a&quot;&lt;b”"');
    expect(code()).not.toContain('<b');
  });

  it('starts the 2 seconds again on a second press', async () => {
    renderPage();
    openDialog();
    await press('Copy link');
    act(() => jest.advanceTimersByTime(1500));
    await press('Link copied');
    act(() => jest.advanceTimersByTime(1500));
    expect(within(dialog()).getByRole('button', { name: 'Link copied' })).toBeInTheDocument();
    act(() => jest.advanceTimersByTime(500));
    expect(within(dialog()).getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
  });

  it('says so when the clipboard is blocked, keeps the labels and records nothing', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    renderPage();
    openDialog();
    await press('Copy link');
    expect(toast.error).toHaveBeenCalledWith('Could not copy the link');
    await press('Copy code');
    expect(toast.error).toHaveBeenCalledWith('Could not copy the code');
    expect(within(dialog()).getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
    expect(within(dialog()).getByRole('button', { name: 'Copy code' })).toBeInTheDocument();
    expect(analytics.onEventsEmbedLinkCopied).not.toHaveBeenCalled();
    expect(analytics.onEventsEmbedCodeCopied).not.toHaveBeenCalled();
  });

  it('closes on Escape and on Close, gives focus back to Share and keeps the view', () => {
    renderPage({}, '/events/all?view=schedule&cal=week');
    shareBtn().focus();
    openDialog();
    expect(within(dialog()).getByRole('button', { name: 'Close' })).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Escape' });
    act(() => jest.advanceTimersByTime(300));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(shareBtn()).toHaveFocus();
    openDialog();
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Close' }));
    act(() => jest.advanceTimersByTime(300));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(storeParams().get('view')).toBe('schedule');
    expect(storeParams().get('cal')).toBe('week');
  });
});

describe('the embed (LAB-3352)', () => {
  const open = jest.fn();
  beforeEach(() => {
    open.mockReset();
    window.open = open as unknown as typeof window.open;
  });

  it('shows the view alone: no page header, Near you, Browse by city, toolbar or filters (Polina, 2026-11-20)', () => {
    renderPage({ embed: true, signedIn: true, viewerUid: 'm1', memberCity: 'Lisbon' }, '/events/embed');
    expect(screen.queryByRole('heading', { level: 1, name: 'Events' })).toBeNull();
    expect(screen.queryByRole('link', { name: /Submit an event/ })).toBeNull();
    expect(screen.queryByRole('link', { name: /Open PL Events/ })).toBeNull();
    expect(sideRegionOrNull(/Near you/)).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Browse by city' })).toBeNull();
    expect(screen.queryByRole('heading', { name: /^Coming up/ })).toBeNull();
    expect(screen.queryByRole('tablist', { name: 'When' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Share' })).toBeNull();
    expect(screen.queryByRole('group', { name: 'Focus areas' })).toBeNull();
    expect(screen.queryByRole('navigation', { name: 'Jump to a date' })).toBeNull();
    expect(screen.queryByRole('tab', { name: /Schedule/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Filters/ })).toBeNull();
    expect(card('DAI Summit')).toBeInTheDocument();
  });

  it('applies the filters and the view from its address', () => {
    const { unmount } = renderPage({ embed: true }, '/events/embed?mode=Online');
    expect(card('Community Call')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /DAI Summit/ })).toBeNull();
    unmount();
    renderPage({ embed: true }, '/events/embed?view=schedule&mode=Online');
    expect(screen.getByTestId('events-calendar')).toBeInTheDocument();
  });

  it('links to the same view and filters on the full page, in a new tab', () => {
    renderPage({ embed: true }, '/events/embed?view=schedule&cal=month&mode=Online&event=dai');
    const link = screen.getByRole('link', { name: /All events on PL Directory/ });
    expect(link).toHaveAttribute('href', '/events/all?view=schedule&cal=month&mode=Online');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('links to the plain full page from the plain embed', () => {
    renderPage({ embed: true }, '/events/embed');
    expect(screen.getByRole('link', { name: /All events on PL Directory/ })).toHaveAttribute('href', '/events/all');
  });

  const drawer = () => screen.getByTestId('event-drawer');

  it('opens an event in its own drawer, in embed mode, without touching its address (LAB-3392)', () => {
    renderPage({ embed: true }, '/events/embed');
    fireEvent.click(card('DAI Summit'));
    expect(drawer()).toHaveAttribute('data-uid', 'dai');
    expect(drawer()).toHaveAttribute('data-embed', 'true');
    expect(drawer()).toHaveAttribute('data-source', 'embed');
    expect(open).not.toHaveBeenCalled();
    // The address belongs to the framing page's history: opening and closing an event adds nothing to it.
    expect(storeParams().get('event')).toBeNull();
    expect(window.location.search).toBe('');
  });

  it('steps to the next event in the embed, and closes back to the same view and filters (LAB-3392 AC3)', () => {
    renderPage({ embed: true }, '/events/embed?mode=In%20person');
    fireEvent.click(card('Lisbon event 1'));
    const sequence = drawer().getAttribute('data-sequence')?.split(',') ?? [];
    fireEvent.click(screen.getByRole('button', { name: 'Next event' }));
    expect(drawer()).toHaveAttribute('data-uid', sequence[1]);
    fireEvent.click(screen.getByRole('button', { name: 'Close drawer' }));
    expect(screen.queryByTestId('event-drawer')).toBeNull();
    expect(storeParams().get('mode')).toBe('In person');
    expect(card('Lisbon event 1')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Community Call/ })).toBeNull();
  });

  it('loads an event signed out when a press is coming', () => {
    prefetchEventDetail.mockClear();
    renderPage({ embed: true }, '/events/embed');
    fireEvent.focus(card('DAI Summit'));
    expect(prefetchEventDetail).toHaveBeenCalledWith('dai');
    expect(prefetchOptions.last).toEqual({ anonymous: true });
  });

  it('with `details=labos`, opens an event on LabOS in a new tab, with no drawer (LAB-3392 AC2)', () => {
    renderPage({ embed: true, detailsOnLabOs: true }, '/events/embed?details=labos');
    fireEvent.click(card('DAI Summit'));
    expect(open).toHaveBeenCalledWith('/events/all?event=dai', '_blank', 'noopener,noreferrer');
    expect(storeParams().get('event')).toBeNull();
    expect(screen.queryByTestId('event-drawer')).toBeNull();
  });

  it('ignores an `?event=` in its address: an embed link never carries one', () => {
    prefetchEventDetail.mockClear();
    renderPage({ embed: true }, '/events/embed?event=dai');
    expect(screen.queryByTestId('event-drawer')).toBeNull();
    // Nor does it load the events beside it, as the page does for the drawer's previous / next.
    expect(prefetchEventDetail).not.toHaveBeenCalled();
  });

  it('shows the empty state when nothing matches, and the error state when the events fail', () => {
    const { unmount } = renderPage({ embed: true }, '/events/embed?search=nothing-matches');
    expect(screen.getByText('No live or upcoming events match')).toBeInTheDocument();
    unmount();
    renderPage({ embed: true, result: { ok: false } }, '/events/embed');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('records one view, with the host of the framing site', () => {
    Object.defineProperty(document, 'referrer', { configurable: true, value: 'https://www.plrd.org/' });
    renderPage({ embed: true }, '/events/embed?view=schedule');
    expect(analytics.onEventsEmbedViewed).toHaveBeenCalledTimes(1);
    expect(analytics.onEventsEmbedViewed).toHaveBeenCalledWith({
      view: 'calendar',
      referrer_host: 'www.plrd.org',
      details: 'embed',
    });
    Object.defineProperty(document, 'referrer', { configurable: true, value: '' });
  });

  it("records no view for the Embed dialog's preview, which LabOS frames itself (LAB-3365)", () => {
    const parent = Object.getOwnPropertyDescriptor(window, 'parent');
    Object.defineProperty(window, 'parent', {
      configurable: true,
      value: { location: { origin: window.location.origin } },
    });
    renderPage({ embed: true }, '/events/embed');
    expect(analytics.onEventsEmbedViewed).not.toHaveBeenCalled();
    if (parent) Object.defineProperty(window, 'parent', parent);
  });

  it('records no embed view on the page itself', () => {
    renderPage();
    expect(analytics.onEventsEmbedViewed).not.toHaveBeenCalled();
  });
});

describe('Calendar defaults, past days and faces (LAB-3353)', () => {
  const calendar = () => screen.getByTestId('events-calendar');
  const label = () => within(calendar()).getByRole('heading', { level: 3 }).textContent;
  const width = window.innerWidth;
  const setWidth = (px: number) => Object.defineProperty(window, 'innerWidth', { configurable: true, value: px });
  afterEach(() => setWidth(width));

  it('opens Week under 960px', () => {
    setWidth(959);
    renderPage({}, '/events/all?view=schedule');
    expect(within(calendar()).getByRole('tab', { name: 'Week', selected: true })).toBeInTheDocument();
    expect(label()).toBe('Nov 25 – Dec 1, 2030');
  });

  it('opens Month from 960px', () => {
    setWidth(960);
    renderPage({}, '/events/all?view=schedule');
    expect(within(calendar()).getByRole('tab', { name: 'Month', selected: true })).toBeInTheDocument();
  });

  it('lets `cal` in the address win over the width, and writes the switch both ways', () => {
    renderPage({}, '/events/all?view=schedule&cal=week');
    expect(within(calendar()).getByRole('tab', { name: 'Week', selected: true })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Month' }));
    expect(storeParams().get('cal')).toBe('month');
    fireEvent.click(screen.getByRole('tab', { name: 'Week' }));
    expect(storeParams().get('cal')).toBe('week');
  });

  it('opens on a phone in Month when the address says so', () => {
    setWidth(400);
    renderPage({}, '/events/all?view=schedule&cal=month');
    expect(label()).toBe('December 2030');
  });

  it('opens at today’s month and week, even when the next event is months away', () => {
    const later = [item({ uid: 'feb', name: 'February meetup', startDay: '2031-02-12', endDay: '2031-02-12' })];
    const { unmount } = renderPage({ result: { ok: true, items: later } }, '/events/all?view=schedule');
    expect(label()).toBe('December 2030');
    unmount();
    renderPage({ result: { ok: true, items: later } }, '/events/all?view=schedule&cal=week');
    expect(label()).toBe('Nov 25 – Dec 1, 2030');
    expect(within(calendar()).getByText('Nothing this week.')).toBeInTheDocument();
  });

  it('greys the days before today in Month and in Week, and only those', () => {
    // Today is Sunday, December 1: Monday 25 to Saturday 30 November are past.
    const past = ['2030-11-25', '2030-11-26', '2030-11-27', '2030-11-28', '2030-11-29', '2030-11-30'];
    const { unmount } = renderPage({}, '/events/all?view=schedule');
    const marked = () =>
      Array.from(calendar().querySelectorAll('[data-past-day]')).map((el) => el.getAttribute('data-past-day'));
    expect(marked()).toEqual(past);
    const dayNumbers = Array.from(calendar().querySelectorAll('[class*="dayNum"]'));
    expect(dayNumbers.filter((el) => /dayPast/.test(el.className))).toHaveLength(6);
    expect(dayNumbers.find((el) => /dayToday/.test(el.className))?.className).not.toMatch(/dayPast/);
    unmount();
    renderPage({}, '/events/all?view=schedule&cal=week');
    expect(marked()).toEqual(past);
    fireEvent.click(screen.getByRole('button', { name: 'Next week' }));
    expect(marked()).toEqual([]);
  });

  it('shows the faces and "N going" on Week cards, and nothing at 0 or with attendance hidden', () => {
    const faces = [
      { uid: 'f1', name: 'Ann', image: null },
      { uid: 'f2', name: 'Bo', image: 'https://img.example/bo.png' },
      { uid: 'f3', name: 'Cy', image: null },
    ];
    const events = [
      item({ uid: 'five', name: 'Five going', startDay: '2030-12-03', endDay: '2030-12-03', goingCount: 5, faces }),
      item({
        uid: 'span',
        name: 'Two days',
        startDay: '2030-12-04',
        endDay: '2030-12-05',
        goingCount: 2,
        faces: faces.slice(0, 2),
      }),
      item({ uid: 'none', name: 'Nobody yet', startDay: '2030-12-03', endDay: '2030-12-03', goingCount: 0 }),
      item({ uid: 'hidden', name: 'Invite only', startDay: '2030-12-03', endDay: '2030-12-03', goingCount: null }),
    ];
    renderPage({ result: { ok: true, items: events } }, '/events/all?view=schedule&cal=week');
    fireEvent.click(screen.getByRole('button', { name: 'Next week' }));
    const card = (uid: string) =>
      calendar().querySelector(`[class*="boardGrid"] [data-event-uid="${uid}"]`) as HTMLElement;
    expect(within(card('five')).getByText('5 going')).toBeInTheDocument();
    expect(card('five').querySelectorAll('img')).toHaveLength(3);
    expect(within(card('span')).getByText('2 going')).toBeInTheDocument();
    expect(card('none').textContent).not.toMatch(/going/);
    expect(card('hidden').textContent).not.toMatch(/going/);
  });
});

/*
 * LAB-3540: the focus area pills and colours, tags and covers, Share → Copy link, and the side calendar.
 * Four events: AI on Dec 2 and Dec 3, Neurotech + AI on Dec 4, and one with no focus area on Dec 5.
 */
describe('LAB-3540', () => {
  const focusItems = () => [
    item({ uid: 'ai1', name: 'AI one', focusAreas: ['FA3'], startDay: '2030-12-02', endDay: '2030-12-02' }),
    item({ uid: 'ai2', name: 'AI two', focusAreas: ['FA3'], startDay: '2030-12-03', endDay: '2030-12-03' }),
    item({ uid: 'both', name: 'Both areas', focusAreas: ['FA3', 'FA4'], startDay: '2030-12-04', endDay: '2030-12-04' }),
    item({ uid: 'none', name: 'No area', startDay: '2030-12-05', endDay: '2030-12-05' }),
  ];
  const renderFocus = (url = '/events/all', over: Partial<AllEventsPageProps> = {}) =>
    renderPage({ result: { ok: true, items: focusItems() }, ...over }, url);
  const pills = () => screen.getByRole('group', { name: 'Focus areas' });
  const pill = (name: RegExp) => within(pills()).getByRole('button', { name });
  const shown = () =>
    Array.from(document.querySelectorAll('[data-event-uid]'), (el) => el.getAttribute('data-event-uid'));
  const tags = (name: string) =>
    Array.from(within(card(name)).getByTestId('event-focus-tags').children, (el) => el.textContent);

  describe('the focus area pills (section 1)', () => {
    it('lists "All focus areas", then all four areas in code order, with counts (0 too, LAB-3550)', () => {
      renderFocus();
      expect(
        within(pills())
          .getAllByRole('button')
          .map((b) => b.textContent),
      ).toEqual([
        'All focus areas',
        'Digital Human Rights 0',
        'Economies & Governance 0',
        'AI & Robotics 3',
        'Neurotech 1',
      ]);
      expect(pill(/^All focus areas/)).toHaveAttribute('aria-pressed', 'true');
    });

    it('filter the list, keep `?focus=`, match the rail and add areas; "All focus areas" clears them', () => {
      renderFocus();
      fireEvent.click(pill(/^Neurotech/));
      expect(storeParams().get('focus')).toBe('FA4');
      expect(shown()).toEqual(['both']);
      expect(pill(/^Neurotech/)).toHaveAttribute('aria-pressed', 'true');
      expect(pill(/^All focus areas/)).toHaveAttribute('aria-pressed', 'false');
      // The pills are the Focus area filter: the rail shows the same value checked.
      const rail = openRail();
      expect(within(rail).getByRole('checkbox', { name: /Neurotech/ })).toBeChecked();

      fireEvent.click(pill(/^AI & Robotics/));
      expect(storeParams().get('focus')).toBe('FA3|FA4');
      expect(shown()).toEqual(['ai1', 'ai2', 'both']);

      fireEvent.click(pill(/^All focus areas/));
      expect(storeParams().get('focus')).toBeNull();
      expect(shown()).toEqual(['ai1', 'ai2', 'both', 'none']);
    });

    it('a `?focus=` link opens filtered, in Calendar too', () => {
      renderFocus('/events/all?view=schedule&cal=month&focus=FA4');
      expect(pill(/^Neurotech/)).toHaveAttribute('aria-pressed', 'true');
      const calendar = screen.getByTestId('events-calendar');
      expect(calendar.querySelector('[data-event-uid="both"]')).not.toBeNull();
      expect(calendar.querySelector('[data-event-uid="ai1"]')).toBeNull();
    });
  });

  /** LAB-3550: all four focus area pills, also with no match, in the sticky controls. */
  describe('all four focus area pills (LAB-3550)', () => {
    const ALL_FOUR = ['Digital Human Rights', 'Economies & Governance', 'AI & Robotics', 'Neurotech'];
    const names = () =>
      within(pills())
        .getAllByRole('button')
        .map((b) => b.textContent?.replace(/ \d+$/, ''));

    it('AC1: Live & upcoming and Past show all four, also an area with no match', () => {
      renderFocus();
      expect(names()).toEqual(['All focus areas', ...ALL_FOUR]);
      expect(pill(/^Digital Human Rights/)).toHaveTextContent('Digital Human Rights 0');

      // Past has no events here (the hook mock): every area keeps its pill, at 0.
      fireEvent.click(screen.getByRole('tab', { name: /^Past/ }));
      expect(names()).toEqual(['All focus areas', ...ALL_FOUR]);
      expect(
        within(pills())
          .getAllByRole('button')
          .slice(1)
          .map((b) => b.textContent),
      ).toEqual(ALL_FOUR.map((name) => `${name} 0`));
    });

    it('AC1: with no event in any area, the row still shows all four', () => {
      renderPage({ result: { ok: true, items: [focusItems()[3]] } });
      expect(names()).toEqual(['All focus areas', ...ALL_FOUR]);
    });

    it('AC2: only an area with no match shows the empty state, and its pill stays on', () => {
      renderFocus();
      fireEvent.click(pill(/^Economies & Governance/));
      expect(storeParams().get('focus')).toBe('FA2');
      expect(shown()).toEqual([]);
      expect(screen.getByText('No live or upcoming events match')).toBeInTheDocument();
      expect(pill(/^Economies & Governance/)).toHaveAttribute('aria-pressed', 'true');
      expect(names()).toEqual(['All focus areas', ...ALL_FOUR]);
    });

    it('AC4: a shared link with two areas, one with no match, opens with both on', () => {
      renderFocus('/events/all?focus=FA1|FA4');
      expect(pill(/^Digital Human Rights/)).toHaveAttribute('aria-pressed', 'true');
      expect(pill(/^Neurotech/)).toHaveAttribute('aria-pressed', 'true');
      expect(pill(/^AI & Robotics/)).toHaveAttribute('aria-pressed', 'false');
      expect(pill(/^All focus areas/)).toHaveAttribute('aria-pressed', 'false');
      expect(shown()).toEqual(['both']);
    });

    it('AC3: the pills sit in the sticky controls with the toolbar and the Filters bar; Share does not (LAB-3750)', () => {
      renderFocus();
      const controls = screen.getByTestId('events-sticky-controls');
      expect(controls).toContainElement(pills());
      expect(controls).toContainElement(screen.getByRole('tablist', { name: 'When' }));
      expect(controls).toContainElement(screen.getByTestId('events-filter-row'));
      expect(controls).not.toContainElement(within(screen.getByRole('banner')).getByRole('button', { name: 'Share' }));
    });
  });

  describe('colours (section 2)', () => {
    it('a month bar takes its area’s colour, grey with none, and a filtered area first', () => {
      const page = renderFocus('/events/all?view=schedule&cal=month');
      const bar = (uid: string) =>
        screen.getByTestId('events-calendar').querySelector(`[data-event-uid="${uid}"]`) as HTMLElement;
      expect(bar('ai1')).toHaveAttribute('data-focus-color', '#7b4dff');
      expect(bar('none')).toHaveAttribute('data-focus-color', '#8897ae');
      expect(bar('both')).toHaveAttribute('data-focus-color', '#7b4dff');
      page.unmount();
      renderFocus('/events/all?view=schedule&cal=month&focus=FA4');
      expect(bar('both')).toHaveAttribute('data-focus-color', '#e0457b');
    });

    it('a week card has the same rule', () => {
      renderFocus('/events/all?view=schedule&cal=week&focus=FA4');
      // Today is Sunday Dec 1, the last day of its week; the events are in the next one.
      fireEvent.click(screen.getByRole('button', { name: 'Next week' }));
      const week = screen.getByTestId('events-calendar');
      expect(week.querySelector('[data-event-uid="both"]')).toHaveAttribute('data-focus-color', '#e0457b');
    });
  });

  describe('cards (sections 3, 4 and 7)', () => {
    it('show every focus area as a tag, the filtered one first', () => {
      const page = renderFocus();
      expect(tags('Both areas')).toEqual(['AI & Robotics', 'Neurotech']);
      expect(within(card('No area')).queryByTestId('event-focus-tags')).toBeNull();
      page.unmount();
      renderFocus('/events/all?focus=FA4');
      expect(tags('Both areas')).toEqual(['Neurotech', 'AI & Robotics']);
    });

    it('an event with no photo has a generated cover, the same on every visit', () => {
      const cover = () => within(card('AI one')).getByTestId('event-cover').getAttribute('data-cover');
      const page = renderFocus();
      const first = cover();
      expect(within(card('AI one')).queryByTestId('event-image-placeholder')).toBeNull();
      page.unmount();
      renderFocus();
      expect(cover()).toBe(first);
    });
  });

  describe('Share → Copy link (section 3)', () => {
    const writeText = jest.fn();
    beforeEach(() => {
      writeText.mockReset().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    });

    it.each([
      ['signed out', {}],
      ['signed in', signedIn('Lisbon')],
    ])('copies this view with its filters, %s, and says "Link copied"', async (_who, over) => {
      renderFocus('/events/all?view=schedule&cal=month&focus=FA3&month=2031-01&event=ai1', over);
      fireEvent.click(within(screen.getByRole('banner')).getByRole('button', { name: 'Share' }));
      expect(screen.getByText('Share this view')).toBeInTheDocument();
      await act(async () => {
        fireEvent.click(screen.getByRole('menuitem', { name: 'Copy link' }));
      });
      // The open event is not part of the view.
      expect(writeText).toHaveBeenCalledWith(
        `${window.location.origin}/events/all?view=schedule&cal=month&focus=FA3&month=2031-01`,
      );
      expect(screen.getByRole('menuitem', { name: 'Link copied' })).toBeInTheDocument();
      expect(analytics.onEventsEmbedLinkCopied).not.toHaveBeenCalled();
    });

    it('keeps "Events I\'m going to" for a signed-in member, which the Embed link drops', async () => {
      going.uids = ['ai1'];
      renderFocus('/events/all?going=true&focus=FA3', signedIn('Lisbon'));
      fireEvent.click(within(screen.getByRole('banner')).getByRole('button', { name: 'Share' }));
      await act(async () => {
        fireEvent.click(screen.getByRole('menuitem', { name: 'Copy link' }));
      });
      expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/events/all?focus=FA3&going=true`);
    });

    describe('the summary under "Share this view" (LAB-3569)', () => {
      const openShare = (url: string, member?: ReturnType<typeof signedIn>) => {
        renderFocus(url, member);
        fireEvent.click(within(screen.getByRole('banner')).getByRole('button', { name: 'Share' }));
        return screen.getByText(/^Opens the/);
      };
      // The words in dark text: the nodes that carry the `summaryKey` class.
      const keys = (summary: HTMLElement) =>
        Array.from(summary.querySelectorAll('[class*="summaryKey"]'), (el) => el.textContent);

      it('names the view alone with no filter', () => {
        const summary = openShare('/events/all');
        expect(summary).toHaveTextContent(/^Opens the List view\.$/);
        expect(keys(summary)).toEqual(['List view']);
      });

      it('names the one filter, with a period', () => {
        const summary = openShare('/events/all?focus=FA2');
        expect(summary).toHaveTextContent(/^Opens the List view, filtered to Economies & Governance\.$/);
        expect(keys(summary)).toEqual(['List view', 'Economies & Governance']);
        expect(within(summary).queryByText(/^\+\d/)).toBeNull();
      });

      it('names the first of three filters and counts the other two, with no period', () => {
        const summary = openShare('/events/all?focus=FA2|FA4&mode=Hybrid');
        const badge = within(summary).getByText('+2');
        // "+2" is for the eye; its badge reads "and 2 more filters".
        expect(badge).toHaveAttribute('aria-hidden', 'true');
        expect(badge.parentElement).toHaveTextContent(/^\+2 and 2 more filters$/);
        expect(summary).toHaveTextContent(
          /^Opens the List view, filtered to Economies & Governance\+2 and 2 more filters$/,
        );
        // The menu is described by it, so the line is read when the menu opens.
        expect(screen.getByRole('menu')).toHaveAttribute('aria-describedby', summary.id);
      });

      it('reads "and 1 more filter" for one other', () => {
        const summary = openShare('/events/all?focus=FA2&mode=Hybrid');
        expect(within(summary).getByText('+1').parentElement).toHaveTextContent(/^\+1 and 1 more filter$/);
      });

      it('on Past, names "Events I went to" for a signed-in member', () => {
        going.uids = ['ai1'];
        const summary = openShare('/events/all?when=past&going=true', signedIn('Lisbon'));
        expect(summary).toHaveTextContent(/filtered to Events I went to\.$/);
        expect(keys(summary)).toEqual(['List view', 'Events I went to']);
      });

      it('names the view on show: Schedule (LAB-3665)', () => {
        const summary = openShare('/events/all?view=schedule&focus=FA3');
        expect(summary).toHaveTextContent(/^Opens the Schedule view, filtered to AI & Robotics\.$/);
      });
    });

    it('a signed-out visitor on that link sees no event and the chip to remove, as before', () => {
      renderFocus('/events/all?going=true&focus=FA3');
      expect(screen.getByText('No live or upcoming events match')).toBeInTheDocument();
      expect(
        within(chipRow()!).getByRole('button', { name: /Remove filter Events I'm going to/i }),
      ).toBeInTheDocument();
    });
  });

  describe('the side calendar (section 0.1)', () => {
    it('marks the list’s days, the top day current, and a day press scrolls the list to it', () => {
      const scrollIntoView = jest.fn();
      Element.prototype.scrollIntoView = scrollIntoView;
      // jsdom lays nothing out: put every day below the top line, so the first day is at the top.
      const rect = jest.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ bottom: 100 } as DOMRect);
      renderFocus();
      const nav = screen.getByRole('navigation', { name: 'Jump to a date' });
      expect(within(nav).getByText('December 2030')).toBeInTheDocument();
      expect(
        within(nav)
          .getAllByRole('button', { name: /December/ })
          .map((b) => b.textContent),
      ).toEqual(['2', '3', '4', '5']);
      expect(within(nav).getByRole('button', { name: 'Monday, December 2' })).toHaveAttribute('aria-current', 'date');
      fireEvent.click(within(nav).getByRole('button', { name: 'Wednesday, December 4' }));
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
      expect(scrollIntoView.mock.contexts[0]).toBe(document.querySelector('[data-list-day="2030-12-04"]'));
      expect(within(nav).getByText('4 days with events this month')).toBeInTheDocument();
      rect.mockRestore();
    });

    it('is not in the embed', () => {
      renderFocus('/events/embed', { embed: true });
      expect(screen.queryByRole('navigation', { name: 'Jump to a date' })).toBeNull();
    });
  });
});

/**
 * The share tip (replaces the share banner): the first filter the visitor applies points them at Share, once. Its
 * storage is `useOneTimeCallout`'s (own suite); here a fake that is open until dismissed.
 */
describe('the share tip', () => {
  const TIP = 'Share these events with the filters you picked.';
  const gotIt = () => screen.queryByRole('button', { name: 'Got it' });
  const pill = (group: string, name: RegExp) =>
    fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
  const neurotech = () => pill('Focus areas', /^Neurotech/);
  const share = () => within(screen.getByRole('banner')).getByRole('button', { name: 'Share' });
  // Radix measures the tip's arrow with a ResizeObserver, which jsdom lacks.
  const hadResizeObserver = 'ResizeObserver' in global;
  beforeAll(() => {
    if (!hadResizeObserver) {
      global.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      } as typeof ResizeObserver;
    }
  });
  afterAll(() => {
    if (!hadResizeObserver) delete (global as { ResizeObserver?: unknown }).ResizeObserver;
  });
  // The tip is desktop-only, on a live `(min-width: 1024px)`: a matchMedia whose answer a test can change.
  const media = { wide: true, listeners: new Set<() => void>() };
  const realMatchMedia = window.matchMedia;
  const setWide = (wide: boolean) => {
    media.wide = wide;
    act(() => media.listeners.forEach((listener) => listener()));
  };
  // Where Share sits (jsdom lays nothing out): by the title, under the 80px site header, until a test scrolls it away.
  const at = { top: 150 };
  let rect: jest.SpyInstance;
  const scrollTo = (top: number) => {
    at.top = top;
    // As the page scrolls: in <body>, whose scroll events do not bubble to the window.
    act(() => void document.body.dispatchEvent(new Event('scroll')));
  };
  beforeEach(() => {
    at.top = 150;
    rect = jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(
        () =>
          ({ x: 0, y: at.top, left: 0, right: 87, width: 87, height: 32, top: at.top, bottom: at.top + 32 }) as DOMRect,
      );
    shareTip.startsOpen = true;
    media.wide = true;
    media.listeners.clear();
    window.matchMedia = jest.fn().mockImplementation((query: string) => {
      const mql = {
        get matches() {
          return query === '(min-width: 1024px)' && media.wide;
        },
        media: query,
        addEventListener: (_: string, listener: () => void) => media.listeners.add(listener),
        removeEventListener: (_: string, listener: () => void) => media.listeners.delete(listener),
        addListener: (listener: () => void) => media.listeners.add(listener),
        removeListener: (listener: () => void) => media.listeners.delete(listener),
      };
      return mql;
    });
  });
  afterEach(() => {
    window.matchMedia = realMatchMedia;
    rect.mockRestore();
  });

  it('waits for the location menu, whose Escape does not dismiss it (LAB-3750)', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /^Location:/ }));
    fireEvent.click(screen.getByRole('option', { name: /^Dubai/ }));
    expect(gotIt()).toBeNull();
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Search by your city' }), { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(mockShareTipDismiss).not.toHaveBeenCalled();
    expect(gotIt()).toBeInTheDocument();
  });

  it('waits while Share is scrolled out of view, unseen, and shows once it is back (LAB-3750)', () => {
    renderPage();
    scrollTo(-600);
    neurotech();
    expect(gotIt()).toBeNull();
    // Half under the site header is not on screen.
    scrollTo(70);
    expect(gotIt()).toBeNull();
    scrollTo(80);
    expect(gotIt()).toBeInTheDocument();
    scrollTo(-600);
    expect(gotIt()).toBeNull();
    expect(mockShareTipDismiss).not.toHaveBeenCalled();
    scrollTo(150);
    fireEvent.click(gotIt()!);
    expect(mockShareTipDismiss).toHaveBeenCalledTimes(1);
  });

  it('shows after the first filter is applied, pointing at Share, under its own key', () => {
    renderPage();
    expect(gotIt()).toBeNull();
    neurotech();
    expect(gotIt()).toBeInTheDocument();
    expect(screen.getAllByText(TIP).length).toBeGreaterThan(0);
    // The label replaces Radix's hidden copy of the children, so "Got it" is not read twice.
    expect(screen.getByRole('tooltip')).toHaveTextContent(TIP);
    expect(screen.getByRole('tooltip')).not.toHaveTextContent('Got it');
    expect(mockShareTipKey).toHaveBeenCalledWith('events_share_tip');
    expect(mockShareTipDismiss).not.toHaveBeenCalled();
    // A press elsewhere leaves it.
    fireEvent.pointerDown(document.body);
    expect(gotIt()).toBeInTheDocument();
  });

  it('also follows a search, a rail filter and Calendar or Map', () => {
    renderPage({}, '/events/all?view=schedule');
    act(() => useAllEventsFilterStore.getState().setParam('search', 'dai'));
    expect(gotIt()).toBeInTheDocument();
  });

  it('is not shown on landing from a link with filters, nor for another filter added to them', () => {
    renderPage({}, '/events/all?mode=Hybrid');
    expect(gotIt()).toBeNull();
    pill('Location', /^Lisbon/);
    expect(gotIt()).toBeNull();
    // From none to one: Clear all, then a filter.
    fireEvent.click(within(chipRow()!).getByRole('button', { name: 'Clear all' }));
    neurotech();
    expect(gotIt()).toBeInTheDocument();
  });

  it('is not shown once dismissed', () => {
    shareTip.startsOpen = false;
    renderPage();
    neurotech();
    expect(gotIt()).toBeNull();
    // Opening Share with no tip on screen writes no flag.
    fireEvent.click(share());
    expect(mockShareTipDismiss).not.toHaveBeenCalled();
  });

  it('Got it dismisses it for good', () => {
    renderPage();
    neurotech();
    fireEvent.click(gotIt()!);
    expect(mockShareTipDismiss).toHaveBeenCalledWith('events_share_tip');
    expect(gotIt()).toBeNull();
  });

  it('Got it moves focus to Share', () => {
    renderPage();
    neurotech();
    fireEvent.click(gotIt()!);
    expect(share()).toHaveFocus();
  });

  it('Share, not its wrapper, is described by the tip while it is open', () => {
    renderPage();
    expect(share()).not.toHaveAttribute('aria-describedby');
    neurotech();
    const id = share().getAttribute('aria-describedby');
    expect(id).toBeTruthy();
    expect(document.getElementById(id!)).toHaveTextContent(TIP);
    expect(share().parentElement).not.toHaveAttribute('aria-describedby');
    fireEvent.click(gotIt()!);
    expect(share()).not.toHaveAttribute('aria-describedby');
  });

  it('Escape dismisses it for good', () => {
    renderPage();
    neurotech();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(mockShareTipDismiss).toHaveBeenCalledWith('events_share_tip');
    expect(gotIt()).toBeNull();
  });

  it('opening the Share menu dismisses it for good', async () => {
    renderPage();
    neurotech();
    fireEvent.click(share());
    expect(mockShareTipDismiss).toHaveBeenCalledWith('events_share_tip');
    expect(gotIt()).toBeNull();
    expect(await screen.findByText('Share this view')).toBeInTheDocument();
  });

  it('clearing the filters closes it without marking it seen; the next filter brings it back', () => {
    renderPage();
    neurotech();
    // The same pill off: no filter left.
    neurotech();
    expect(gotIt()).toBeNull();
    expect(mockShareTipDismiss).not.toHaveBeenCalled();
    pill('Location', /^Lisbon/);
    expect(gotIt()).toBeInTheDocument();
  });

  it('waits while the drawer is open', () => {
    renderPage({}, '/events/all?event=lis1');
    neurotech();
    expect(gotIt()).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Close drawer' }));
    expect(gotIt()).toBeInTheDocument();
  });

  it('Back to an address with filters, after the visitor cleared them, does not bring it back', () => {
    renderPage();
    neurotech();
    expect(gotIt()).toBeInTheDocument();
    act(() => void jest.advanceTimersByTime(500));
    // The same pill off: no filter left, not seen.
    neurotech();
    act(() => void jest.advanceTimersByTime(500));
    expect(gotIt()).toBeNull();
    window.history.replaceState(null, '', '/events/all?focus=FA4');
    act(() => void window.dispatchEvent(new PopStateEvent('popstate')));
    act(() => void jest.advanceTimersByTime(500));
    expect(storeParams().get('focus')).toBe('FA4');
    expect(gotIt()).toBeNull();
    expect(mockShareTipDismiss).not.toHaveBeenCalled();
    // The visitor's own next filter from none still does: the pill off, then on again.
    neurotech();
    neurotech();
    expect(gotIt()).toBeInTheDocument();
  });

  it('is desktop-only: below 1024px it hides without being marked seen, and comes back above it', () => {
    renderPage();
    neurotech();
    expect(gotIt()).toBeInTheDocument();
    setWide(false);
    expect(gotIt()).toBeNull();
    expect(mockShareTipDismiss).not.toHaveBeenCalled();
    setWide(true);
    expect(gotIt()).toBeInTheDocument();
  });

  it('waits below 1024px: a first filter on a narrow screen shows it once the screen is wide', () => {
    media.wide = false;
    renderPage();
    neurotech();
    expect(gotIt()).toBeNull();
    // Opening Share there writes no flag.
    fireEvent.click(share());
    expect(mockShareTipDismiss).not.toHaveBeenCalled();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    setWide(true);
    expect(gotIt()).toBeInTheDocument();
  });

  it('arms on a first filter even where Share is display:none', () => {
    media.wide = false;
    renderPage();
    const button = share();
    const real = window.getComputedStyle;
    const style = jest
      .spyOn(window, 'getComputedStyle')
      .mockImplementation((el, pseudo) =>
        el === button ? ({ display: 'none' } as CSSStyleDeclaration) : real(el, pseudo),
      );
    try {
      neurotech();
    } finally {
      style.mockRestore();
    }
    expect(gotIt()).toBeNull();
    expect(mockShareTipDismiss).not.toHaveBeenCalled();
    setWide(true);
    expect(gotIt()).toBeInTheDocument();
  });

  it('is not in the embed, which never asks for it', () => {
    renderPage({ embed: true }, '/events/embed');
    act(() => useAllEventsFilterStore.getState().setParam('focus', 'FA4'));
    expect(gotIt()).toBeNull();
    expect(mockShareTipKey).not.toHaveBeenCalled();
  });

  it('replaces the share banner, which is gone', () => {
    renderPage({}, '/events/all?mode=Hybrid&focus=FA4');
    neurotech();
    expect(screen.queryByTestId('events-share-banner')).toBeNull();
    expect(screen.queryByText(/The link opens this view:/)).toBeNull();
  });
});

describe('Event contributors (LAB-3646)', () => {
  const tiles = () => screen.queryByTestId('event-contributors');

  it('sits under the List, after the events', () => {
    renderPage();
    const list = document.querySelector('[data-live-start]') as HTMLElement;
    expect(tiles()).toBeInTheDocument();
    expect(list.compareDocumentPosition(tiles() as HTMLElement) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('is under the List on Past too', () => {
    renderPage({}, '/events/all?when=past');
    expect(tiles()).toBeInTheDocument();
  });

  it('is not in Calendar', () => {
    renderPage({}, '/events/all?view=schedule');
    expect(tiles()).toBeNull();
  });

  it('is not in the embed', () => {
    renderPage({ embed: true }, '/events/embed');
    expect(tiles()).toBeNull();
  });

  it('is not on the error state', () => {
    renderPage({ result: { ok: false } });
    expect(tiles()).toBeNull();
  });
});
