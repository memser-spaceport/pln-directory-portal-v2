/**
 * LAB-3653: Projects renders its list on the server from the URL, so a filter change is a `router.push`. The push is
 * the request: from it until the server's list for those params arrives, the old projects stay, dimmed, and the
 * results-only skeleton (in the grid or the list rows) shows 400 ms after the push. Grid ⇄ List answers at once and
 * cross-fades: the old layout fades out on top of the new one.
 */
import '@testing-library/jest-dom';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';

import { EVENTS, VIEW_TYPE_OPTIONS } from '@/utils/constants';
import { clearListUrlRequest, requestListUrl, useListUrlRequest } from '@/services/filters/listUrlRequest';
import useUpdateQueryParams from '@/hooks/useUpdateQueryParams';
import { toProjectsListKey } from '@/components/page/projects/useProjectsListLoad';

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: jest.fn(), replace: jest.fn() }),
  usePathname: () => '/projects',
  useSearchParams: () => new URLSearchParams(),
}));
const mockNextPage = { isFetchingNextPage: false };
jest.mock('@/services/projects/hooks/useInfiniteProjectsList', () => ({
  useInfiniteProjectsList: (_: unknown, { initialData }: { initialData: { items: unknown[] } }) => ({
    data: initialData.items,
    hasNextPage: mockNextPage.isFetchingNextPage,
    fetchNextPage: jest.fn(),
    isFetchingNextPage: mockNextPage.isFetchingNextPage,
  }),
}));
jest.mock('@/analytics/project.analytics', () => ({
  useProjectAnalytics: () => new Proxy({}, { get: () => jest.fn() }),
}));
jest.mock('@/components/page/projects/project-grid-view', () => ({
  __esModule: true,
  default: ({ project }: { project: { name: string } }) => <div data-view="grid">{project.name}</div>,
}));
jest.mock('@/components/page/projects/project-list-view', () => ({
  __esModule: true,
  default: ({ project }: { project: { name: string } }) => <div data-view="list">{project.name}</div>,
}));
jest.mock('@/components/page/projects/project-add-card', () => ({ __esModule: true, default: () => null }));

import ProjectlistWrapper from '@/components/page/projects/projectlist-wrapper';
import ProjectsToolbar from '@/components/page/projects/project-toolbar';

type Params = Record<string, string>;
const LIST = VIEW_TYPE_OPTIONS.LIST;
/** The query string of a push to the List view, plus any filters. */
const listView = (extra = '') => new URLSearchParams(`viewType=${LIST}${extra}`).toString();
const projects = (...names: string[]) => names.map((name) => ({ id: name, name }));

const ui = (searchParams: Params, names: string[], empty = false) => (
  <ProjectlistWrapper
    searchParams={searchParams}
    projects={projects(...names)}
    totalProjects={names.length}
    userInfo={undefined}
    isLoggedIn={false}
    emptyState={empty && <p>No projects match</p>}
  />
);

const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));
const push = (search: string) => act(() => requestListUrl('/projects', search));
const isDimmed = (name: string) => screen.getAllByText(name)[0].closest('[data-loading="dimmed"]') !== null;
const gridSkeleton = () => screen.queryByTestId('projects-grid-skeleton');
const listSkeleton = () => screen.queryByTestId('projects-list-skeleton');
const leaving = () => screen.queryByTestId('projects-leaving-view');

let reducedMotion = false;
const realMatchMedia = window.matchMedia;

describe('Projects filter loading (LAB-3653)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    reducedMotion = false;
    window.matchMedia = ((query: string) => ({
      matches: query.includes('prefers-reduced-motion') && reducedMotion,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
    act(() => clearListUrlRequest());
    mockPush.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
    window.matchMedia = realMatchMedia;
  });

  it('records every list push as the request, with the page it was pushed for', () => {
    window.history.replaceState(null, '', '/projects?sort=Name,asc');
    const { result } = renderHook(() => useUpdateQueryParams());

    act(() => result.current.updateQueryParams('tags', 'AI', { sort: 'Name,asc' }));
    expect(mockPush).toHaveBeenCalledWith('/projects?sort=Name%2Casc&tags=AI');
    expect(useListUrlRequest.getState().request).toEqual({ pathname: '/projects', search: 'sort=Name%2Casc&tags=AI' });
    window.history.replaceState(null, '', '/');
  });

  it('keys the list by its filters in any order, without the view', () => {
    expect(toProjectsListKey({ tags: 'AI', funding: 'true', viewType: LIST })).toBe(
      toProjectsListKey(new URLSearchParams('viewType=Grid+View&funding=true&tags=AI')),
    );
    expect(toProjectsListKey({ tags: 'AI', viewType: LIST }, { withView: true })).toBe('tags=AI&viewType=List+View');
    expect(toProjectsListKey({ tags: '', searchBy: undefined } as never)).toBe('');
  });

  // LAB-3651 review: a link clicked while a push loads (the navbar's Projects) makes Next drop the push.
  it('forgets a push when a render for another URL arrives, even the URL already on screen', () => {
    const view = render(ui({}, ['Alpha', 'Beta']));
    push('tags=AI');
    expect(isDimmed('Alpha')).toBe(true);

    view.rerender(ui({}, ['Alpha', 'Beta'])); // the navbar's /projects rendered, not tags=AI

    expect(useListUrlRequest.getState().request).toBeNull();
    expect(isDimmed('Alpha')).toBe(false);
    wait(1000);
    expect(gridSkeleton()).not.toBeInTheDocument();
  });

  it('forgets a push when a link to other filters lands before it', () => {
    const view = render(ui({ tags: 'AI' }, ['Alpha']));
    push('tags=AI%7CDeSci');

    view.rerender(ui({ funding: 'true' }, ['Beta']));

    expect(useListUrlRequest.getState().request).toBeNull();
    expect(isDimmed('Beta')).toBe(false);
  });

  it('keeps a push while client re-renders pass the same server params', () => {
    const params = {};
    const view = render(ui(params, ['Alpha']));
    push('tags=AI');

    view.rerender(ui(params, ['Alpha']));

    expect(useListUrlRequest.getState().request).toEqual({ pathname: '/projects', search: 'tags=AI' });
    expect(isDimmed('Alpha')).toBe(true);
  });

  it('dims the old projects from the push until the list for it arrives; no skeleton within 400 ms', () => {
    const view = render(ui({}, ['Alpha', 'Beta']));
    expect(isDimmed('Alpha')).toBe(false);

    push('tags=AI');
    expect(isDimmed('Alpha')).toBe(true);
    wait(399);
    expect(gridSkeleton()).not.toBeInTheDocument();

    view.rerender(ui({ tags: 'AI' }, ['Gamma']));
    expect(isDimmed('Gamma')).toBe(false);
    expect(useListUrlRequest.getState().request).toBeNull();
    wait(1000);
    expect(gridSkeleton()).not.toBeInTheDocument();
  });

  it('shows the grid skeleton 400 ms after the push, in the list’s own grid, until the list arrives', () => {
    const view = render(ui({}, ['Alpha']));

    push('tags=AI');
    wait(399);
    expect(gridSkeleton()).not.toBeInTheDocument();
    wait(1);
    expect(gridSkeleton()).toBeInTheDocument();
    // The tiles sit in a grid with the cards' own layout class, card-shaped (the page's one skeleton, LAB-3658).
    const cards = screen.getByText('Alpha').closest('.project-list__grid') as HTMLElement;
    expect(cards).toHaveClass('grid');
    expect(gridSkeleton()).toHaveClass('grid');
    expect(gridSkeleton()).toHaveAttribute('data-skeleton', 'projects-results');
    expect(gridSkeleton()?.firstElementChild).toHaveAttribute('data-skeleton-tile', 'project-grid');

    view.rerender(ui({ tags: 'AI' }, ['Gamma']));
    expect(screen.getByText('Gamma')).toBeVisible();
  });

  // LAB-3658: the next page loads under the page's one skeleton, in the cards' grid or list.
  it('puts the skeleton’s tiles below the cards while the next page loads, grid or list', () => {
    mockNextPage.isFetchingNextPage = true;
    try {
      const grid = render(ui({}, ['Alpha']));
      const cards = screen.getByText('Alpha').closest('.project-list__grid') as HTMLElement;
      const nextPage = cards.querySelectorAll('[data-skeleton-tile="project-grid"]');
      expect(nextPage).toHaveLength(6);
      expect(nextPage[0].parentElement).toBe(cards);
      grid.unmount();

      render(ui({ viewType: LIST }, ['Alpha']));
      const rows = screen.getByText('Alpha').closest('.project-list__list') as HTMLElement;
      expect(rows.querySelectorAll('[data-skeleton-tile="project-list"]')).toHaveLength(6);
    } finally {
      mockNextPage.isFetchingNextPage = false;
    }
  });

  it('shows list rows as the skeleton in the List view', () => {
    render(ui({ viewType: LIST }, ['Alpha']));

    push(listView('&tags=AI'));
    wait(400);
    expect(listSkeleton()).toBeInTheDocument();
    expect(listSkeleton()).toHaveClass('list');
    expect(listSkeleton()?.firstElementChild).toHaveClass('listItem');
    expect(listSkeleton()?.firstElementChild?.firstElementChild).toHaveAttribute('data-skeleton-tile', 'project-list');
    expect(gridSkeleton()).not.toBeInTheDocument();
  });

  // Review of LAB-3658: the List rows keep their 16px inset below 1024px (the rule is pinned in skeleton-styles).
  it('puts every List row, real or skeleton, in the inset row box; grid cards are not', () => {
    mockNextPage.isFetchingNextPage = true;
    try {
      const listUi = render(ui({ viewType: LIST }, ['Alpha']));
      const rows = screen.getByText('Alpha').closest('.project-list__list') as HTMLElement;
      const row = screen.getByText('Alpha').closest('a');
      expect(row).toHaveClass('listItem');
      expect(row?.parentElement).toBe(rows);
      const nextPage = rows.querySelectorAll('[data-skeleton-tile="project-list"]');
      expect(nextPage).toHaveLength(6);
      nextPage.forEach((tile) => {
        expect(tile.parentElement).toHaveClass('listItem');
        expect(tile.parentElement?.parentElement).toBe(rows);
      });
      listUi.unmount();

      render(ui({}, ['Alpha']));
      expect(screen.getByText('Alpha').closest('a')).not.toHaveClass('listItem');
      expect(document.querySelector('[data-skeleton-tile="project-grid"]')?.parentElement).toHaveClass('grid');
    } finally {
      mockNextPage.isFetchingNextPage = false;
    }
  });

  it('times a newer push from itself', () => {
    render(ui({}, ['Alpha']));

    push('tags=AI');
    wait(300);
    push('tags=Web3');
    wait(399);
    expect(gridSkeleton()).not.toBeInTheDocument();
    wait(1);
    expect(gridSkeleton()).toBeInTheDocument();
  });

  it('dims the empty result too', () => {
    render(ui({ tags: 'none' }, [], true));

    push('');
    expect(screen.getByText('No projects match').closest('[data-loading="dimmed"]')).not.toBeNull();
  });

  it('ignores a push for another page, and forgets one from before it mounted', () => {
    const view = render(ui({}, ['Alpha']));
    // Leaving for Members: the projects list stays on screen until that page renders, undimmed.
    act(() => requestListUrl('/members', 'tags=AI'));
    expect(isDimmed('Alpha')).toBe(false);
    view.unmount();

    push('tags=AI');
    render(ui({}, ['Alpha']));
    expect(isDimmed('Alpha')).toBe(false);
    expect(useListUrlRequest.getState().request).toBeNull();
  });

  it('stops dimming on Back, whose render replaces the push', () => {
    render(ui({}, ['Alpha']));

    push('tags=AI');
    expect(isDimmed('Alpha')).toBe(true);
    act(() => void window.dispatchEvent(new PopStateEvent('popstate')));
    expect(isDimmed('Alpha')).toBe(false);
    wait(1000);
    expect(gridSkeleton()).not.toBeInTheDocument();
  });

  describe('Grid ⇄ List', () => {
    it('switches at once on the push, without dimming, and fades the old layout out on top', () => {
      const view = render(ui({}, ['Alpha']));
      const gridCard = screen.getByText('Alpha');
      expect(gridCard).toHaveAttribute('data-view', 'grid');

      push(listView());
      const shown = screen.getAllByText('Alpha').filter((card) => !leaving()?.contains(card));
      expect(shown).toHaveLength(1);
      expect(shown[0]).toHaveAttribute('data-view', 'list');
      expect(isDimmed('Alpha')).toBe(false);
      // The old layout's cards stay mounted while they fade: no second render of the list.
      expect(leaving()).toContainElement(gridCard);
      expect(leaving()).toBeInTheDocument();
      expect(leaving()).toHaveClass('project-list__leaving');
      expect(leaving()).toHaveAttribute('aria-hidden', 'true');
      expect(leaving()).toHaveAttribute('inert');
      expect(leaving()?.querySelector('[data-view="grid"]')).toHaveTextContent('Alpha');

      // A card's own animation ending changes nothing; the layer's own fade ending removes it.
      fireEvent.animationEnd(leaving()?.querySelector('[data-view="grid"]') as HTMLElement);
      expect(leaving()).toBeInTheDocument();
      fireEvent.animationEnd(leaving() as HTMLElement);
      expect(leaving()).not.toBeInTheDocument();

      // The server's render for the new view takes over; the request is done.
      view.rerender(ui({ viewType: LIST }, ['Alpha']));
      expect(useListUrlRequest.getState().request).toBeNull();
      expect(screen.getByText('Alpha')).toHaveAttribute('data-view', 'list');
      expect(leaving()).not.toBeInTheDocument();
    });

    it('fades the old layout out over 150 ms on the page background, and not at all under reduced motion', () => {
      render(ui({}, ['Alpha']));
      const css = [...document.querySelectorAll('style')]
        .map((style) => style.textContent)
        .join('')
        .replace(/\s+/g, ' ');

      expect(css).toMatch(
        /\.project-list__leaving\.jsx-[0-9a-f]+ ?\{[^}]*position: ?absolute;[^}]*background: ?#f1f5f9;[^}]*animation: ?projectsViewFadeOut 150ms ease-out forwards/,
      );
      expect(css).toMatch(/@keyframes projectsViewFadeOut ?\{ ?to ?\{ ?opacity: ?0;? ?\} ?\}/);
      expect(css).toMatch(
        /@media ?\(prefers-reduced-motion: ?reduce\) ?\{ ?\.project-list__leaving\.jsx-[0-9a-f]+ ?\{ ?animation: ?none;? ?\}/,
      );
    });

    it('ends the fade when the browser cancels it (reduced motion switched on mid-fade)', () => {
      render(ui({}, ['Alpha']));
      push(listView());
      act(() => void leaving()?.dispatchEvent(new Event('animationcancel')));
      expect(leaving()).not.toBeInTheDocument();
    });

    it('reduced motion: cuts straight to the new layout', () => {
      reducedMotion = true;
      render(ui({}, ['Alpha']));

      push(listView());
      expect(screen.getByText('Alpha')).toHaveAttribute('data-view', 'list');
      expect(leaving()).not.toBeInTheDocument();
    });

    it('lights the toolbar toggle for the view just picked, before the server renders it', () => {
      window.history.replaceState(null, '', '/projects');
      const { container } = render(<ProjectsToolbar searchParams={{}} totalProjects={1} userInfo={undefined} />);
      const listButton = () => container.querySelector('button.view-option-container__list') as HTMLElement;
      expect(listButton()).toHaveClass('not-selected');

      fireEvent.click(listButton());
      expect(mockPush).toHaveBeenCalledWith(expect.stringContaining('viewType=List+View'));
      expect(listButton()).toHaveClass('selected');
      window.history.replaceState(null, '', '/');
    });
  });

  // Design review N4: `viewType=list` (not an option) gave a blank list; any value but `List View` is the grid.
  it('shows the grid, its skeleton and a lit Grid toggle for a viewType that is not an option', () => {
    render(ui({ viewType: 'list' }, ['Alpha']));
    expect(screen.getByText('Alpha')).toHaveAttribute('data-view', 'grid');

    push('viewType=list&tags=AI');
    wait(400);
    expect(gridSkeleton()).toBeInTheDocument();
    expect(listSkeleton()).not.toBeInTheDocument();

    const { container } = render(
      <ProjectsToolbar searchParams={{ viewType: 'list' }} totalProjects={1} userInfo={undefined} />,
    );
    expect(container.querySelector('button.view-option-container__grid')).toHaveClass('selected');
    expect(container.querySelector('button.view-option-container__list')).toHaveClass('not-selected');
  });

  it('puts the progress bar on for a view or filter push, as before', () => {
    const events: boolean[] = [];
    const onLoader = (event: Event) => events.push((event as CustomEvent<boolean>).detail);
    document.addEventListener(EVENTS.TRIGGER_LOADER, onLoader);
    const { container } = render(<ProjectsToolbar searchParams={{}} totalProjects={1} userInfo={undefined} />);

    fireEvent.click(container.querySelector('button.view-option-container__list') as HTMLElement);
    expect(events).toEqual([true]);
    document.removeEventListener(EVENTS.TRIGGER_LOADER, onLoader);
  });
});
