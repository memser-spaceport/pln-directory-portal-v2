import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import { ContributorsPage } from '@/components/page/events/contributors/ContributorsPage';
import {
  CONTRIBUTOR_PEOPLE,
  CONTRIBUTOR_TEAMS,
  CONTRIBUTORS_BODY,
  CONTRIBUTORS_NOW,
} from '@/services/events/contributors.fixtures';
import { parseContributorsResponse } from '@/services/events/contributors';
import { useContributorsFilterStore } from '@/services/events/contributors-filters.store';

/* LAB-3646: the Event contributors page: People | Teams with ?tab=, the rail's filters and counts, chips, the empty
   state, the cards and their analytics. */

const analytics = {
  onEventsContributorsTabChanged: jest.fn(),
  onEventsContributorsFilterApplied: jest.fn(),
  onEventsContributorsCardClicked: jest.fn(),
};
jest.mock('@/analytics/events.analytics', () => ({ useEventsAnalytics: () => analytics }));

let mockReducedMotion = false;
jest.mock('framer-motion', () => ({
  ...jest.requireActual('framer-motion'),
  useReducedMotion: () => mockReducedMotion,
}));

// Next feeds native history writes and Back / Forward into useSearchParams; this stands in for that router: the hook
// follows window.location and updates on popstate and on each write the page (or a "navigation") makes.
jest.mock('next/navigation', () => {
  const { useMemo, useSyncExternalStore } = jest.requireActual('react');
  const subscribe = (onChange: () => void) => {
    window.addEventListener('popstate', onChange);
    window.addEventListener('mock-next-url', onChange);
    return () => {
      window.removeEventListener('popstate', onChange);
      window.removeEventListener('mock-next-url', onChange);
    };
  };
  return {
    useRouter: () => ({ push: jest.fn(), replace: jest.fn(), prefetch: jest.fn() }),
    usePathname: () => window.location.pathname,
    useSearchParams: () => {
      const search = useSyncExternalStore(subscribe, () => window.location.search);
      return useMemo(() => new URLSearchParams(search), [search]);
    },
  };
});

const realReplace = window.history.replaceState.bind(window.history);
const realPush = window.history.pushState.bind(window.history);
const replaceState = jest
  .spyOn(window.history, 'replaceState')
  .mockImplementation((state: unknown, unused: string, url?: string | URL | null) => {
    realReplace(state, unused, url);
    window.dispatchEvent(new Event('mock-next-url'));
  });
/** A navigation Next makes itself (a Link): a new entry, then its router's update. */
const navigate = (url: string) =>
  act(() => {
    realPush(null, '', url);
    window.dispatchEvent(new Event('mock-next-url'));
  });
/** Back or Forward to `url`: the browser moves, then popstate. */
const historyTo = (url: string) =>
  act(() => {
    realReplace(null, '', url);
    window.dispatchEvent(new PopStateEvent('popstate'));
  });

beforeEach(() => {
  mockReducedMotion = false;
  Object.values(analytics).forEach((fn) => fn.mockClear());
  replaceState.mockClear();
  // Next keeps its own state in history (`__NA`); the page must not hand it back with a new URL.
  realPush({ __NA: true }, '', '/events/contributors');
});

/** The page at `url` (the tab is read off the address), or at whatever address the test set. */
const renderPage = (url?: string) => {
  if (url) realPush({ __NA: true }, '', url);
  return render(<ContributorsPage people={CONTRIBUTOR_PEOPLE} teams={CONTRIBUTOR_TEAMS} now={CONTRIBUTORS_NOW} />);
};
const TEAMS_URL = '/events/contributors?tab=teams';
/** The People | Teams switch: a group of pressed / unpressed buttons. */
const tabButton = (name: string) =>
  within(screen.getByRole('group', { name: 'Contributors' })).getByRole('button', { name });

const rail = () => screen.getByRole('complementary');
const resultLine = () => screen.getByText(/^\d+ (people|person|teams|team)$/);
const cardNames = () =>
  within(screen.queryByRole('main') as HTMLElement)
    .queryAllByRole('link')
    .map((link) => link.querySelector('[class*="name"]')?.textContent);

/** The rail section's options as [label, count], read from the visible rows. */
function options(title: string): [string, number][] {
  // FilterSection: the title's header, then the body with the list.
  const section = within(rail()).getByText(title).parentElement as HTMLElement;
  return within(section)
    .getAllByRole('checkbox')
    .map((box) => {
      const name = box.getAttribute('aria-labelledby')
        ? (document.getElementById(box.getAttribute('aria-labelledby') as string)?.textContent ?? '')
        : '';
      let row: HTMLElement | null = box;
      while (row && !/\d\s*$/.test(row.textContent ?? '')) row = row.parentElement;
      return [name, Number((row?.textContent ?? '').replace(name, '').trim())];
    });
}

const check = (name: string) => fireEvent.click(within(rail()).getByRole('checkbox', { name }));

describe('tabs', () => {
  it('opens People by default with every person, and both counts on the switch', () => {
    renderPage();
    expect(tabButton('People 5')).toHaveAttribute('aria-pressed', 'true');
    expect(tabButton('Teams 3')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(resultLine()).toHaveTextContent('5 people');
    expect(cardNames()).toEqual(['Ada Lovelace', 'Ben Okafor', 'Cara Ito', 'Dan Weber', 'Eve Martin']);
  });

  it('opens Teams from ?tab=teams with only teams', () => {
    renderPage(TEAMS_URL);
    expect(tabButton('Teams 3')).toHaveAttribute('aria-pressed', 'true');
    expect(resultLine()).toHaveTextContent('3 teams');
    expect(cardNames()).toEqual(['Protocol Labs', 'Filecoin Foundation', 'Molecule']);
  });

  it('writes ?tab=teams on Teams and drops it on People, with a null history state', () => {
    renderPage();
    fireEvent.click(tabButton('Teams 3'));
    expect(replaceState).toHaveBeenLastCalledWith(null, '', 'http://localhost/events/contributors?tab=teams');
    expect(window.location.search).toBe('?tab=teams');
    expect(analytics.onEventsContributorsTabChanged).toHaveBeenLastCalledWith({ tab: 'teams' });
    expect(cardNames()).toEqual(['Protocol Labs', 'Filecoin Foundation', 'Molecule']);

    fireEvent.click(tabButton('People 5'));
    expect(replaceState).toHaveBeenLastCalledWith(null, '', 'http://localhost/events/contributors');
    expect(window.location.search).toBe('');
    expect(analytics.onEventsContributorsTabChanged).toHaveBeenLastCalledWith({ tab: 'people' });
  });

  it('keeps other params when it writes the tab, and does nothing for the tab already open', () => {
    renderPage('/events/contributors?utm=x');
    fireEvent.click(tabButton('People 5'));
    expect(replaceState).not.toHaveBeenCalled();
    expect(analytics.onEventsContributorsTabChanged).not.toHaveBeenCalled();
    fireEvent.click(tabButton('Teams 3'));
    expect(window.location.search).toBe('?utm=x&tab=teams');
  });

  it('comes back on the tab its address names after Back, though its first render was People', () => {
    // On Teams, open a team, then Back: the router restores the page it had (People at first) at `?tab=teams`.
    const { unmount } = renderPage();
    fireEvent.click(tabButton('Teams 3'));
    unmount();
    navigate('/teams/t1');
    historyTo(TEAMS_URL);
    renderPage();
    expect(tabButton('Teams 3')).toHaveAttribute('aria-pressed', 'true');
    expect(resultLine()).toHaveTextContent('3 teams');
  });

  it('follows Back and Forward while it stays open', () => {
    renderPage();
    historyTo(TEAMS_URL);
    expect(resultLine()).toHaveTextContent('3 teams');
    historyTo('/events/contributors');
    expect(tabButton('People 5')).toHaveAttribute('aria-pressed', 'true');
    expect(resultLine()).toHaveTextContent('5 people');
  });

  it('opens People for a link to the bare page while Teams is on show (the navbar link)', () => {
    renderPage();
    fireEvent.click(tabButton('Teams 3'));
    expect(resultLine()).toHaveTextContent('3 teams');
    navigate('/events/contributors');
    expect(tabButton('People 5')).toHaveAttribute('aria-pressed', 'true');
    expect(resultLine()).toHaveTextContent('5 people');
    expect(analytics.onEventsContributorsTabChanged).toHaveBeenCalledTimes(1);
  });

  it('switches from the phone menu ("Show:")', async () => {
    renderPage();
    expect(screen.getByText('Show:')).toBeInTheDocument();
    fireEvent.click(within(screen.getByText('Show:').parentElement as HTMLElement).getByRole('button'));
    const teams = await screen.findByRole('menuitem', { name: 'Teams' });
    fireEvent.click(teams);
    expect(window.location.search).toBe('?tab=teams');
    expect(resultLine()).toHaveTextContent('3 teams');
  });

  it('uses the search placeholder of the tab', () => {
    renderPage();
    expect(within(rail()).getByPlaceholderText('Name, team or city')).toBeInTheDocument();
    fireEvent.click(tabButton('Teams 3'));
    expect(within(rail()).getByPlaceholderText('Team or city')).toBeInTheDocument();
  });
});

describe('the rail', () => {
  it("counts each option over the tab's whole list and hides those with none", () => {
    renderPage();
    expect(options('Contributed as')).toEqual([
      ['Hosts', 2],
      ['Speakers', 3],
      ['Sponsors', 2],
    ]);
    expect(options('Focus area')).toEqual([
      ['Digital Human Rights', 2],
      ['Economies & Governance', 1],
      ['AI & Robotics', 1],
      ['Neurotech', 1],
    ]);
    expect(options('Region')).toEqual([
      ['Europe', 3],
      ['North America', 2],
      ['Asia-Pacific', 1],
    ]);
    expect(within(rail()).queryByRole('checkbox', { name: 'Latin America' })).not.toBeInTheDocument();
    expect(within(rail()).queryByRole('checkbox', { name: 'Africa & Middle East' })).not.toBeInTheDocument();
  });

  it("shows the Teams tab's own options", () => {
    renderPage(TEAMS_URL);
    expect(options('Region')).toEqual([
      ['Europe', 2],
      ['North America', 1],
      ['Latin America', 1],
    ]);
    expect(options('Focus area').map(([label]) => label)).toEqual([
      'Digital Human Rights',
      'Economies & Governance',
      'Neurotech',
    ]);
  });

  it('keeps a ticked option that the other tab has none of, by its name with 0, until it is unticked', () => {
    renderPage();
    check('AI & Robotics');
    check('Asia-Pacific');
    fireEvent.click(tabButton('Teams 3'));
    // Ticked values lead the list, as in every rail.
    expect(options('Focus area')).toEqual([
      ['AI & Robotics', 0],
      ['Digital Human Rights', 1],
      ['Economies & Governance', 2],
      ['Neurotech', 1],
    ]);
    expect(options('Region')).toContainEqual(['Asia-Pacific', 0]);
    expect(within(rail()).getByRole('checkbox', { name: 'AI & Robotics' })).toBeChecked();
    expect(within(rail()).queryByText('FA3')).not.toBeInTheDocument();
    expect(resultLine()).toHaveTextContent('0 teams');

    check('AI & Robotics');
    expect(within(rail()).queryByRole('checkbox', { name: 'AI & Robotics' })).not.toBeInTheDocument();
  });

  it('keeps the counts when a filter narrows the list', () => {
    renderPage();
    check('Hosts');
    expect(resultLine()).toHaveTextContent('2 people');
    expect(options('Region')).toEqual([
      ['Europe', 3],
      ['North America', 2],
      ['Asia-Pacific', 1],
    ]);
  });

  it('narrows by Contributed as, Focus area and Region, and by them together', () => {
    renderPage();
    check('Sponsors');
    expect(cardNames()).toEqual(['Cara Ito', 'Dan Weber']);
    expect(analytics.onEventsContributorsFilterApplied).toHaveBeenLastCalledWith({
      key: 'role',
      count: 1,
      tab: 'people',
    });
    check('Europe');
    expect(cardNames()).toEqual(['Dan Weber']);
    expect(analytics.onEventsContributorsFilterApplied).toHaveBeenLastCalledWith({
      key: 'region',
      count: 1,
      tab: 'people',
    });
    check('Neurotech');
    expect(cardNames()).toEqual(['Dan Weber']);
    check('Sponsors');
    expect(cardNames()).toEqual(['Dan Weber']);
    expect(resultLine()).toHaveTextContent('1 person');
  });

  it('narrows Teams by focus area (AC3)', () => {
    renderPage(TEAMS_URL);
    check('Economies & Governance');
    expect(cardNames()).toEqual(['Protocol Labs', 'Filecoin Foundation']);
    expect(analytics.onEventsContributorsFilterApplied).toHaveBeenLastCalledWith({
      key: 'focus',
      count: 1,
      tab: 'teams',
    });
  });

  it('searches name, role, team and city, and never sends the text', async () => {
    jest.useFakeTimers({ doNotFake: ['queueMicrotask'] });
    try {
      renderPage();
      fireEvent.change(within(rail()).getByPlaceholderText('Name, team or city'), { target: { value: 'filecoin' } });
      await act(async () => {
        jest.advanceTimersByTime(1000);
      });
      expect(cardNames()).toEqual(['Ben Okafor']);
      expect(analytics.onEventsContributorsFilterApplied).toHaveBeenLastCalledWith({
        key: 'search',
        count: 1,
        tab: 'people',
      });
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('a section with no options', () => {
  const SECTIONS = [
    { title: 'Contributed as', none: { hosted: 0, spoke: 0, sponsored: 0 }, pick: 'Sponsors' },
    { title: 'Focus area', none: { focusAreas: [] }, pick: 'Neurotech' },
    { title: 'Region', none: { regions: [] }, pick: 'Europe' },
  ];

  it.each(SECTIONS)('$title is left out, with the search and the other sections staying', ({ title, none }) => {
    render(
      <ContributorsPage
        people={CONTRIBUTOR_PEOPLE.map((person) => ({ ...person, ...none }))}
        teams={CONTRIBUTOR_TEAMS}
        now={CONTRIBUTORS_NOW}
      />,
    );
    expect(within(rail()).queryByText(title)).not.toBeInTheDocument();
    SECTIONS.filter((other) => other.title !== title).forEach((other) =>
      expect(within(rail()).getByText(other.title)).toBeInTheDocument(),
    );
    expect(within(rail()).getByPlaceholderText('Name, team or city')).toBeInTheDocument();
  });

  it.each(SECTIONS)('$title stays while a ticked option has 0', ({ title, none, pick }) => {
    render(
      <ContributorsPage
        people={CONTRIBUTOR_PEOPLE}
        teams={CONTRIBUTOR_TEAMS.map((team) => ({ ...team, ...none }))}
        now={CONTRIBUTORS_NOW}
      />,
    );
    check(pick);
    fireEvent.click(tabButton('Teams 3'));
    expect(options(title)).toEqual([[pick, 0]]);
    check(pick);
    expect(within(rail()).queryByText(title)).not.toBeInTheDocument();
  });
});

describe('clearing', () => {
  const chipsClear = () =>
    within(screen.getByRole('group', { name: 'Applied filters' })).getByRole('button', { name: 'Clear all' });
  const inSheet = async (index: number) => {
    fireEvent.click(screen.getByRole('button', { name: /^Filters/ }));
    const sheet = await screen.findByRole('dialog');
    return within(sheet).getAllByRole('button', { name: /^Clear (all|filters)$/i })[index];
  };

  it.each([
    ['the chip row', async () => chipsClear()],
    ["the rail's Clear All", async () => within(rail()).getByRole('button', { name: 'Clear All' })],
    ["the rail's Clear filters", async () => within(rail()).getByRole('button', { name: 'Clear filters' })],
    ["the phone sheet's Clear All", () => inSheet(0)],
    ["the phone sheet's footer", () => inSheet(2)],
    ['the empty state', async () => within(screen.getByRole('main')).getByRole('button', { name: 'Clear filters' })],
  ])('records each set filter as emptied, once, from %s', async (_, control) => {
    jest.useFakeTimers({ doNotFake: ['queueMicrotask'] });
    try {
      renderPage();
      check('Hosts');
      check('Asia-Pacific');
      fireEvent.change(within(rail()).getByPlaceholderText('Name, team or city'), { target: { value: 'zzz' } });
      await act(async () => {
        jest.advanceTimersByTime(1000);
      });
      const button = await control();
      analytics.onEventsContributorsFilterApplied.mockClear();
      fireEvent.click(button);
      await act(async () => {
        jest.advanceTimersByTime(1000);
      });
      expect(analytics.onEventsContributorsFilterApplied.mock.calls).toEqual([
        [{ key: 'search', count: 0, tab: 'people' }],
        [{ key: 'role', count: 0, tab: 'people' }],
        [{ key: 'region', count: 0, tab: 'people' }],
      ]);
      expect(useContributorsFilterStore.getState().params.toString()).toBe('');
    } finally {
      jest.useRealTimers();
    }
  });

  it('records nothing with no filter set', () => {
    renderPage();
    fireEvent.click(within(rail()).getByRole('button', { name: 'Clear All' }));
    expect(analytics.onEventsContributorsFilterApplied).not.toHaveBeenCalled();
  });
});

describe('chips', () => {
  it('shows each applied value (focus by its name), removes one, and clears all', async () => {
    renderPage();
    check('Hosts');
    check('Neurotech');
    const chips = screen.getByRole('group', { name: 'Applied filters' });
    expect(within(chips).getByRole('button', { name: 'Remove filter Hosts' })).toBeInTheDocument();
    expect(within(chips).getByRole('button', { name: 'Remove filter Neurotech' })).toBeInTheDocument();
    expect(cardNames()).toEqual(['Dan Weber']);

    fireEvent.click(within(chips).getByRole('button', { name: 'Remove filter Neurotech' }));
    expect(analytics.onEventsContributorsFilterApplied).toHaveBeenLastCalledWith({
      key: 'focus',
      count: 0,
      tab: 'people',
    });
    expect(cardNames()).toEqual(['Ada Lovelace', 'Dan Weber']);

    fireEvent.click(
      within(screen.getByRole('group', { name: 'Applied filters' })).getByRole('button', { name: 'Clear all' }),
    );
    // The row fades out with its chips (LAB-3648): still there right after the press, then it leaves the page.
    expect(screen.getByRole('group', { name: 'Applied filters' })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('group', { name: 'Applied filters' })).not.toBeInTheDocument());
    expect(resultLine()).toHaveTextContent('5 people');
  });

  // With no exit, the row goes within a promise tick; with one, it is still on screen after that tick.
  it.each([
    ['reduced motion: the row goes at once', true],
    ['otherwise the row stays for its exit', false],
  ])('after the last chip is removed, %s', async (_, reduced) => {
    mockReducedMotion = reduced;
    renderPage();
    check('Hosts');
    // jsdom computes no opacity, so a fade would have nothing to start from and end at once; a browser computes 1.
    screen.getByRole('group', { name: 'Applied filters' }).style.opacity = '1';
    fireEvent.click(screen.getByRole('button', { name: 'Remove filter Hosts' }));
    await act(async () => {});
    const row = screen.queryByRole('group', { name: 'Applied filters' });
    if (reduced) expect(row).not.toBeInTheDocument();
    else expect(row).toBeInTheDocument();
  });

  it('shows no chips with no filters', () => {
    renderPage();
    expect(screen.queryByRole('group', { name: 'Applied filters' })).not.toBeInTheDocument();
  });
});

describe('the empty state (AC4)', () => {
  it.each([
    ['people', 'No people match.'],
    ['teams', 'No teams match.'],
  ] as const)('%s says nothing matches, and Clear filters brings everyone back', (tab, text) => {
    renderPage(tab === 'teams' ? TEAMS_URL : undefined);
    check('Hosts');
    check(tab === 'people' ? 'Asia-Pacific' : 'Latin America');
    expect(screen.getByText(text, { exact: false })).toHaveTextContent(`${text} Clear filters`);
    expect(resultLine()).toHaveTextContent(tab === 'people' ? '0 people' : '0 teams');
    fireEvent.click(within(screen.getByRole('main')).getByRole('button', { name: 'Clear filters' }));
    expect(resultLine()).toHaveTextContent(tab === 'people' ? '5 people' : '3 teams');
  });
});

describe('the store', () => {
  it('starts each visit unfiltered: leaving the page clears it', () => {
    const { unmount } = renderPage();
    check('Hosts');
    expect(resultLine()).toHaveTextContent('2 people');
    unmount();
    expect(useContributorsFilterStore.getState().params.toString()).toBe('');

    renderPage();
    expect(resultLine()).toHaveTextContent('5 people');
    expect(within(rail()).getByRole('checkbox', { name: 'Hosts' })).not.toBeChecked();
  });
});

describe('cards', () => {
  it('links people to their profile and sends the card click', () => {
    renderPage();
    const ada = screen.getByRole('link', { name: /Ada Lovelace/ });
    expect(ada).toHaveAttribute('href', '/members/p1');
    fireEvent.click(ada);
    expect(analytics.onEventsContributorsCardClicked).toHaveBeenCalledWith({ tab: 'people' });
  });

  it('links teams to their profile', () => {
    renderPage(TEAMS_URL);
    const molecule = screen.getByRole('link', { name: /Molecule/ });
    expect(molecule).toHaveAttribute('href', '/teams/t3');
    fireEvent.click(molecule);
    expect(analytics.onEventsContributorsCardClicked).toHaveBeenCalledWith({ tab: 'teams' });
  });
});

it('renders an all-time response (null windowStart), with a lede that names no period', () => {
  const body = parseContributorsResponse({ ...CONTRIBUTORS_BODY, windowStart: null });
  expect(body.windowStart).toBeNull();

  render(<ContributorsPage people={body.people} teams={body.teams} now={CONTRIBUTORS_NOW} />);
  expect(resultLine()).toHaveTextContent(`${CONTRIBUTOR_PEOPLE.length} people`);
  expect(
    screen.getByText(
      'Teams and people who hosted, spoke at or sponsored an event. Open a profile to see what else they do.',
    ),
  ).toBeInTheDocument();
});
