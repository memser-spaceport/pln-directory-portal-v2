import { ReactNode } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { customFetch } from '@/utils/fetch-wrapper';
import { useGetMembersStats } from '@/components/page/members/MembersQuickFilters/hooks/useGetMembersStats';
import { toMembersSearchQuery } from '@/components/page/members/MembersQuickFilters/utils/toMembersSearchQuery';

jest.unmock('@tanstack/react-query');
jest.mock('@/utils/fetch-wrapper', () => ({ customFetch: jest.fn() }));
jest.mock('@/utils/third-party.helper', () => ({ hasSession: () => false }));

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

describe('useGetMembersStats', () => {
  it("calls members-search/stats with the pill's params as repeated keys, without a token when signed out", async () => {
    const stats = { members: 2, teams: 1, officeHoursHeld: 0, projects: 0 };
    (customFetch as jest.Mock).mockResolvedValue({ ok: true, json: async () => stats });
    const roles = Array.from({ length: 22 }, (_, i) => `Role ${i}`);

    const { result } = renderHook(() => useGetMembersStats(toMembersSearchQuery({ roles: roles.join('|') })), {
      wrapper,
    });

    await waitFor(() => expect(result.current.data).toEqual(stats));
    const [url, , withToken] = (customFetch as jest.Mock).mock.calls[0];
    const parsed = new URL(url, 'http://api');
    expect(parsed.pathname).toMatch(/\/v1\/members-search\/stats$/);
    expect(parsed.searchParams.getAll('roles')).toEqual(roles);
    expect(url).not.toMatch(/%5B|\[/);
    expect(withToken).toBe(false);
  });

  it('fails on a non-OK answer, so the header hides its stats', async () => {
    (customFetch as jest.Mock).mockClear();
    (customFetch as jest.Mock).mockResolvedValue({ ok: false, status: 404 });

    const { result } = renderHook(() => useGetMembersStats('isInvestor=true'), { wrapper });

    // One retry (about a second) before the error.
    await waitFor(() => expect(result.current.isError).toBe(true), { timeout: 4000 });
    expect(customFetch).toHaveBeenCalledTimes(2);
  });

  it('does not call the API without a query', () => {
    (customFetch as jest.Mock).mockClear();
    renderHook(() => useGetMembersStats(undefined), { wrapper });

    expect(customFetch).not.toHaveBeenCalled();
  });
});
