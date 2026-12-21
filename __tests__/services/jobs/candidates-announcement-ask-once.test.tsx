import React from 'react';
import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { fetchCandidatesAnnouncement } from '@/services/jobs/candidate-pool.service';
import { useCandidatesAnnouncement } from '@/services/jobs/hooks/useCandidatePool';

// jest.setup.js replaces useQuery and useQueryClient globally; this test needs the real ones.
jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));
jest.mock('@/services/jobs/candidate-pool.service', () => ({
  ...jest.requireActual('@/services/jobs/candidate-pool.service'),
  fetchCandidatesAnnouncement: jest.fn(),
}));
jest.mock('@/utils/third-party.helper', () => ({ getCookiesFromClient: () => ({ authToken: 't' }) }));

const settle = () => act(async () => {});

describe('useCandidatesAnnouncement: a failed read is asked once', () => {
  it('is not asked again when the member goes to a page where the query is off and back', async () => {
    (fetchCandidatesAnnouncement as jest.Mock).mockRejectedValue(new Error('down'));
    const client = new QueryClient();
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { rerender } = renderHook(({ enabled }) => useCandidatesAnnouncement('m1', enabled), {
      wrapper,
      initialProps: { enabled: true },
    });
    await settle();
    expect(fetchCandidatesAnnouncement).toHaveBeenCalledTimes(1);

    rerender({ enabled: false });
    await settle();
    rerender({ enabled: true });
    await settle();
    expect(fetchCandidatesAnnouncement).toHaveBeenCalledTimes(1);
  });
});
