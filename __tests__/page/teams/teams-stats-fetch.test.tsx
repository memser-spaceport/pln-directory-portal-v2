import { ReactNode } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { customFetch } from '@/utils/fetch-wrapper';
import { hasSession } from '@/utils/third-party.helper';
import { PILL_PARAMS } from '@/components/page/teams/TeamsQuickFilters/constants';
import { useGetTeamsStats } from '@/components/page/teams/TeamsQuickFilters/hooks/useGetTeamsStats';
import { useGetTeamsPreview } from '@/components/page/teams/TeamsQuickFilters/hooks/useGetTeamsPreview';
import { toTeamsSearchQuery } from '@/components/page/teams/TeamsQuickFilters/utils/toTeamsSearchQuery';

jest.unmock('@tanstack/react-query');
jest.mock('@/utils/fetch-wrapper', () => ({ customFetch: jest.fn() }));
jest.mock('@/utils/third-party.helper', () => ({ hasSession: jest.fn(() => false) }));

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

describe('useGetTeamsStats', () => {
  beforeEach(() => {
    (customFetch as jest.Mock).mockReset();
    (hasSession as jest.Mock).mockReturnValue(false);
  });

  it("calls teams-search/stats with the pill's params, without a token when signed out", async () => {
    const stats = { teams: 9, members: 40, projects: 3, postsThisMonth: 0 };
    (customFetch as jest.Mock).mockResolvedValue({ ok: true, json: async () => stats });

    const { result } = renderHook(() => useGetTeamsStats(toTeamsSearchQuery(PILL_PARAMS.research)), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual(stats));
    const [url, , withToken] = (customFetch as jest.Mock).mock.calls[0];
    expect(decodeURIComponent(url)).toMatch(/\/v1\/teams-search\/stats\?tags=DeSci\|Frontier Tech\|BCI$/);
    expect(withToken).toBe(false);
  });

  it('sends the token with a session', async () => {
    (hasSession as jest.Mock).mockReturnValue(true);
    (customFetch as jest.Mock).mockResolvedValue({ ok: true, json: async () => ({}) });

    renderHook(() => useGetTeamsStats('isFund=true'), { wrapper });

    await waitFor(() => expect(customFetch).toHaveBeenCalled());
    expect((customFetch as jest.Mock).mock.calls[0][2]).toBe(true);
  });

  it('asks nothing for All', () => {
    renderHook(() => useGetTeamsStats(undefined), { wrapper });

    expect(customFetch).not.toHaveBeenCalled();
  });
});

describe('useGetTeamsPreview', () => {
  beforeEach(() => {
    (customFetch as jest.Mock).mockReset();
    (hasSession as jest.Mock).mockReturnValue(false);
  });

  it('asks teams-search for page 1 in the given sort and maps the teams to card rows', async () => {
    (customFetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({
        teams: [{ uid: 't1', name: 'Spark', logo: { url: 'l.png' }, industryTags: [{ title: 'AI' }] }],
        total: 12,
      }),
    });

    const { result } = renderHook(() => useGetTeamsPreview({ query: 'isFund=true', limit: 3, sort: 'name:desc' }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.data?.total).toBe(12));
    expect(result.current.data?.entries).toEqual([
      { id: 't1', href: '/teams/t1', name: 'Spark', image: 'l.png', subline: 'AI', isSquare: true },
    ]);
    const [url, , withToken] = (customFetch as jest.Mock).mock.calls[0];
    expect(url).toMatch(/\/v1\/teams-search\?page=1&limit=3&sort=name:desc&isFund=true$/);
    expect(withToken).toBe(false);
  });

  it('sends no sort when the list has none, so the cards follow the Default order', async () => {
    (customFetch as jest.Mock).mockResolvedValue({ ok: true, json: async () => ({ teams: [], total: 0 }) });

    const { result } = renderHook(() => useGetTeamsPreview({ query: 'isFund=true', limit: 3, sort: undefined }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const [url] = (customFetch as jest.Mock).mock.calls[0];
    expect(url).toMatch(/\/v1\/teams-search\?page=1&limit=3&isFund=true$/);
  });
});
