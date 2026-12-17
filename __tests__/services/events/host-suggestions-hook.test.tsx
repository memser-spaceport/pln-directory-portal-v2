import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';

import { EventsQueryKeys } from '@/services/events/constants';
import { searchHosts } from '@/services/events/event-submission.service';
import type { HostSuggestion } from '@/services/events/event-submission.types';
import { useHostSuggestions } from '@/services/events/hooks/useEventSubmission';

/* LAB-3655: the host name lookup of the submit form, through the real react-query. */

jest.unmock('@tanstack/react-query');
jest.mock('@/app/actions/events.actions', () => ({ revalidateAllEvents: jest.fn() }));
jest.mock('@/services/events/event-submission.service', () => ({
  ...jest.requireActual('@/services/events/event-submission.service'),
  searchHosts: jest.fn(),
}));

const search = searchHosts as jest.MockedFunction<typeof searchHosts>;

const ADA: HostSuggestion = { kind: 'member', uid: 'm1', name: 'Ada Lovelace', image: null, team: 'Protocol Labs' };

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retryDelay: 1 } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

beforeEach(() => {
  search.mockReset();
  search.mockResolvedValue([ADA]);
});

describe('useHostSuggestions', () => {
  it.each([[''], ['   '], [' a '], ['🙂']])('asks nothing for %j', async (query) => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useHostSuggestions(query), { wrapper });
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(search).not.toHaveBeenCalled();
    expect(result.current.fetchStatus).toBe('idle');
    expect(result.current.data).toBeUndefined();
  });

  it('asks once from 2 characters, with the trimmed text, under its own key', async () => {
    const { client, wrapper } = setup();
    const { result } = renderHook(() => useHostSuggestions('  Pr '), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual([ADA]));
    expect(search.mock.calls).toEqual([['Pr']]);
    expect(client.getQueryData([EventsQueryKeys.EVENT_HOSTS, 'Pr'])).toEqual([ADA]);
  });

  it('keeps the last answer as a placeholder while the next text loads', async () => {
    const { wrapper } = setup();
    const { result, rerender } = renderHook(({ query }) => useHostSuggestions(query), {
      wrapper,
      initialProps: { query: 'Ad' },
    });
    await waitFor(() => expect(result.current.data).toEqual([ADA]));

    search.mockReturnValue(new Promise(() => undefined));
    rerender({ query: 'Ada' });

    expect(result.current.data).toEqual([ADA]);
    expect(result.current.isPlaceholderData).toBe(true);
  });

  it('does not ask again when a lookup fails', async () => {
    search.mockRejectedValue(new Error('down'));
    const { wrapper } = setup();
    const { result } = renderHook(() => useHostSuggestions('Proto'), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(search).toHaveBeenCalledTimes(1);
  });
});
