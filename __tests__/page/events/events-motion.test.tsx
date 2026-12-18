import React from 'react';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';

import { EventsToolbar } from '@/components/page/events/all-events/EventsToolbar';
import { ContributorsPage } from '@/components/page/events/contributors/ContributorsPage';
import { EventContributorsSection } from '@/components/page/events/contributors/EventContributorsSection';
import { toContributorsSummary } from '@/services/events/contributors';
import { useContributorsFilterStore } from '@/services/events/contributors-filters.store';
import {
  CONTRIBUTORS_BODY,
  CONTRIBUTORS_NOW,
  contributorPerson,
  contributorTeam,
} from '@/services/events/contributors.fixtures';

const { renderToString } = require('react-dom/server.node');

/* LAB-3648: motion on the Event contributors page, the All Events tiles and the shared sliding-pill switch (All Events'
   view switch, the contributors' People | Teams). jsdom paints no frame, so these check what
   each element is told to do: framer-motion's props (the mock below writes them into `data-motion`), the CSS entrance's
   class and delay on the cards, and which element the grid is across a tab switch and a filter change. */

jest.unmock('@tanstack/react-query');

const mockReduce = jest.fn(() => false);
/** The props each AnimatePresence got, in render order. */
const presence: Record<string, unknown>[] = [];
/** Off: framer-motion as it is (the hydration test). */
const mockMotion = { on: true };

jest.mock('framer-motion', () => {
  const actual = jest.requireActual('framer-motion');
  const R = jest.requireActual('react');
  const MOTION_KEYS = [
    'initial',
    'animate',
    'exit',
    'transition',
    'layout',
    'layoutId',
    'variants',
    'whileInView',
    'viewport',
  ];
  const cache: Record<string, unknown> = {};
  const element = (tag: string) => {
    cache[tag] ??= R.forwardRef((props: Record<string, unknown>, ref: unknown) => {
      if (!mockMotion.on) return R.createElement(actual.motion[tag], { ...props, ref });
      const motionProps: Record<string, unknown> = {};
      const rest: Record<string, unknown> = {};
      Object.entries(props).forEach(([key, value]) => {
        (MOTION_KEYS.includes(key) ? motionProps : rest)[key] = value;
      });
      return R.createElement(tag, { ...rest, ref, 'data-motion': JSON.stringify(motionProps) });
    });
    return cache[tag];
  };
  return {
    ...actual,
    useReducedMotion: () => mockReduce(),
    motion: new Proxy({}, { get: (_, tag: string) => element(tag) }),
    AnimatePresence: (props: { children: React.ReactNode }) => {
      if (!mockMotion.on) return R.createElement(actual.AnimatePresence, props);
      presence.push(props);
      return props.children;
    },
  };
});

const mockAnalytics: Record<string, jest.Mock> = {};
jest.mock('@/analytics/events.analytics', () => ({
  useEventsAnalytics: () => new Proxy(mockAnalytics, { get: (calls, key: string) => (calls[key] ??= jest.fn()) }),
}));

// The page reads its tab off the address; this follows window.location like Next's router (and has a server
// snapshot, for renderToString).
jest.mock('next/navigation', () => {
  const { useMemo, useSyncExternalStore } = jest.requireActual('react');
  const subscribe = (onChange: () => void) => {
    window.addEventListener('mock-next-url', onChange);
    return () => window.removeEventListener('mock-next-url', onChange);
  };
  return {
    useRouter: () => ({ push: jest.fn(), replace: jest.fn(), prefetch: jest.fn() }),
    usePathname: () => window.location.pathname,
    useSearchParams: () => {
      const read = () => window.location.search;
      const search = useSyncExternalStore(subscribe, read, read);
      return useMemo(() => new URLSearchParams(search), [search]);
    },
  };
});

const realReplace = window.history.replaceState.bind(window.history);
jest.spyOn(window.history, 'replaceState').mockImplementation((state, unused, url) => {
  realReplace(state, unused, url);
  window.dispatchEvent(new Event('mock-next-url'));
});

/** 20 of each, so some cards are past the 12 that rise in. */
const PEOPLE = Array.from({ length: 20 }, (_, i) => contributorPerson({ uid: `p${i}`, name: `Person ${i}` }));
const TEAMS = Array.from({ length: 20 }, (_, i) => contributorTeam({ uid: `t${i}`, name: `Team ${i}` }));

const page = () => <ContributorsPage people={PEOPLE} teams={TEAMS} now={CONTRIBUTORS_NOW} />;

beforeEach(() => {
  mockReduce.mockReturnValue(false);
  mockMotion.on = true;
  presence.length = 0;
  Object.values(mockAnalytics).forEach((fn) => fn.mockClear());
  realReplace(null, '', '/events/contributors');
  act(() => useContributorsFilterStore.getState().clearParams());
});
afterEach(() => {
  jest.useRealTimers();
});

const motionOf = (el: Element | null) => JSON.parse(el?.getAttribute('data-motion') ?? 'null');
const tabButton = (name: RegExp) =>
  within(screen.getByRole('group', { name: 'Contributors' })).getByRole('button', { name });
const pills = (within: ParentNode = document) => Array.from(within.querySelectorAll('[data-motion*="layoutId"]'));
/* LAB-3481: every pill slides like common/Tabs' indicator (TAB_INDICATOR_SLIDE). */
const SLIDE = { duration: 0.2, ease: 'easeInOut' };
const grid = () => screen.getByRole('list') as HTMLUListElement;
const cards = () => within(grid()).getAllByRole('listitem');
/** Which cards rise in, as [index, delay]. */
const rising = () =>
  cards()
    .map((li, i) => [i, li.className, li.style.animationDelay] as const)
    .filter(([, className]) => className.includes('cardEnter'))
    .map(([i, , delay]) => [i, delay]);
const setSearch = (value: string) => act(() => useContributorsFilterStore.getState().setParam('search', value));

describe('the People | Teams pill', () => {
  it('is one element in the pressed tab, in 200ms ease-in-out, and follows the tab', () => {
    render(page());
    expect(pills()).toHaveLength(1);
    expect(tabButton(/^People/)).toContainElement(pills()[0] as HTMLElement);
    expect(motionOf(pills()[0])).toEqual({ layoutId: expect.stringMatching(/^pill-switch-/), transition: SLIDE });
    expect(pills()[0].className).toContain('viewPill');
    expect(tabButton(/^People/)).toHaveAttribute('aria-pressed', 'true');
    expect(tabButton(/^People/)).not.toHaveAttribute('role');

    fireEvent.click(tabButton(/^Teams/));
    expect(pills()).toHaveLength(1);
    expect(tabButton(/^Teams/)).toContainElement(pills()[0] as HTMLElement);
    expect(tabButton(/^Teams/)).toHaveAttribute('aria-pressed', 'true');
    expect(tabButton(/^People/)).toHaveAttribute('aria-pressed', 'false');
  });

  it('jumps with no transition under reduced motion', () => {
    mockReduce.mockReturnValue(true);
    render(page());
    expect(motionOf(pills()[0])).toEqual({
      layoutId: expect.stringMatching(/^pill-switch-/),
      transition: { duration: 0 },
    });
  });
});

describe('the All Events view switch', () => {
  const toolbar = (over: Partial<React.ComponentProps<typeof EventsToolbar>> = {}) => (
    <EventsToolbar
      count={3}
      when="upcoming"
      pastCount={1}
      onWhenChange={() => undefined}
      moreFilterCount={0}
      railOpen={false}
      onToggleRail={() => undefined}
      views={['list', 'calendar', 'map']}
      view="list"
      onViewChange={() => undefined}
      {...over}
    />
  );
  const viewTab = (name: string) => within(screen.getByRole('tablist', { name: 'View' })).getByRole('tab', { name });

  it('keeps its tabs, with one sliding pill in the selected one, in 200ms ease-in-out', () => {
    const onViewChange = jest.fn();
    const { rerender } = render(toolbar({ onViewChange }));
    const switchEl = screen.getByRole('tablist', { name: 'View' });
    expect(switchEl.className).toContain('viewSwitch');
    // The track is the pill's stacking context (PillSwitch.module.scss), so the pill never covers a label.
    expect(switchEl.className).toContain('track');
    expect(
      within(switchEl)
        .getAllByRole('tab')
        .map((tab) => [tab.textContent, tab.getAttribute('aria-selected'), tab.className.includes('viewBtnActive')]),
    ).toEqual([
      ['List', 'true', true],
      ['Schedule', 'false', false],
      ['Map', 'false', false],
    ]);
    expect(pills(switchEl)).toHaveLength(1);
    expect(viewTab('List')).toContainElement(pills(switchEl)[0] as HTMLElement);
    expect(viewTab('List').querySelector('svg')).not.toBeNull();
    expect(motionOf(pills(switchEl)[0])).toEqual({
      layoutId: expect.stringMatching(/^pill-switch-/),
      transition: SLIDE,
    });

    fireEvent.click(viewTab('Map'));
    expect(onViewChange).toHaveBeenCalledWith('map');
    rerender(toolbar({ onViewChange, view: 'map' }));
    expect(viewTab('Map')).toHaveAttribute('aria-selected', 'true');
    expect(viewTab('List')).toHaveAttribute('aria-selected', 'false');
    expect(pills(switchEl)).toHaveLength(1);
    expect(viewTab('Map')).toContainElement(pills(switchEl)[0] as HTMLElement);
  });

  it('jumps with no slide under reduced motion', () => {
    mockReduce.mockReturnValue(true);
    render(toolbar());
    expect(motionOf(pills()[0])).toEqual({
      layoutId: expect.stringMatching(/^pill-switch-/),
      transition: { duration: 0 },
    });
  });

  it('never shares its pill with another switch on the page', () => {
    render(
      <>
        {toolbar()}
        {page()}
      </>,
    );
    // The toolbar's When underline (LAB-3649) and view pill, and the contributors' People | Teams.
    const ids = pills().map((pill) => motionOf(pill).layoutId);
    expect(ids).toHaveLength(3);
    expect(new Set(ids).size).toBe(3);
  });
});

/* LAB-3649: Live & upcoming | Past's underline is one 2px line that slides to the tab pressed (PillSwitch's pill, drawn
   as the line tabs' underline), 200ms ease-in-out; under reduced motion it jumps. */
describe('the When underline', () => {
  const toolbar = (over: Partial<React.ComponentProps<typeof EventsToolbar>> = {}) => (
    <EventsToolbar
      count={3}
      when="upcoming"
      pastCount={null}
      onWhenChange={() => undefined}
      moreFilterCount={0}
      railOpen={false}
      onToggleRail={() => undefined}
      views={['list', 'calendar', 'map']}
      view="list"
      onViewChange={() => undefined}
      {...over}
    />
  );
  const when = () => screen.getByRole('tablist', { name: 'When' });
  const whenTab = (name: RegExp) => within(when()).getByRole('tab', { name });

  it('keeps its tabs, their badges and the badge room, with one line in the selected tab', () => {
    const onWhenChange = jest.fn();
    const { rerender } = render(toolbar({ onWhenChange }));
    expect(when().className).toContain('whenSwitch');
    expect(
      within(when())
        .getAllByRole('tab')
        .map((tab) => [tab.textContent, tab.getAttribute('aria-selected'), tab.className.includes('scopeBtnActive')]),
    ).toEqual([
      ['Live & upcoming 3', 'true', true],
      ['Past ', 'false', false],
    ]);
    // Past holds its badge's room until its count comes.
    expect(whenTab(/Past/).querySelector('.scopeSlot')).not.toBeNull();
    expect(pills(when())).toHaveLength(1);
    expect(pills(when())[0]).toHaveClass('scopeLine');
    expect(whenTab(/Live/)).toContainElement(pills(when())[0] as HTMLElement);
    expect(motionOf(pills(when())[0])).toEqual({
      layoutId: expect.stringMatching(/^pill-switch-/),
      transition: SLIDE,
    });

    fireEvent.click(whenTab(/Past/));
    expect(onWhenChange).toHaveBeenCalledWith('past');
    rerender(toolbar({ onWhenChange, when: 'past', pastCount: 12 }));
    expect(whenTab(/Past/)).toHaveAttribute('aria-selected', 'true');
    expect(whenTab(/Past/).textContent).toBe('Past 12');
    expect(pills(when())).toHaveLength(1);
    expect(whenTab(/Past/)).toContainElement(pills(when())[0] as HTMLElement);
  });

  it('jumps under reduced motion', () => {
    mockReduce.mockReturnValue(true);
    render(toolbar());
    expect(motionOf(pills(when())[0]).transition).toEqual({ duration: 0 });
  });

  it('has its own line, apart from the view switch’s pill', () => {
    render(toolbar());
    const [line] = pills(when());
    const [viewPill] = pills(screen.getByRole('tablist', { name: 'View' }));
    expect(motionOf(line).layoutId).not.toBe(motionOf(viewPill).layoutId);
  });
});

describe('the cards', () => {
  it('raises the first 12 in, 25ms apart, and puts the rest there at once', () => {
    render(page());
    expect(rising()).toEqual(Array.from({ length: 12 }, (_, i) => [i, `${i * 25}ms`]));
    cards()
      .slice(12)
      .forEach((li) => {
        expect(li.className).toBe('');
        expect(li.getAttribute('style')).toBeNull();
      });
  });

  it('keeps the grid on a filter change, with no entrance; a tab switch makes a new grid that rises in again', () => {
    jest.useFakeTimers();
    render(page());
    const first = grid();
    act(() => jest.advanceTimersByTime(600));
    expect(rising()).toEqual([]);

    setSearch('Person 1');
    expect(grid()).toBe(first);
    expect(cards()).toHaveLength(11);
    expect(rising()).toEqual([]);
    setSearch('');
    expect(grid()).toBe(first);
    expect(rising()).toEqual([]);

    fireEvent.click(tabButton(/^Teams/));
    expect(grid()).not.toBe(first);
    expect(within(grid()).getAllByText(/^Team \d+$/)).toHaveLength(20);
    expect(rising()).toHaveLength(12);
  });

  it('brings the cards back with no entrance after an empty result', () => {
    jest.useFakeTimers();
    render(page());
    act(() => jest.advanceTimersByTime(600));
    setSearch('nobody');
    expect(screen.getByText(/No people match/)).toBeInTheDocument();
    setSearch('');
    expect(cards()).toHaveLength(20);
    expect(rising()).toEqual([]);
  });

  it('server-renders the cards visible (a CSS entrance, no inline opacity) and hydrates without a mismatch', async () => {
    mockMotion.on = false;
    const container = document.createElement('div');
    container.innerHTML = renderToString(page());
    document.body.appendChild(container);
    expect(container.innerHTML).not.toMatch(/opacity|transform/);
    expect(container.querySelectorAll('li[class*="cardEnter"]')).toHaveLength(12);

    const onRecoverableError = jest.fn();
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    let root: ReturnType<typeof hydrateRoot> | undefined;
    await act(async () => {
      root = hydrateRoot(container, page(), { onRecoverableError });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(consoleError.mock.calls.filter(([message]) => /hydrat/i.test(String(message)))).toEqual([]);
    consoleError.mockRestore();
    act(() => root?.unmount());
    container.remove();
  });
});

describe('the chips', () => {
  const chipRow = () => screen.getByRole('group', { name: 'Applied filters' });
  const chip = (name: string) => within(chipRow()).getByRole('button', { name: `Remove filter ${name}` });
  const setRole = (value: string) => act(() => useContributorsFilterStore.getState().setParam('role', value));

  it('scale in, leave in 120ms, and the rest slide over in popLayout', () => {
    render(page());
    setRole('Hosts|Speakers');
    expect(presence.at(-1)).toMatchObject({ mode: 'popLayout' });
    expect(motionOf(chip('Hosts'))).toEqual({
      layout: true,
      initial: { opacity: 0, scale: 0.95 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.95, transition: { duration: 0.12, ease: 'easeOut' } },
      transition: { duration: 0.15, ease: 'easeOut', layout: { duration: 0.2, ease: 'easeInOut' } },
    });
    expect(motionOf(within(chipRow()).getByRole('button', { name: 'Clear all' }))).toEqual({
      layout: true,
      transition: { duration: 0.15, ease: 'easeOut', layout: { duration: 0.2, ease: 'easeInOut' } },
    });
  });

  it('leave with a row that only fades: scaled, the full-width row would drift its last chips', () => {
    render(page());
    setRole('Hosts');
    expect(motionOf(chipRow())).toEqual({ exit: { opacity: 0, transition: { duration: 0.12, ease: 'easeOut' } } });
  });

  it('do not move under reduced motion', () => {
    mockReduce.mockReturnValue(true);
    render(page());
    setRole('Hosts');
    expect(motionOf(chipRow())).toEqual({});
    expect(motionOf(chip('Hosts'))).toEqual({ initial: false });
    expect(motionOf(within(chipRow()).getByRole('button', { name: 'Clear all' }))).toEqual({ initial: false });
  });

  it('a second press on a chip on its way out changes and records nothing', () => {
    // framer-motion's own AnimatePresence, which keeps the chip (and its last onClick) on screen for its exit.
    mockMotion.on = false;
    render(page());
    setRole('Hosts|Speakers');
    const leaving = chip('Hosts');
    fireEvent.click(leaving);
    expect(useContributorsFilterStore.getState().params.get('role')).toBe('Speakers');
    expect(leaving).toBeInTheDocument();
    // Another value comes in while it leaves; a press on the leaving chip must not drop it.
    setRole('Speakers|Sponsors');
    fireEvent.click(leaving);
    expect(useContributorsFilterStore.getState().params.get('role')).toBe('Speakers|Sponsors');
    expect(mockAnalytics.onEventsContributorsFilterApplied).toHaveBeenCalledTimes(1);
  });
});

describe('the All Events tiles', () => {
  const realFetch = global.fetch;
  afterEach(() => {
    global.fetch = realFetch;
  });
  const renderSection = async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => toContributorsSummary(CONTRIBUTORS_BODY),
    }) as unknown as typeof fetch;
    render(
      <QueryClientProvider client={new QueryClient()}>
        <EventContributorsSection />
      </QueryClientProvider>,
    );
    return screen.findByTestId('contributors-mosaic-teams');
  };

  it('fade and rise their pictures in once, when the mosaic first scrolls into view, 20ms apart', async () => {
    const mosaic = await renderSection();
    expect(motionOf(mosaic)).toEqual({ initial: 'hidden', whileInView: 'shown', viewport: { once: true } });
    const cells = Array.from(mosaic.children);
    expect(cells.length).toBeGreaterThan(1);
    cells.forEach((cell, i) =>
      expect(motionOf(cell)).toEqual({
        variants: { hidden: { opacity: 0, y: 8 }, shown: { opacity: 1, y: 0 } },
        transition: { duration: 0.3, ease: 'easeOut', delay: i * 0.02 },
      }),
    );
  });

  it('show their pictures at once under reduced motion', async () => {
    mockReduce.mockReturnValue(true);
    const mosaic = await renderSection();
    expect(motionOf(mosaic)).toEqual({ initial: false });
    Array.from(mosaic.children).forEach((cell) => expect(motionOf(cell)).toEqual({}));
  });
});
