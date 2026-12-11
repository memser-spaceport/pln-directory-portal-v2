import '@testing-library/jest-dom';
import { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';

import { customFetch } from '@/utils/fetch-wrapper';
import { useFilterStore } from '@/services/members/store';
import { toMembersApiSort } from '@/services/members/utils/toMembersApiSort';
import { getMemberListForQuery } from '@/app/actions/members.actions';
import { useInfiniteMembersList } from '@/services/members/hooks/useInfiniteMembersList';
import { useGetMembersPreview } from '@/components/page/members/MembersQuickFilters/hooks/useGetMembersPreview';
import { MembersMobileFilters } from '@/components/page/members/MembersFilter/MembersMobileFilters';
import MembersToolbar from '@/components/page/members/members-toolbar';

jest.unmock('@tanstack/react-query');
jest.mock('@/analytics/members.analytics', () => ({
  useMemberAnalytics: () => ({ onSorByClicked: jest.fn(), onFilterCloseClicked: jest.fn() }),
}));
jest.mock('@/utils/fetch-wrapper', () => ({ customFetch: jest.fn() }));
jest.mock('@/utils/third-party.helper', () => ({ hasSession: () => false, getCookiesFromClient: () => ({}) }));
jest.mock('@/app/actions/members.actions', () => ({ getMemberListForQuery: jest.fn() }));
jest.mock('@/hooks/useIsClient', () => ({ useIsClient: () => true }));
jest.mock('@/components/page/members/MembersFilter', () => ({ MembersFilter: () => null }));

const mockUpdateQueryParams = jest.fn();
jest.mock('@/hooks/useUpdateQueryParams', () => () => ({ updateQueryParams: mockUpdateQueryParams }));

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

const chooseSort = (label: string) => {
  fireEvent.click(screen.getByRole('button', { name: /Default|A-Z|Z-A/ }));
  fireEvent.click(screen.getByRole('menuitem', { name: label }));
};

describe('toMembersApiSort', () => {
  it('sends priority:asc when the URL has no sort or the Default one', () => {
    expect(toMembersApiSort()).toBe('priority:asc');
    expect(toMembersApiSort('')).toBe('priority:asc');
    expect(toMembersApiSort(null)).toBe('priority:asc');
    expect(toMembersApiSort('Name,default')).toBe('priority:asc');
  });

  it('sends the name order for A-Z and Z-A', () => {
    expect(toMembersApiSort('Name,asc')).toBe('name:asc');
    expect(toMembersApiSort('Name,desc')).toBe('name:desc');
  });
});

describe('Members sort dropdown', () => {
  beforeEach(() => {
    mockUpdateQueryParams.mockClear();
    act(() => useFilterStore.getState().setAllParams(new URLSearchParams()));
  });

  it('shows Default first and selected when the URL has no sort', () => {
    render(<MembersToolbar searchParams={{}} totalMembers={1} userInfo={undefined} />);

    fireEvent.click(screen.getByRole('button', { name: 'Default' }));

    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Default',
      'A-Z (Ascending)',
      'Z-A (Descending)',
    ]);
  });

  it('sets the sort param for A-Z and removes it for Default', () => {
    const { unmount } = render(<MembersToolbar searchParams={{}} totalMembers={1} userInfo={undefined} />);
    chooseSort('A-Z (Ascending)');
    expect(mockUpdateQueryParams).toHaveBeenLastCalledWith('sort', 'Name,asc', {});
    unmount();

    render(<MembersToolbar searchParams={{ sort: 'Name,desc' }} totalMembers={1} userInfo={undefined} />);
    expect(screen.getByRole('button', { name: 'Z-A (Descending)' })).toBeInTheDocument();
    chooseSort('Default');
    expect(mockUpdateQueryParams).toHaveBeenLastCalledWith('sort', '', { sort: 'Name,desc' });
  });

  it('on mobile, Default is the default and choosing it drops sort from the params', () => {
    act(() => useFilterStore.getState().setAllParams(new URLSearchParams('sort=Name,asc')));
    render(<MembersMobileFilters />);

    chooseSort('Default');

    expect(useFilterStore.getState().params.has('sort')).toBe(false);
    expect(screen.getByRole('button', { name: 'Default' })).toBeInTheDocument();
  });
});

describe('members-search requests', () => {
  it('the infinite list asks for priority:asc without a URL sort and name:desc with one', async () => {
    (getMemberListForQuery as jest.Mock).mockResolvedValue({ items: [], total: 0 });
    const initialData = { items: [], total: 0 } as never;

    renderHook(() => useInfiniteMembersList({ searchParams: {} } as never, { initialData }), { wrapper });
    await waitFor(() => expect(getMemberListForQuery).toHaveBeenCalledTimes(1));
    expect(new URLSearchParams((getMemberListForQuery as jest.Mock).mock.calls[0][0]).get('sort')).toBe('priority:asc');

    renderHook(() => useInfiniteMembersList({ searchParams: { sort: 'Name,desc' } } as never, { initialData }), {
      wrapper,
    });
    await waitFor(() => expect(getMemberListForQuery).toHaveBeenCalledTimes(2));
    expect(new URLSearchParams((getMemberListForQuery as jest.Mock).mock.calls[1][0]).get('sort')).toBe('name:desc');
  });

  it('a card preview asks for the sort it is given, one cache entry per sort', async () => {
    (customFetch as jest.Mock).mockClear();
    (customFetch as jest.Mock).mockResolvedValue({ ok: true, json: async () => ({ members: [], total: 0 }) });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const sharedWrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result, rerender } = renderHook(
      ({ sort }) => useGetMembersPreview({ query: 'isInvestor=true', limit: 3, sort }),
      { wrapper: sharedWrapper, initialProps: { sort: 'priority:asc' } },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    rerender({ sort: 'name:asc' });
    await waitFor(() => expect(customFetch).toHaveBeenCalledTimes(2));

    const urls = (customFetch as jest.Mock).mock.calls.map(([url]) => new URL(url, 'http://api').searchParams);
    expect(urls.map((params) => params.get('sort'))).toEqual(['priority:asc', 'name:asc']);
    expect(urls[1].get('isInvestor')).toBe('true');
  });
});
