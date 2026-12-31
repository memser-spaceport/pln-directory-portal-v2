import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

/**
 * LAB-3835: the header search waits 300ms after the last key. A shorter pause means more searches
 * overlap, so the real query client runs here and only `fetch` is a stand-in.
 */
jest.unmock('@tanstack/react-query');
jest.mock('@/components/core/application-search/components/ContentLoader', () => ({
  ContentLoader: () => <div data-testid="loader" />,
}));
jest.mock('@/components/core/application-search/components/RecentAiChats', () => ({ RecentAiChats: () => null }));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useSearchParams: () => new URLSearchParams('searchState=open'),
}));
jest.mock('@/analytics/unified-search.analytics', () => ({
  useUnifiedSearchAnalytics: () => ({ onFullSearch, onEmailQuerySubmitted: jest.fn(), onRecentSearchClick: jest.fn() }),
}));

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { AppSearchDesktop } from '@/components/core/application-search/components/AppSearchDesktop';
import { AppSearchMobile } from '@/components/core/application-search/components/AppSearchMobile';
import { SearchInput } from '@/components/common/filters/SearchInput/SearchInput';
import { RECENT_SEARCH_STORAGE_KEY } from '@/services/search/hooks/useRecentSearch';

const onFullSearch = jest.fn();
type Call = { term: string; signal?: AbortSignal; answer: () => Promise<void> };
let calls: Call[] = [];

const wait = (ms: number) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));
const type = (value: string) => fireEvent.change(screen.getByPlaceholderText('Search'), { target: { value } });
const terms = () => calls.map((call) => call.term);
const recent = () => JSON.parse(localStorage.getItem(RECENT_SEARCH_STORAGE_KEY) || '[]');

beforeEach(() => {
  jest.useFakeTimers();
  localStorage.clear();
  calls = [];
  onFullSearch.mockClear();
  // Ignores the abort on purpose: the late answer must do no harm even when it does arrive.
  global.fetch = jest.fn((url: string, init: RequestInit) => {
    const term = new URL(url, 'https://api.test').searchParams.get('q') as string;
    return new Promise((resolve) => {
      const member = { uid: term, name: `Result for ${term}`, index: 'members', image: '', matches: [], source: {} };
      calls.push({
        term,
        signal: init.signal ?? undefined,
        answer: async () => {
          resolve({ ok: true, json: async () => ({ top: [member], members: [member] }) });
          await wait(1);
        },
      });
    });
  }) as unknown as typeof fetch;
});
afterEach(() => jest.useRealTimers());

function renderSearch() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AppSearchDesktop isLoggedIn={false} />
    </QueryClientProvider>,
  );
}

describe('header search pause', () => {
  it('asks once, 300ms after the last key of a word', async () => {
    renderSearch();
    for (const value of ['f', 'fi', 'fil', 'file']) {
      type(value);
      await wait(200);
    }
    expect(terms()).toEqual([]);

    await wait(99);
    expect(terms()).toEqual([]);
    await wait(1);
    expect(terms()).toEqual(['file']);
  });

  it('keeps the newer results when the answer to an older text arrives last', async () => {
    renderSearch();
    type('fil');
    await wait(300);
    type('filecoin');
    await wait(300);
    expect(terms()).toEqual(['fil', 'filecoin']);

    await calls[1].answer();
    expect(screen.getByRole('link', { name: /filecoin/ })).toBeInTheDocument();

    await calls[0].answer();
    expect(screen.getByRole('link', { name: /filecoin/ })).toHaveAttribute('href', '/members/filecoin');
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });

  it('does not show the older answer while the newer one is on its way', async () => {
    renderSearch();
    type('fil');
    await wait(300);
    type('filecoin');
    await wait(300);

    await calls[0].answer();

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByTestId('loader')).toBeInTheDocument();
  });

  it('stops the request for a text that was typed past', async () => {
    renderSearch();
    type('fil');
    await wait(300);
    type('filecoin');
    await wait(300);

    expect(calls[0].signal?.aborted).toBe(true);
    expect(calls[1].signal?.aborted).toBe(false);
  });

  it('remembers and counts the finished word, not a short stop in the middle of it', async () => {
    renderSearch();
    type('filc');
    await wait(400);
    // The rest of the word, typed without a stop: the search still holds "filc" all this time.
    for (const value of ['fil', 'file', 'filec', 'fileco', 'filecoi', 'filecoin']) {
      type(value);
      await wait(200);
    }
    await wait(100);
    await wait(399);
    expect(terms()).toEqual(['filc', 'filecoin']);
    expect(recent()).toEqual([]);
    expect(onFullSearch).not.toHaveBeenCalled();

    await wait(1);
    expect(recent()).toEqual(['filecoin']);
    expect(onFullSearch.mock.calls).toEqual([['filecoin']]);
  });

  it('counts a text once, also when a letter is typed and taken back', async () => {
    renderSearch();
    type('filecoin');
    await wait(300);
    await wait(400);
    expect(onFullSearch).toHaveBeenCalledTimes(1);

    type('filecoins');
    await wait(100);
    type('filecoin');
    await wait(2000);

    expect(onFullSearch).toHaveBeenCalledTimes(1);
  });

  it('counts the same text again when it is searched again after a clear', async () => {
    renderSearch();
    for (const value of ['filecoin', '', 'filecoin']) {
      type(value);
      await wait(300);
      await wait(400);
    }

    expect(onFullSearch.mock.calls).toEqual([['filecoin'], ['filecoin']]);
  });
});

it('the phone search has the same pause, and remembers a word at the same moment', async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AppSearchMobile isLoggedIn={false} />
    </QueryClientProvider>,
  );
  const typeOnPhone = (value: string) =>
    fireEvent.change(screen.getByPlaceholderText(/ask AI Agent/), { target: { value } });

  typeOnPhone('filc');
  await wait(300);
  expect(terms()).toEqual(['filc']);
  typeOnPhone('fil');
  await wait(200);
  typeOnPhone('filecoin');
  await wait(299);
  expect(recent()).toEqual([]);
  await wait(1);
  await wait(400);
  expect(recent()).toEqual(['filecoin']);
  expect(onFullSearch.mock.calls).toEqual([['filecoin']]);
});

it('a field that filters a list still waits 700ms', async () => {
  const onChange = jest.fn();
  render(<SearchInput value="" onChange={onChange} />);

  type('fil');
  await wait(699);
  expect(onChange).not.toHaveBeenCalled();
  await wait(1);
  expect(onChange).toHaveBeenCalledWith('fil');
});
