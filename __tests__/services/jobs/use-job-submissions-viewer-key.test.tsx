jest.unmock('@tanstack/react-query');

import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

/* LAB-3603: the private list cache belongs to one viewer. Mock data only. */

const mockCustomFetch = jest.fn();
jest.mock('@/utils/fetch-wrapper', () => ({
  customFetch: (...args: unknown[]) => mockCustomFetch(...args),
}));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { error: jest.fn(), success: jest.fn() } }));

import { JobsQueryKey } from '@/services/jobs/constants';
import { useJobSubmissions } from '@/services/jobs/hooks/useJobSubmissions';

const ok = (body: unknown) => ({ ok: true, json: async () => body });
const row = (uid: string) => ({ uid, teamUid: 'team-1', status: 'IN_REVIEW' });

const setup = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
};

beforeEach(() => mockCustomFetch.mockReset());

describe('useJobSubmissions viewer key', () => {
  it('keys the list by the viewer uid, so a second account never reads the first account cache', async () => {
    const { client, wrapper } = setup();
    client.setQueryData([JobsQueryKey.Submissions, 'member-a'], { items: [row('a-only')], complete: true });
    mockCustomFetch.mockResolvedValueOnce(ok({ total: 0, items: [] }));

    const { result } = renderHook(() => useJobSubmissions(true, 'member-b'), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([]);
    expect(mockCustomFetch).toHaveBeenCalledTimes(1);
  });

  it('gives a signed-out viewer no rows and sends no request, even with a filled cache', () => {
    const { client, wrapper } = setup();
    client.setQueryData([JobsQueryKey.Submissions, null], { items: [row('stale')], complete: true });

    const { result } = renderHook(() => useJobSubmissions(false, null), { wrapper });

    expect(result.current.data).toEqual([]);
    expect(mockCustomFetch).not.toHaveBeenCalled();
  });
});
