import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';

import ContentPage from '@/app/projects/(projects-page)/@content/page';
import { getAllProjects } from '@/app/actions/projects.actions';
import ProjectFilter from '@/components/page/projects/project-filter';
import ProjectlistWrapper from '@/components/page/projects/projectlist-wrapper';
import { clearListUrlRequest } from '@/services/filters/listUrlRequest';
import { getTeam } from '@/services/teams.service';
import { EVENTS } from '@/utils/constants';

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: jest.fn(), replace: jest.fn() }),
  usePathname: () => '/projects',
  useSearchParams: () => new URLSearchParams(),
}));
const mockAnalytics = {
  onProjectFilterApplied: jest.fn(),
  onProjectFilterCleared: jest.fn(),
  onSorByClicked: jest.fn(),
};
jest.mock('@/analytics/project.analytics', () => ({ useProjectAnalytics: () => mockAnalytics }));
jest.mock('@/services/projects/hooks/useInfiniteProjectsList', () => ({
  useInfiniteProjectsList: () => ({ data: [], hasNextPage: false, fetchNextPage: jest.fn() }),
}));
jest.mock('@/components/page/projects/FiltersSearch', () => ({ FiltersSearch: () => null }));
jest.mock('@/services/teams.service', () => ({
  searchTeamsByName: jest.fn().mockResolvedValue([]),
  getTeam: jest.fn(),
}));
jest.mock('@/app/actions/projects.actions', () => ({ getAllProjects: jest.fn() }));
jest.mock('@/utils/next-helpers', () => ({
  getCookiesFromHeaders: jest.fn().mockResolvedValue({ isLoggedIn: false }),
}));

const paramsOf = (query: string): Record<string, string> => Object.fromEntries(new URLSearchParams(query));

/** The list and the rail, as the server renders them for this URL. */
const page = (query: string, total = 7, maintainingTeam?: { uid: string; name: string }) => {
  const searchParams = paramsOf(query);
  return (
    <>
      <ProjectFilter searchParams={searchParams} userInfo={{}} filters={{}} />
      <ProjectlistWrapper
        searchParams={searchParams}
        projects={[]}
        totalProjects={total}
        isLoggedIn={false}
        maintainingTeam={maintainingTeam}
      />
    </>
  );
};

const chips = () =>
  screen.queryAllByRole('button', { name: /^Remove filter / }).map((b) => b.getAttribute('aria-label')?.slice(14));
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const pushes = () => mockPush.mock.calls.map(([url]) => paramsOf(url.split('?')[1] ?? ''));
const bar = () => document.querySelector('[data-stuck]') as HTMLElement;

const EVERY_FILTER =
  'teamCollection=startups&memberCollection=founders&searchBy=x&isRecent=true&status=inactive&focusAreas=AI&funding=true&team=t1&tags=DeFi';

describe('Projects applied filters bar', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/projects');
    act(() => clearListUrlRequest());
    jest.clearAllMocks();
    // jsdom has no layout: a wide row, so every chip fits.
    jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1200);
  });

  it('shows the count and a chip per filter, and the rail and the phone button count them', () => {
    render(page('tags=AI,DeFi&teamCollection=startups&sort=Name,desc'));

    expect(within(bar()).getByText('7 projects')).toBeInTheDocument();
    expect(chips()).toEqual(['Teams: Startups', 'AI', 'DeFi']);
    expect(screen.getByRole('button', { name: /^Filters/ })).toHaveTextContent('Filters (3)');
    expect(within(document.querySelector('.header') as HTMLElement).getByText('3')).toBeInTheDocument();
  });

  it('holds two quick presses, each one push, and changes the chips before the list arrives', () => {
    const view = render(page('tags=AI,DeFi,Web3&viewType=List View'));

    const [ai, defi] = ['Remove filter AI', 'Remove filter DeFi'].map((name) => screen.getByRole('button', { name }));
    act(() => {
      ai.click();
      defi.click();
    });

    expect(pushes()).toEqual([
      { tags: 'DeFi,Web3', viewType: 'List View' },
      { tags: 'Web3', viewType: 'List View' },
    ]);
    expect(chips()).toEqual(['Web3']);
    expect(within(bar()).getByText('7 projects')).toHaveClass('stale');

    view.rerender(page('tags=Web3&viewType=List View', 1));
    expect(within(bar()).getByText('1 project')).not.toHaveClass('stale');
    expect(mockPush).toHaveBeenCalledTimes(2);
    expect(mockAnalytics.onProjectFilterApplied).toHaveBeenLastCalledWith(null, { removedFilter: 'tags:DeFi' });
  });

  it.each([
    ['the bar', () => press('Clear all')],
    ['the rail', () => press('Clear All')],
    ['the empty result', () => fireEvent.click(screen.getByText('clear all the criteria.'))],
  ])('clears every filter from %s, keeping the sort and the view', (_name, clear) => {
    render(page(`${EVERY_FILTER}&sort=Name,desc&viewType=List View`, 0));

    clear();

    expect(pushes()).toEqual([{ sort: 'Name,desc', viewType: 'List View' }]);
    expect(chips()).toEqual([]);
    expect(mockAnalytics.onProjectFilterCleared).toHaveBeenCalledTimes(1);
  });

  it('asks for nothing when there is nothing to clear', () => {
    render(page('sort=Name,desc', 0));
    fireEvent.click(screen.getByText('clear all the criteria.'));
    expect(mockPush).not.toHaveBeenCalled();
    expect(mockAnalytics.onProjectFilterCleared).not.toHaveBeenCalled();
  });

  it('names the maintaining team, and never shows a uid or another team’s name', () => {
    const team = { uid: 't1', name: 'Protocol Labs' };
    const view = render(page('team=t1', 7, team));
    expect(chips()).toEqual(['Maintained by Protocol Labs']);

    view.rerender(page('team=t2', 7, team));
    expect(chips()).toEqual(['Maintained by one team']);
  });

  it('moves the focus to the list after the last chip', () => {
    render(page('tags=AI'));
    screen.getByRole('button', { name: 'Remove filter AI' }).focus();
    press('Remove filter AI');
    expect(screen.getByRole('group', { name: 'Projects list' })).toHaveFocus();
  });

  it('shows the filters of the list again after Back', () => {
    render(page('tags=AI,DeFi'));
    press('Remove filter AI');
    act(() => void window.dispatchEvent(new PopStateEvent('popstate')));
    expect(chips()).toEqual(['AI', 'DeFi']);
    expect(within(bar()).getByText('7 projects')).not.toHaveClass('stale');
  });

  it('opens the filter sheet and sorts from the phone bar', () => {
    const onShow = jest.fn();
    document.addEventListener(EVENTS.SHOW_PROJECTS_FILTER, onShow);
    render(page('tags=AI'));

    fireEvent.click(screen.getByRole('button', { name: /^Filters/ }));
    expect(onShow.mock.calls[0][0].detail).toBe(true);
    document.removeEventListener(EVENTS.SHOW_PROJECTS_FILTER, onShow);

    press('Default');
    fireEvent.click(screen.getByRole('menuitem', { name: 'Z-A (Descending)' }));
    expect(pushes()).toEqual([{ tags: 'AI', sort: 'Name,desc' }]);
  });
});

describe('the team’s name on the server', () => {
  beforeEach(() => {
    (getAllProjects as jest.Mock).mockResolvedValue({ data: { formattedData: [], totalProjects: 7 } });
  });

  it('goes to the list, and a team that fails leaves the list as it is', async () => {
    const open = async () =>
      render(await ContentPage({ searchParams: Promise.resolve({ team: 't1' }) })).unmount.bind(null);

    (getTeam as jest.Mock).mockResolvedValue({ data: { formatedData: { id: 't1', name: 'Protocol Labs' } } });
    const close = await open();
    expect(chips()).toEqual(['Maintained by Protocol Labs']);
    close();

    (getTeam as jest.Mock).mockRejectedValue(new Error('network'));
    await open();
    expect(chips()).toEqual(['Maintained by one team']);
    expect(within(bar()).getByText('7 projects')).toBeInTheDocument();
  });
});
