import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import { ReactElement } from 'react';

import MembersLoading from '@/app/members/(members-page)/@content/loading';
import MembersFiltersLoading from '@/app/members/(members-page)/@filters/loading';
import TeamsLoading from '@/app/teams/(teams-page)/@content/loading';
import TeamsFiltersLoading from '@/app/teams/(teams-page)/@filters/loading';
import ProjectsLoading from '@/app/projects/(projects-page)/@content/loading';
import ProjectsFiltersLoading from '@/app/projects/(projects-page)/@filters/loading';
import TeamsFiltersContent from '@/app/teams/(teams-page)/@filters/FiltersContent';
import { TeamList } from '@/components/page/teams/TeamList/TeamList';
import { VIEW_TYPE_OPTIONS } from '@/utils/constants';
import type { ITeamsSearchParams } from '@/types/teams.types';

const noParams = {} as ITeamsSearchParams;

const mockSearch = { value: '' };
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), refresh: jest.fn(), replace: jest.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(mockSearch.value),
}));
const mockCookies = { isLoggedIn: false };
jest.mock('@/utils/next-helpers', () => ({ getCookiesFromHeaders: async () => mockCookies }));
jest.mock('@/app/teams/(teams-page)/hooks/useGetTeamsFilterValues', () => ({
  useTeamsFilters: () => ({ filterValues: undefined, isLoading: true, isError: false }),
}));
jest.mock('@/components/page/teams/TeamsFilterWrapper', () => ({ TeamsFilterWrapper: () => null }));
jest.mock('@/components/page/teams/TeamList/components/TeamGridView', () => ({
  TeamGridView: ({ team }: { team: { name: string } }) => <div>{team.name}</div>,
}));
jest.mock('@/components/page/teams/TeamList/components/TeamsMobileFilters', () => ({ TeamsMobileFilters: () => null }));
jest.mock('@/components/page/teams/TeamsScopeTabs', () => ({ TeamsScopeTabs: () => null }));
jest.mock('@/components/page/teams/TeamsSearch', () => ({ TeamsSearch: () => null }));
jest.mock('@/components/page/teams/TeamsQuickFilters', () => ({ TeamsQuickFilters: () => null }));
jest.mock('@/components/page/DirectoryCollections/hooks/useCanSeeDirectoryCollections', () => ({
  useCanSeeDirectoryCollections: () => false,
}));
jest.mock('@/analytics/teams.analytics', () => ({ useTeamAnalytics: () => new Proxy({}, { get: () => jest.fn() }) }));

// LAB-3658: one page-shaped skeleton per page, in the three places it shows: the route's loading.tsx, the slow filter
// change (FilterResults, see the page loading tests) and the next page on scroll.

const tiles = (root: ParentNode, kind: string) => Array.from(root.querySelectorAll(`[data-skeleton-tile="${kind}"]`));
const results = (root: ParentNode, page: string) =>
  root.querySelector(`[data-skeleton="${page}-page"] [data-skeleton="${page}-results"]`) as HTMLElement;
const sectionHeights = (root: ParentNode) =>
  Array.from(root.querySelectorAll<HTMLElement>('[data-skeleton="filter-rail"] .root[style]')).map(
    (section) => section.style.height,
  );

describe('page skeletons (LAB-3658)', () => {
  beforeEach(() => {
    mockSearch.value = '';
    mockCookies.isLoggedIn = false;
  });

  it('Members first load: the toolbar, the phone title and filter bar, and a first page of member cards in their grid', async () => {
    const { container } = render((await MembersLoading()) as ReactElement);

    const grid = results(container, 'members');
    expect(grid).toHaveClass('grid');
    expect(tiles(grid, 'member-grid')).toHaveLength(50);
    expect(container.querySelector('.members__right__toolbar')).toBeInTheDocument();
    expect(container.querySelector('.header')).toBeInTheDocument();
    // The phone filter bar's own box (MobileFilterWrapper's root), as the bar's placeholder in the server HTML.
    expect(container.querySelector('[data-skeleton="mobile-filter-bar"]')).toHaveClass('root');
    expect(container.querySelector('[data-skeleton="mobile-filter-bar"] > .header')).toBeInTheDocument();
    expect(tiles(grid, 'member-grid')[0]).not.toHaveClass('signedIn');
  });

  // LAB-3668 gave the bar's bones optional widths for Event contributors; Members keeps Filters, "Sort by:" and its menu.
  it('Members phone filter bar: Filters, "Sort by:" and the sort menu at their widths', async () => {
    const { container } = render((await MembersLoading()) as ReactElement);
    const bar = container.querySelector('[data-skeleton="mobile-filter-bar"]') as HTMLElement;
    expect(Array.from(bar.querySelectorAll<HTMLElement>('.bone')).map((bone) => bone.style.width)).toEqual([
      '74px',
      '50px',
      '81px',
    ]);
  });

  it('Members first load signed in: the taller tiles of cards with a location row', async () => {
    mockCookies.isLoggedIn = true;
    const { container } = render((await MembersLoading()) as ReactElement);
    expect(tiles(results(container, 'members'), 'member-grid')[0]).toHaveClass('signedIn');
  });

  it('Members first load of the list view: list rows in the list', async () => {
    mockSearch.value = `viewType=${encodeURIComponent(VIEW_TYPE_OPTIONS.LIST)}`;
    const { container } = render((await MembersLoading()) as ReactElement);

    const list = results(container, 'members');
    expect(list).toHaveClass('list');
    expect(tiles(list, 'member-list')).toHaveLength(50);
    expect(tiles(list, 'member-grid')).toHaveLength(0);
  });

  it('Teams first load: a first page of team cards in their grid', () => {
    const { container } = render(<TeamsLoading />);

    const grid = results(container, 'teams');
    expect(grid).toHaveClass('grid');
    expect(tiles(grid, 'team')).toHaveLength(50);
    expect(container.querySelector('.team__right__toolbar')).toBeInTheDocument();
  });

  it('Projects first load: grid cards, or list rows when the URL asks for the list', () => {
    const grid = render(<ProjectsLoading />);
    expect(results(grid.container, 'projects')).toHaveClass('grid');
    expect(tiles(grid.container, 'project-grid')).toHaveLength(50);
    expect(grid.container.querySelector('.project__cn__toolbar')).toBeInTheDocument();
    grid.unmount();

    mockSearch.value = `viewType=${encodeURIComponent(VIEW_TYPE_OPTIONS.LIST)}`;
    const list = render(<ProjectsLoading />);
    expect(results(list.container, 'projects')).toHaveClass('list');
    expect(tiles(list.container, 'project-list')).toHaveLength(50);
    list.unmount();

    // A viewType that is not an option loads as the grid, as the page shows it (design review N4).
    mockSearch.value = 'viewType=list';
    const { container } = render(<ProjectsLoading />);
    expect(results(container, 'projects')).toHaveClass('grid');
    expect(tiles(container, 'project-grid')).toHaveLength(50);
  });

  it('every card tile carries one sweep, and every bone outside a card its own', async () => {
    for (const ui of [
      (await MembersLoading()) as ReactElement,
      <TeamsLoading key="t" />,
      <ProjectsLoading key="p" />,
    ]) {
      const { container, unmount } = render(ui);
      const cards = Array.from(container.querySelectorAll('[data-skeleton-tile]'));
      expect(cards.length).toBeGreaterThan(0);
      for (const card of cards) {
        expect(card.querySelectorAll('[data-skeleton-sweep]')).toHaveLength(1);
        expect(card.lastElementChild).toHaveAttribute('data-skeleton-sweep');
      }
      const outside = Array.from(container.querySelectorAll('.bone')).filter(
        (bone) => !bone.closest('[data-skeleton-tile]'),
      );
      expect(outside.length).toBeGreaterThan(0);
      for (const bone of outside) expect(bone.querySelector('[data-skeleton-sweep]')).toBeInTheDocument();
      unmount();
    }
  });

  it('the filter rails: the real sections at their real heights, one sweep across the rail', () => {
    const members = render(<MembersFiltersLoading />);
    expect(sectionHeights(members.container)).toEqual(['343px', '279px', '503px']);
    expect(members.container.querySelectorAll('[data-skeleton-sweep]')).toHaveLength(1);
    members.unmount();

    const teams = render(<TeamsFiltersLoading />);
    expect(sectionHeights(teams.container)).toEqual(['363px', '347px', '311px', '275px', '419px']);
    teams.unmount();

    // Projects' rail is flat: its controls sit where the real ones do, in the panel's body.
    const projects = render(<ProjectsFiltersLoading />);
    const rail = projects.container.querySelector('[data-skeleton="filter-rail"]') as HTMLElement;
    expect(rail.querySelector('.body.rail, .body .rail')).toBeInTheDocument();
    expect(rail.querySelectorAll('.bone').length).toBeGreaterThan(30);
  });

  it('Teams filters, before the client has the filter values: the same rail skeleton', () => {
    const { container } = render(<TeamsFiltersContent searchParams={noParams} userInfo={undefined} />);
    expect(sectionHeights(container)).toEqual(['363px', '347px', '311px', '275px', '419px']);
  });

  it('Teams next page: the same tiles below the cards, in their grid', () => {
    const teams = [
      { id: 't1', name: 'Alpha' },
      { id: 't2', name: 'Beta' },
    ] as never[];
    const { container, getByText } = render(
      <TeamList
        teams={teams}
        totalTeams={2}
        hasNextPage
        fetchNextPage={jest.fn()}
        isFetchingNextPage
        searchParams={noParams}
        emptyState={null}
      />,
    );
    const grid = getByText('Alpha').closest('.grid') as HTMLElement;
    const nextPage = tiles(grid, 'team');
    expect(nextPage).toHaveLength(6);
    expect(nextPage[0].parentElement).toBe(grid);

    const first = render(<TeamsLoading />);
    expect(nextPage[0].outerHTML).toBe(tiles(first.container, 'team')[0].outerHTML);
  });
});
