import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { ReactNode } from 'react';

import { VIEW_TYPE_OPTIONS } from '@/utils/constants';
import MemberInfiniteList from '@/components/page/members/MemberInfiniteList';

jest.mock('@/components/page/members/MembersFilter/MembersMobileFilters', () => ({
  MembersMobileFilters: () => <div data-testid="mobile-filter-bar" />,
}));
jest.mock('@/components/page/members/member-grid-view', () => () => null);
jest.mock('@/components/page/members/member-list-view', () => () => null);
jest.mock('@/components/core/empty-result', () => () => null);
jest.mock('@/analytics/members.analytics', () => ({ useMemberAnalytics: () => ({}) }));
jest.mock('@/components/page/members/MembersQuickFilters', () => ({ MembersQuickFilters: () => null }));
const mockNextPage = { isFetchingNextPage: false };
jest.mock('@/services/members/hooks/useInfiniteMembersList', () => ({
  useInfiniteMembersList: () => ({
    data: [{ id: 'a' }, { id: 'b' }],
    hasNextPage: true,
    fetchNextPage: jest.fn(),
    isFetchingNextPage: mockNextPage.isFetchingNextPage,
  }),
}));
// Shows the skeleton the list hands over, beside the results (the loader decides when; see members-content-loader).
jest.mock('@/components/page/members/MembersContentLoader', () => ({
  MembersListResults: ({ children, skeleton }: { children: ReactNode; skeleton?: ReactNode }) => (
    <>
      <div data-testid="skeleton-slot">{skeleton}</div>
      {children}
    </>
  ),
}));

// LAB-3650 QA D1, LAB-3658: the tiles of a slow filter change and of the next page are the page's one skeleton, in the
// cards' own grid or list, so the swap does not move it.

const renderList = (props: { viewType?: string; isUserLoggedIn?: boolean } = {}) =>
  render(
    <MemberInfiniteList
      searchParams={props.viewType ? { viewType: props.viewType } : {}}
      members={[{ id: 'a' }, { id: 'b' }]}
      totalItems={2}
      isUserLoggedIn={props.isUserLoggedIn}
    />,
  );

const slot = () => screen.getByTestId('skeleton-slot');
const tileGrid = () => slot().firstElementChild as HTMLElement;
const tiles = (root: Element, kind: string) => root.querySelectorAll(`[data-skeleton-tile="${kind}"]`);
const cardGrid = (container: HTMLElement) =>
  container.querySelector('a[href="/members/a"]')?.parentElement as HTMLElement;

describe('Members skeleton slots (LAB-3650, LAB-3658)', () => {
  beforeEach(() => {
    mockNextPage.isFetchingNextPage = false;
  });

  it('lays its tiles out in the same grid as the member cards, one card-shaped tile per card of a first page', () => {
    const { container } = renderList();

    expect(tileGrid()).toHaveAttribute('data-skeleton', 'members-results');
    expect(tileGrid()).toHaveClass('grid');
    expect(cardGrid(container)).toHaveClass('grid');
    expect(tileGrid().children).toHaveLength(50);
    expect(tiles(tileGrid(), 'member-grid')).toHaveLength(50);
    // One sweep per card.
    expect(tileGrid().querySelectorAll('[data-skeleton-sweep]')).toHaveLength(50);
  });

  it('uses the taller signed-in tiles when the cards show a location row', () => {
    renderList({ isUserLoggedIn: true });
    expect(tiles(tileGrid(), 'member-grid')[0]).toHaveClass('signedIn');
  });

  it('keeps the signed-out tile height for a signed-out viewer', () => {
    renderList({ isUserLoggedIn: false });
    expect(tiles(tileGrid(), 'member-grid')[0]).not.toHaveClass('signedIn');
  });

  it('shows list rows in the list view, in the cards’ own list', () => {
    const { container } = renderList({ viewType: VIEW_TYPE_OPTIONS.LIST });
    expect(tileGrid()).toHaveClass('list');
    expect(cardGrid(container)).toHaveClass('list');
    expect(tiles(tileGrid(), 'member-list')).toHaveLength(50);
    expect(tiles(tileGrid(), 'member-grid')).toHaveLength(0);
  });

  it('puts the same tiles below the cards, in their grid, while the next page loads', () => {
    mockNextPage.isFetchingNextPage = true;
    const { container } = renderList();

    const grid = cardGrid(container);
    const nextPage = tiles(grid, 'member-grid');
    expect(nextPage).toHaveLength(6);
    expect(nextPage[0].parentElement).toBe(grid);
    expect(nextPage[0].outerHTML).toBe(tiles(tileGrid(), 'member-grid')[0].outerHTML);
  });

  it('puts list rows below the cards in the list view', () => {
    mockNextPage.isFetchingNextPage = true;
    const { container } = renderList({ viewType: VIEW_TYPE_OPTIONS.LIST });
    expect(tiles(cardGrid(container), 'member-list')).toHaveLength(6);
  });
});

// LAB-3658: the phone filter bar is browser-only (LAB-2888). Its skeleton holds the bar's box in the server HTML, so
// the cards do not move down when the bar appears.
describe('Members phone filter bar placeholder (LAB-3658)', () => {
  // The Node build, which the server runs; jsdom would resolve the browser build, which needs MessageChannel.
  const { renderToString } = require('react-dom/server.node');
  const ui = <MemberInfiniteList searchParams={{}} members={[{ id: 'a' }]} totalItems={1} />;

  it('is the bar skeleton, in the bar’s own box, in the server HTML', () => {
    document.body.innerHTML = renderToString(ui);
    const placeholder = document.querySelector('[data-skeleton="mobile-filter-bar"]');
    expect(placeholder).toHaveClass('root');
    expect(placeholder).toHaveAttribute('aria-hidden', 'true');
    expect(document.querySelector('[data-testid="mobile-filter-bar"]')).toBeNull();
  });

  it('is the bar once mounted', () => {
    const { container } = render(ui);
    expect(screen.getByTestId('mobile-filter-bar')).toBeInTheDocument();
    expect(container.querySelector('[data-skeleton="mobile-filter-bar"]')).toBeNull();
  });
});
