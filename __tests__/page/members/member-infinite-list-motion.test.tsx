import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

import MemberInfiniteList from '@/components/page/members/MemberInfiniteList';

jest.mock('@/components/page/members/MembersFilter/MembersMobileFilters', () => ({ MembersMobileFilters: () => null }));
jest.mock('@/components/page/members/member-grid-view', () => () => null);
jest.mock('@/components/page/members/member-list-view', () => () => null);
jest.mock('@/components/core/empty-result', () => () => null);
jest.mock('@/analytics/members.analytics', () => ({ useMemberAnalytics: () => ({}) }));
jest.mock('@/components/page/members/MembersQuickFilters', () => ({ MembersQuickFilters: () => null }));

let mockData: { id: string }[] = [];
jest.mock('@/services/members/hooks/useInfiniteMembersList', () => ({
  useInfiniteMembersList: () => ({ data: mockData, hasNextPage: true, fetchNextPage: jest.fn() }),
}));

// LAB-3650: cards from the next page fade in (the `appended` class); the cards a list first shows never do.

const members = (...ids: string[]) => ids.map((id) => ({ id }));
const appended = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('a[href^="/members/"]'))
    .filter((card) => card.classList.contains('appended'))
    .map((card) => card.getAttribute('href'));

const ui = (list: { id: string }[]) => <MemberInfiniteList searchParams={{}} members={list} totalItems={100} />;

describe('MemberInfiniteList card entrances (LAB-3650)', () => {
  it('gives no card an entrance on the first load', () => {
    const first = members('a', 'b');
    mockData = first;
    const { container } = render(ui(first));

    expect(container.querySelectorAll('a[href^="/members/"]')).toHaveLength(2);
    expect(appended(container)).toEqual([]);
  });

  it('fades in only the cards the next page adds', () => {
    const first = members('a', 'b');
    mockData = first;
    const { container, rerender } = render(ui(first));

    mockData = members('a', 'b', 'c', 'd');
    rerender(ui(first));

    expect(appended(container)).toEqual(['/members/c', '/members/d']);
  });

  it('renders without a members prop (no render loop on a fresh empty list)', () => {
    mockData = [];
    const { container, rerender } = render(<MemberInfiniteList searchParams={{}} totalItems={0} />);
    rerender(<MemberInfiniteList searchParams={{}} totalItems={0} />);

    expect(container.querySelectorAll('a[href^="/members/"]')).toHaveLength(0);
  });

  it('starts over for a new filter set: its first cards do not fade in, its next page does', () => {
    const first = members('a', 'b');
    mockData = first;
    const { container, rerender } = render(ui(first));
    mockData = members('a', 'b', 'c');
    rerender(ui(first));

    const filtered = members('x', 'y', 'z');
    mockData = filtered;
    rerender(ui(filtered));
    expect(appended(container)).toEqual([]);

    mockData = members('x', 'y', 'z', 'w');
    rerender(ui(filtered));
    expect(appended(container)).toEqual(['/members/w']);
  });
});
