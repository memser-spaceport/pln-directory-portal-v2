import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

import MemberInfiniteList from '@/components/page/members/MemberInfiniteList';

jest.mock('@/components/page/members/MembersFilter/MembersMobileFilters', () => ({ MembersMobileFilters: () => null }));
jest.mock('@/components/page/members/member-grid-view', () => () => null);
jest.mock('@/components/page/members/member-list-view', () => () => null);
jest.mock('@/components/core/empty-result', () => () => null);
jest.mock('@/analytics/members.analytics', () => ({ useMemberAnalytics: () => ({}) }));
jest.mock('@/services/members/hooks/useInfiniteMembersList', () => ({
  useInfiniteMembersList: () => ({ data: [], hasNextPage: false, fetchNextPage: jest.fn() }),
}));
jest.mock('@/components/page/DirectoryCollections/hooks/useCanSeeDirectoryCollections', () => ({
  useCanSeeDirectoryCollections: () => true,
}));
// Echoes the props the list hands down.
jest.mock('@/components/page/members/MembersQuickFilters', () => ({
  MembersQuickFilters: (props: {
    totalMembers: number | undefined;
    isListAtRest: boolean;
    listSearchParams: Record<string, string>;
  }) => (
    <output aria-label="quick filters props">
      {JSON.stringify({
        totalMembers: props.totalMembers ?? null,
        isListAtRest: props.isListAtRest,
        listSearchParams: props.listSearchParams,
      })}
    </output>
  ),
}));

// LAB-3650: the cards, the "All members" heading and the pill's header follow the list on screen, so the list passes
// down the URL params it was rendered for, not the filter store.

const propsFor = (searchParams: Record<string, string>) => {
  render(<MemberInfiniteList searchParams={searchParams} members={[]} totalItems={42} />);
  return JSON.parse(screen.getByRole('status', { name: 'quick filters props' }).textContent ?? '');
};

describe('MemberInfiniteList quick filters props (LAB-3650)', () => {
  it('is at rest, with the total, for a list rendered with no filter', () => {
    expect(propsFor({ sort: 'Name,asc', viewType: 'list' })).toEqual({
      totalMembers: 42,
      isListAtRest: true,
      listSearchParams: { sort: 'Name,asc', viewType: 'list' },
    });
  });

  it('is not at rest, and has no total, for a list rendered with a pill or a search', () => {
    expect(propsFor({ collection: 'founders' })).toEqual({
      totalMembers: null,
      isListAtRest: false,
      listSearchParams: { collection: 'founders' },
    });
  });
});
