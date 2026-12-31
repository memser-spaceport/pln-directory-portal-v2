import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

/**
 * LAB-3835: the header search waits 300ms after the last key. A shorter pause means more searches
 * overlap, so the real query client runs here and only `fetch` is a stand-in.
 */
jest.unmock('@tanstack/react-query');
jest.mock('@/components/core/application-search/components/ContentLoader', () => ({
  preloadContentLoader: jest.fn(),
  ContentLoader: () => <div data-testid="loader" />,
}));
jest.mock('@/components/core/application-search/components/RecentAiChats', () => ({ RecentAiChats: () => null }));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useSearchParams: () => new URLSearchParams('searchState=open'),
}));
jest.mock('@/analytics/unified-search.analytics', () => ({
  useUnifiedSearchAnalytics: () => ({
    onFullSearch,
    onEmailQuerySubmitted: jest.fn(),
    onRecentSearchClick: jest.fn(),
    onSearchResultClick,
  }),
}));
// The dialog's AI chat is not part of these tests, and Jest cannot load its Markdown code.
jest.mock('@/services/husky/hooks/useHuskyChat', () => ({
  useHuskyChat: () => ({ turns: [], refreshLimit: jest.fn(), getInterruptedThreadId: () => null }),
}));
jest.mock('@/components/core/application-search/components/AnswerView', () => ({ AnswerView: () => null }));
jest.mock('@/components/core/application-search/components/AiSearchHistorySection', () => ({
  AiSearchHistorySection: () => null,
}));

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { AppSearchDesktop } from '@/components/core/application-search/components/AppSearchDesktop';
import { AppSearchMobile } from '@/components/core/application-search/components/AppSearchMobile';
import { REOPEN_HEADER_SEARCH_EVENT } from '@/components/constants/aiSearchHandoff';
import { DialogApplicationSearch } from '@/components/core/application-search/DialogApplicationSearch';
import { LegacyApplicationSearch } from '@/components/core/application-search/LegacyApplicationSearch';
import { SearchInput } from '@/components/common/filters/SearchInput/SearchInput';
import { RECENT_SEARCH_STORAGE_KEY } from '@/services/search/hooks/useRecentSearch';

const onFullSearch = jest.fn();
const onSearchResultClick = jest.fn();
type Call = { term: string; signal?: AbortSignal; answer: (body?: object, ok?: boolean) => Promise<void> };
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
  onSearchResultClick.mockClear();
  // Ignores the abort on purpose: the late answer must do no harm even when it does arrive.
  global.fetch = jest.fn((url: string, init: RequestInit) => {
    const term = new URL(url, 'https://api.test').searchParams.get('q') as string;
    return new Promise((resolve) => {
      const member = { uid: term, name: `Result for ${term}`, index: 'members', image: '', matches: [], source: {} };
      calls.push({
        term,
        signal: init.signal ?? undefined,
        answer: async (body = { top: [member], members: [member] }, ok = true) => {
          resolve({ ok, status: ok ? 200 : 500, json: async () => body });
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

  it('counts a search at once when its result is pressed, and only once', async () => {
    renderSearch();
    type('filecoin');
    await wait(300);
    await calls[0].answer();
    fireEvent.click(screen.getByRole('link', { name: /filecoin/ }));

    expect(recent()).toEqual(['filecoin']);
    expect(onFullSearch.mock.calls).toEqual([['filecoin']]);
    expect(onFullSearch.mock.invocationCallOrder[0]).toBeLessThan(onSearchResultClick.mock.invocationCallOrder[0]);
    await wait(2000);
    expect(onFullSearch).toHaveBeenCalledTimes(1);
  });

  it('a result that opens in a new tab counts the search too, and leaves it open', async () => {
    renderSearch();
    type('summit');
    await wait(300);
    const event = {
      uid: 'e1',
      name: 'Summit',
      index: 'events',
      image: '',
      matches: [],
      source: { eventUrl: 'https://x.test/e1' },
    };
    await calls[0].answer({ top: [event], events: [event] });
    const link = screen.getByRole('link', { name: /Summit/ });
    expect(link).toHaveAttribute('target', '_blank');
    fireEvent.click(link);

    expect(onFullSearch.mock.calls).toEqual([['summit']]);
    expect(onFullSearch.mock.invocationCallOrder[0]).toBeLessThan(onSearchResultClick.mock.invocationCallOrder[0]);
    expect(link).toBeInTheDocument();
  });

  it('counts a search at once on Enter, and only once', async () => {
    renderSearch();
    type('filecoin');
    fireEvent.keyUp(screen.getByPlaceholderText('Search'), { key: 'Enter' });
    await wait(0);

    expect(terms()).toEqual(['filecoin']);
    expect(recent()).toEqual(['filecoin']);
    expect(onFullSearch.mock.calls).toEqual([['filecoin']]);
    await wait(2000);
    fireEvent.keyUp(screen.getByPlaceholderText('Search'), { key: 'Enter' });
    expect(onFullSearch).toHaveBeenCalledTimes(1);
  });

  it('does not remember a single letter', async () => {
    renderSearch();
    type('f');
    await wait(300);
    await wait(400);
    expect(recent()).toEqual([]);
    type('fi');
    await wait(300);
    await wait(400);
    expect(recent()).toEqual(['fi']);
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

describe('results while the next text loads', () => {
  const search = async (value: string) => {
    type(value);
    await wait(300);
  };
  const link = () => screen.queryByRole('link');
  const loader = () => screen.queryByTestId('loader');

  it('keeps the last results instead of the loader, then shows the new ones', async () => {
    renderSearch();
    await search('file');
    expect(loader()).toBeInTheDocument();
    await calls[0].answer();

    await search('filecoin');
    expect(link()).toHaveAttribute('href', '/members/file');
    expect(loader()).not.toBeInTheDocument();

    await calls[1].answer();
    expect(link()).toHaveAttribute('href', '/members/filecoin');
  });

  it('a press on a kept row opens it, and counts the text it was found for', async () => {
    renderSearch();
    await search('file');
    await calls[0].answer();
    await search('filecoin');

    fireEvent.click(link()!);
    await wait(2000);
    expect(onFullSearch.mock.calls).toEqual([['file']]);
  });

  it('a new-tab press on a kept row does not stop the newer text from being counted', async () => {
    renderSearch();
    await search('summit');
    const event = {
      uid: 'e1',
      name: 'Summit',
      index: 'events',
      image: '',
      matches: [],
      source: { eventUrl: 'https://x.test/e1' },
    };
    await calls[0].answer({ top: [event], events: [event] });
    await search('summit 2027');
    fireEvent.click(screen.getByRole('link', { name: /Summit/ }));
    expect(onFullSearch.mock.calls).toEqual([['summit']]);

    await wait(400);
    expect(onFullSearch.mock.calls).toEqual([['summit'], ['summit 2027']]);
  });

  it('a press on a kept row does not count a text again', async () => {
    renderSearch();
    await search('file');
    await calls[0].answer();
    await wait(400);
    await search('filecoin');
    await wait(400);
    expect(onFullSearch.mock.calls).toEqual([['file'], ['filecoin']]);

    fireEvent.click(link()!);
    expect(onFullSearch).toHaveBeenCalledTimes(2);
  });

  it('Ask AI on a row counts the text at once', async () => {
    renderSearch();
    await search('file');
    const team = { uid: 't1', name: 'Lumen', index: 'teams', image: '', matches: [], source: {} };
    await calls[0].answer({ top: [team], teams: [team] });
    fireEvent.click(screen.getByRole('button', { name: /Ask AI about|^Ask AI$/ }));
    expect(onFullSearch.mock.calls).toEqual([['file']]);
  });

  it('scrolls to the top for the new results, not while the old ones stay', async () => {
    renderSearch();
    await search('file');
    await calls[0].answer();
    const panel = document.querySelector('.app-search-dropdown')!;
    expect(panel).toHaveAttribute('aria-busy', 'false');
    panel.scrollTop = 285;

    await search('filecoin');
    expect(panel.scrollTop).toBe(285);
    expect(panel).toHaveAttribute('aria-busy', 'true');

    await calls[1].answer();
    expect(panel.scrollTop).toBe(0);
    expect(panel).toHaveAttribute('aria-busy', 'false');
  });

  it('shows the loader after the field was cleared', async () => {
    renderSearch();
    await search('file');
    await calls[0].answer();
    await search('');
    expect(link()).not.toBeInTheDocument();
    await search('filecoin');
    expect(link()).not.toBeInTheDocument();
    expect(loader()).toBeInTheDocument();
  });

  it('keeps nothing around an email search', async () => {
    renderSearch();
    await search('ada');
    await calls[0].answer();
    await search('ada@x.test');
    expect(link()).not.toBeInTheDocument();
    expect(loader()).toBeInTheDocument();

    await calls[1].answer();
    await search('ada');
    await search('adam');
    expect(terms()).toContain('adam');
    expect(link()).not.toHaveAttribute('href', '/members/ada@x.test');

    await search('ada@x.test');
    await search('bob');
    expect(link()).not.toBeInTheDocument();
  });

  it('drops them at the first failed try, and does not bring them back for the next text', async () => {
    renderSearch();
    await search('file');
    await calls[0].answer();
    await search('filecoin');
    await calls[1].answer({}, false);
    expect(link()).not.toBeInTheDocument();
    expect(loader()).toBeInTheDocument();

    await search('filecoins');
    expect(link()).not.toBeInTheDocument();
  });

  it('does not say "No results" for a text that has no answer yet', async () => {
    renderSearch();
    await search('zzz');
    await calls[0].answer({ top: [], members: [] });
    expect(screen.getByText(/No results for/)).toBeInTheDocument();
    await search('zz');
    expect(screen.queryByText(/No results for/)).not.toBeInTheDocument();
    expect(loader()).toBeInTheDocument();
  });
});

describe('back to search', () => {
  const width = window.innerWidth;
  afterEach(() => void (window.innerWidth = width));

  it.each([390, 1440])(
    'counts the text once at %ipx, with the desktop and the phone search both mounted',
    async (px) => {
      window.innerWidth = px;
      render(
        <QueryClientProvider client={new QueryClient()}>
          <LegacyApplicationSearch isLoggedIn={false} userInfo={{} as never} authToken="" />
        </QueryClientProvider>,
      );
      act(() => {
        document.dispatchEvent(new CustomEvent(REOPEN_HEADER_SEARCH_EVENT, { detail: { term: 'filecoin' } }));
      });
      await wait(2000);

      expect(onFullSearch.mock.calls).toEqual([['filecoin']]);
      const [desktop, phone] = screen.getAllByRole('textbox');
      expect(desktop).toHaveValue(px === 1440 ? 'filecoin' : '');
      expect(phone).toHaveValue(px === 390 ? 'filecoin' : '');
    },
  );
});

it('the search dialog asks after 300ms and remembers a text of two letters or more after 700ms', async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DialogApplicationSearch isLoggedIn={false} userInfo={{} as never} authToken="" />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));
  await wait(50);
  const typeInDialog = (value: string) => fireEvent.change(screen.getByRole('textbox'), { target: { value } });

  typeInDialog('f');
  await wait(1000);
  expect(recent()).toEqual([]);

  typeInDialog('filecoin');
  await wait(299);
  expect(terms()).toEqual(['f']);
  await wait(1);
  expect(terms()).toEqual(['f', 'filecoin']);
  await wait(399);
  expect(recent()).toEqual([]);
  await wait(1);
  expect(recent()).toEqual(['filecoin']);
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

  // A press on a result counts at once here too.
  typeOnPhone('lumen');
  await wait(300);
  await calls.at(-1)!.answer();
  fireEvent.click(screen.getAllByRole('link')[0]);
  expect(onFullSearch.mock.calls).toEqual([['filecoin'], ['lumen']]);
});

describe('the phone search', () => {
  const field = () => screen.getByPlaceholderText(/ask AI Agent/);
  const search = async (value: string) => {
    fireEvent.change(field(), { target: { value } });
    await wait(300);
  };
  const team = { uid: 't1', name: 'Lumen', index: 'teams', image: '', matches: [], source: {} };

  beforeEach(() => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AppSearchMobile isLoggedIn={false} />
      </QueryClientProvider>,
    );
  });

  it('counts a search at once on Enter', async () => {
    fireEvent.change(field(), { target: { value: 'filecoin' } });
    fireEvent.keyUp(field(), { key: 'Enter' });
    await wait(0);
    expect(terms()).toEqual(['filecoin']);
    expect(onFullSearch.mock.calls).toEqual([['filecoin']]);
  });

  it('counts a search at once when the person asks the AI about it, or about a row', async () => {
    await search('filecoin');
    fireEvent.click(screen.getByRole('button', { name: /Ask AI Agent about/ }));
    expect(onFullSearch.mock.calls).toEqual([['filecoin']]);

    await search('lumen');
    await calls.at(-1)!.answer({ top: [team], teams: [team] });
    fireEvent.click(screen.getAllByRole('button', { name: /Ask AI about|^Ask AI$/ })[0]);
    expect(onFullSearch.mock.calls).toEqual([['filecoin'], ['lumen']]);
  });

  it('scrolls to the top for the new results, not while the old ones stay', async () => {
    await search('file');
    await calls[0].answer();
    const panel = document.querySelector('[aria-busy]')!;
    panel.scrollTop = 258;

    await search('filecoin');
    expect(panel.scrollTop).toBe(258);
    expect(panel).toHaveAttribute('aria-busy', 'true');
    await calls[1].answer();
    expect(panel.scrollTop).toBe(0);
    expect(panel).toHaveAttribute('aria-busy', 'false');
  });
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
