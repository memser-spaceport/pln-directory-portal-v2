import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { ReactNode } from 'react';

import { VIEW_TYPE_OPTIONS } from '@/utils/constants';
import MemberInfiniteList from '@/components/page/members/MemberInfiniteList';

jest.mock('@/components/page/members/MembersFilter/MembersMobileFilters', () => ({ MembersMobileFilters: () => null }));
jest.mock('@/components/page/members/member-grid-view', () => () => null);
jest.mock('@/components/page/members/member-list-view', () => () => null);
jest.mock('@/components/core/empty-result', () => () => null);
jest.mock('@/analytics/members.analytics', () => ({ useMemberAnalytics: () => ({}) }));
jest.mock('@/services/members/hooks/useInfiniteMembersList', () => ({
  useInfiniteMembersList: () => ({ data: [{ id: 'a' }, { id: 'b' }], hasNextPage: false, fetchNextPage: jest.fn() }),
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

// LAB-3650 QA D1: the tiles of a slow filter change sit in the cards' own grid, so the swap does not move it.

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
const cardGrid = (container: HTMLElement) =>
  container.querySelector('a[href="/members/a"]')?.parentElement as HTMLElement;

describe('Members grid skeleton (LAB-3650)', () => {
  it('lays its tiles out in the same grid as the member cards, one tile per card of a first page', () => {
    const { container } = renderList();

    expect(tileGrid()).toHaveClass('grid');
    expect(cardGrid(container)).toHaveClass('grid');
    expect(tileGrid().children).toHaveLength(50);
    expect(Array.from(tileGrid().children).every((tile) => tile.classList.contains('skeletonTile'))).toBe(true);
    expect(tileGrid().querySelectorAll('.react-loading-skeleton')).toHaveLength(50);
  });

  it('uses the taller signed-in tiles when the cards show a location row', () => {
    renderList({ isUserLoggedIn: true });
    expect(tileGrid()).toHaveClass('skeletonGridSignedIn');
  });

  it('keeps the signed-out tile height for a signed-out viewer', () => {
    renderList({ isUserLoggedIn: false });
    expect(tileGrid()).not.toHaveClass('skeletonGridSignedIn');
  });

  it('leaves the list view on the default panel skeleton', () => {
    renderList({ viewType: VIEW_TYPE_OPTIONS.LIST });
    expect(slot()).toBeEmptyDOMElement();
  });
});
