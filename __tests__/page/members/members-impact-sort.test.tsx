import '@testing-library/jest-dom';
import { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';

import { ITEMS_PER_PAGE } from '@/utils/constants';
import { customFetch } from '@/utils/fetch-wrapper';
import { useFilterStore } from '@/services/members/store';
import { toMembersApiSort } from '@/services/members/utils/toMembersApiSort';
import { uniqueMembersById } from '@/services/members/utils/uniqueMembersById';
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
  fireEvent.click(screen.getByRole('button', { name: /Impact|A-Z|Z-A/ }));
  fireEvent.click(screen.getByRole('menuitem', { name: label }));
};

describe('toMembersApiSort', () => {
  it('sends impact:desc when the URL has no sort', () => {
    expect(toMembersApiSort()).toBe('impact:desc');
    expect(toMembersApiSort('')).toBe('impact:desc');
    expect(toMembersApiSort(null)).toBe('impact:desc');
  });

  it('keeps old Name links working', () => {
    expect(toMembersApiSort('Name,asc')).toBe('name:asc');
    expect(toMembersApiSort('Name,desc')).toBe('name:desc');
  });
});

describe('Members sort dropdown', () => {
  beforeEach(() => {
    mockUpdateQueryParams.mockClear();
    act(() => useFilterStore.getState().setAllParams(new URLSearchParams()));
  });

  it('shows Impact first and selected when the URL has no sort', () => {
    render(<MembersToolbar searchParams={{}} totalMembers={1} userInfo={undefined} />);

    fireEvent.click(screen.getByRole('button', { name: 'Impact' }));

    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Impact',
      'A-Z (Ascending)',
      'Z-A (Descending)',
    ]);
  });

  it('sets the sort param for A-Z and removes it for Impact', () => {
    const { unmount } = render(<MembersToolbar searchParams={{}} totalMembers={1} userInfo={undefined} />);
    chooseSort('A-Z (Ascending)');
    expect(mockUpdateQueryParams).toHaveBeenLastCalledWith('sort', 'Name,asc', {});
    unmount();

    render(<MembersToolbar searchParams={{ sort: 'Name,desc' }} totalMembers={1} userInfo={undefined} />);
    expect(screen.getByRole('button', { name: 'Z-A (Descending)' })).toBeInTheDocument();
    chooseSort('Impact');
    expect(mockUpdateQueryParams).toHaveBeenLastCalledWith('sort', '', { sort: 'Name,desc' });
  });

  it('on mobile, Impact is the default and choosing it drops sort from the params', () => {
    act(() => useFilterStore.getState().setAllParams(new URLSearchParams('sort=Name,asc')));
    render(<MembersMobileFilters />);

    chooseSort('Impact');

    expect(useFilterStore.getState().params.has('sort')).toBe(false);
    expect(screen.getByRole('button', { name: 'Impact' })).toBeInTheDocument();
  });
});

describe('members-search requests', () => {
  it('the infinite list asks for impact:desc without a URL sort and name:desc with one', async () => {
    (getMemberListForQuery as jest.Mock).mockResolvedValue({ items: [], total: 0 });
    const initialData = { items: [], total: 0 } as never;

    renderHook(() => useInfiniteMembersList({ searchParams: {} } as never, { initialData }), { wrapper });
    await waitFor(() => expect(getMemberListForQuery).toHaveBeenCalledTimes(1));
    expect(new URLSearchParams((getMemberListForQuery as jest.Mock).mock.calls[0][0]).get('sort')).toBe('impact:desc');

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
      { wrapper: sharedWrapper, initialProps: { sort: 'impact:desc' } },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    rerender({ sort: 'name:asc' });
    await waitFor(() => expect(customFetch).toHaveBeenCalledTimes(2));

    const urls = (customFetch as jest.Mock).mock.calls.map(([url]) => new URL(url, 'http://api').searchParams);
    expect(urls.map((params) => params.get('sort'))).toEqual(['impact:desc', 'name:asc']);
    expect(urls[1].get('isInvestor')).toBe('true');
  });

  it('the infinite list drops a member a later page repeats, keeping the first', async () => {
    const member = (id: string) => ({ id, name: id });
    const firstPage = Array.from({ length: ITEMS_PER_PAGE }, (_, i) => member(`m${i}`));
    const lastOfFirst = firstPage[ITEMS_PER_PAGE - 1].id;
    (getMemberListForQuery as jest.Mock).mockReset();
    (getMemberListForQuery as jest.Mock)
      .mockResolvedValueOnce({ items: firstPage, total: ITEMS_PER_PAGE + 1 })
      .mockResolvedValueOnce({ items: [member(lastOfFirst), member('next')], total: ITEMS_PER_PAGE + 1 });

    const { result } = renderHook(
      () => useInfiniteMembersList({ searchParams: {} } as never, { initialData: { items: [], total: 0 } as never }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.data).toHaveLength(ITEMS_PER_PAGE));
    await act(() => result.current.fetchNextPage());

    await waitFor(() => expect(result.current.data).toHaveLength(ITEMS_PER_PAGE + 1));
    expect(result.current.data.filter((m) => m.id === lastOfFirst)).toHaveLength(1);
    expect(result.current.data.at(-1)?.id).toBe('next');
  });
});

describe('uniqueMembersById', () => {
  it('keeps the first of each id, in order', () => {
    const members = ['a', 'b', 'a', 'c', 'b'].map((id, index) => ({ id, name: `${id}${index}` })) as never[];

    expect(uniqueMembersById(members).map((m: { name: string }) => m.name)).toEqual(['a0', 'b1', 'c3']);
  });
});
