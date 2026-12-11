jest.unmock('@tanstack/react-query');

import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

/* LAB-3603: the private list cache belongs to one viewer. Mock data only. */

const mockCustomFetch = jest.fn();
jest.mock('@/utils/fetch-wrapper', () => ({
  customFetch: (...args: unknown[]) => mockCustomFetch(...args),
}));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { error: jest.fn(), success: jest.fn() } }));
let mockViewerUid: string | null = 'member-a';
jest.mock('@/services/auth/store', () => ({
  useCurrentUserStore: (select: (state: { currentUser: { uid: string } | null }) => unknown) =>
    select({ currentUser: mockViewerUid ? { uid: mockViewerUid } : null }),
}));

import {
  submissionsListKey,
  useJobSubmissionActions,
  useJobSubmissions,
} from '@/services/jobs/hooks/useJobSubmissions';
import type { JobSubmissionItem, JobSubmissionList } from '@/services/jobs/job-submissions';

const ok = (body: unknown) => ({ ok: true, json: async () => body });
const row = (uid: string, status: JobSubmissionItem['status'] = 'IN_REVIEW', teamUid = 'team-1') =>
  ({ uid, teamUid, status, location: [] }) as unknown as JobSubmissionItem;
const list = (items: JobSubmissionItem[], total: number | null = items.length): JobSubmissionList => ({
  items,
  complete: true,
  total,
});

const setup = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
};

beforeEach(() => {
  mockCustomFetch.mockReset();
  mockViewerUid = 'member-a';
});

describe('private list cache, per viewer', () => {
  it('keys the list by the viewer uid, so a second account never reads the first account cache', async () => {
    const { client, wrapper } = setup();
    client.setQueryData(submissionsListKey('member-a'), list([row('a-only')]));
    mockViewerUid = 'member-b';
    mockCustomFetch.mockResolvedValueOnce(ok({ total: 0, items: [] }));

    const { result } = renderHook(() => useJobSubmissions(true), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([]);
    expect(mockCustomFetch).toHaveBeenCalledTimes(1);
  });

  it('gives a signed-out viewer no rows and sends no request, even with a filled cache', () => {
    const { client, wrapper } = setup();
    mockViewerUid = null;
    client.setQueryData(submissionsListKey(null), list([row('stale')]));

    const { result } = renderHook(() => useJobSubmissions(false), { wrapper });

    expect(result.current.data).toEqual([]);
    expect(mockCustomFetch).not.toHaveBeenCalled();
  });

  it('writes a mutation result only to the active viewer cache, and keeps each entry filter', async () => {
    const { client, wrapper } = setup();
    const aAll = submissionsListKey('member-a');
    const aReview = submissionsListKey('member-a', { status: 'IN_REVIEW', teamUid: 'team-1' });
    const bAll = submissionsListKey('member-b');
    const bReview = submissionsListKey('member-b', { status: 'IN_REVIEW', teamUid: 'team-1' });
    client.setQueryData(aAll, list([row('s1')]));
    client.setQueryData(aReview, list([row('s1')], 1));
    client.setQueryData(bAll, list([row('b1')]));
    client.setQueryData(bReview, list([row('b1')], 1));
    const bAllBefore = client.getQueryData(bAll);
    const bReviewBefore = client.getQueryData(bReview);
    // Viewer A brings back a job: the API answers with the row, now LIVE. Then the lists refresh.
    mockCustomFetch.mockResolvedValue(ok(row('s1', 'LIVE')));
    const invalidate = jest.spyOn(client, 'invalidateQueries');

    const { result } = renderHook(() => useJobSubmissionActions(), { wrapper });
    await act(async () => {
      await result.current.inactive.mutateAsync({ jobUid: 'job-1', inactive: false });
    });

    expect(client.getQueryData<JobSubmissionList>(aAll)?.items.map((item) => item.status)).toEqual(['LIVE']);
    // The row left In review, so it leaves the In review entry and its total.
    expect(client.getQueryData<JobSubmissionList>(aReview)).toMatchObject({ items: [], total: 0 });
    // Viewer B's entries are the same objects as before: never written.
    expect(client.getQueryData(bAll)).toBe(bAllBefore);
    expect(client.getQueryData(bReview)).toBe(bReviewBefore);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['job-submissions', 'member-a'] });
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: ['job-submissions'] });
  });
});
