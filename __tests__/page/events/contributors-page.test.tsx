import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { ContributorsPage } from '@/components/page/events/contributors/ContributorsPage';
import { CONTRIBUTOR_PEOPLE, CONTRIBUTOR_TEAMS, CONTRIBUTORS_NOW } from '@/services/events/contributors.fixtures';
import { useContributorsFilterStore } from '@/services/events/contributors-filters.store';

/* LAB-3646: the Event contributors page: People | Teams with ?tab=, the rail's filters and counts, chips, the empty
   state, the cards and their analytics. */

const analytics = {
  onEventsContributorsTabChanged: jest.fn(),
  onEventsContributorsFilterApplied: jest.fn(),
  onEventsContributorsCardClicked: jest.fn(),
};
jest.mock('@/analytics/events.analytics', () => ({ useEventsAnalytics: () => analytics }));

const replaceState = jest.spyOn(window.history, 'replaceState');

beforeEach(() => {
  Object.values(analytics).forEach((fn) => fn.mockClear());
  replaceState.mockClear();
  // Next keeps its own state in history (`__NA`); the page must not hand it back with a new URL.
  window.history.pushState({ __NA: true }, '', '/events/contributors');
  replaceState.mockClear();
});

const renderPage = (initialTab: 'people' | 'teams' = 'people') =>
  render(
    <ContributorsPage
      people={CONTRIBUTOR_PEOPLE}
      teams={CONTRIBUTOR_TEAMS}
      initialTab={initialTab}
      now={CONTRIBUTORS_NOW}
    />,
  );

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
    const tabs = screen.getByRole('tablist', { name: 'Contributors' });
    expect(within(tabs).getByRole('tab', { name: 'People 5' })).toHaveAttribute('aria-selected', 'true');
    expect(within(tabs).getByRole('tab', { name: 'Teams 3' })).toHaveAttribute('aria-selected', 'false');
    expect(resultLine()).toHaveTextContent('5 people');
    expect(cardNames()).toEqual(['Ada Lovelace', 'Ben Okafor', 'Cara Ito', 'Dan Weber', 'Eve Martin']);
  });

  it('opens Teams from ?tab=teams with only teams', () => {
    renderPage('teams');
    expect(screen.getByRole('tab', { name: 'Teams 3' })).toHaveAttribute('aria-selected', 'true');
    expect(resultLine()).toHaveTextContent('3 teams');
    expect(cardNames()).toEqual(['Protocol Labs', 'Filecoin Foundation', 'Molecule']);
  });

  it('writes ?tab=teams on Teams and drops it on People, with a null history state', () => {
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: 'Teams 3' }));
    expect(replaceState).toHaveBeenLastCalledWith(null, '', 'http://localhost/events/contributors?tab=teams');
    expect(window.location.search).toBe('?tab=teams');
    expect(analytics.onEventsContributorsTabChanged).toHaveBeenLastCalledWith({ tab: 'teams' });
    expect(cardNames()).toEqual(['Protocol Labs', 'Filecoin Foundation', 'Molecule']);

    fireEvent.click(screen.getByRole('tab', { name: 'People 5' }));
    expect(replaceState).toHaveBeenLastCalledWith(null, '', 'http://localhost/events/contributors');
    expect(window.location.search).toBe('');
    expect(analytics.onEventsContributorsTabChanged).toHaveBeenLastCalledWith({ tab: 'people' });
  });

  it('keeps other params when it writes the tab, and does nothing for the tab already open', () => {
    window.history.pushState({ __NA: true }, '', '/events/contributors?utm=x');
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: 'People 5' }));
    expect(replaceState).not.toHaveBeenCalled();
    expect(analytics.onEventsContributorsTabChanged).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('tab', { name: 'Teams 3' }));
    expect(window.location.search).toBe('?utm=x&tab=teams');
  });

  it('switches from the phone menu ("Show:")', async () => {
    renderPage();
    expect(screen.getByText('Show:')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^People/ }));
    const teams = await screen.findByRole('menuitem', { name: 'Teams' });
    fireEvent.click(teams);
    expect(window.location.search).toBe('?tab=teams');
    expect(resultLine()).toHaveTextContent('3 teams');
  });

  it('uses the search placeholder of the tab', () => {
    renderPage();
    expect(within(rail()).getByPlaceholderText('Name, team or city')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Teams 3' }));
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
    renderPage('teams');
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
    renderPage('teams');
    check('Economies & Governance');
    expect(cardNames()).toEqual(['Protocol Labs', 'Filecoin Foundation']);
    expect(analytics.onEventsContributorsFilterApplied).toHaveBeenLastCalledWith({
      key: 'focus',
      count: 1,
      tab: 'teams',
    });
  });

  it('searches name, role, team and city, and never sends the text', async () => {
    jest.useFakeTimers();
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

describe('chips', () => {
  it('shows each applied value (focus by its name), removes one, and clears all', () => {
    renderPage();
    check('Hosts');
    check('Neurotech');
    const chips = screen.getByLabelText('Applied filters');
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

    fireEvent.click(within(screen.getByLabelText('Applied filters')).getByRole('button', { name: 'Clear all' }));
    expect(screen.queryByLabelText('Applied filters')).not.toBeInTheDocument();
    expect(resultLine()).toHaveTextContent('5 people');
  });

  it('shows no chips with no filters', () => {
    renderPage();
    expect(screen.queryByLabelText('Applied filters')).not.toBeInTheDocument();
  });
});

describe('the empty state (AC4)', () => {
  it.each([
    ['people', 'No people match.'],
    ['teams', 'No teams match.'],
  ] as const)('%s says nothing matches, and Clear filters brings everyone back', (tab, text) => {
    renderPage(tab);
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
    renderPage('teams');
    const molecule = screen.getByRole('link', { name: /Molecule/ });
    expect(molecule).toHaveAttribute('href', '/teams/t3');
    fireEvent.click(molecule);
    expect(analytics.onEventsContributorsCardClicked).toHaveBeenCalledWith({ tab: 'teams' });
  });
});
