import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

// LAB-3398 R16: navbar General Search offers "Invite them." only after a completed search with no
// results, and only to a signed-in viewer. It is absent while idle, loading or on error.

type SearchState = { data?: unknown; isLoading: boolean; isError: boolean };
let search: SearchState = { data: undefined, isLoading: false, isError: false };

jest.mock('@/services/search/hooks/useFullApplicationSearch', () => ({
  useFullApplicationSearch: () => search,
}));
jest.mock('@/services/search/hooks/useRecordSettledSearch', () => ({
  useRecordSettledSearch: () => ({ hold: jest.fn(), recordNow: jest.fn() }),
}));
jest.mock('@/services/search/hooks/useRecentSearch', () => ({
  useRecentSearch: () => ({ data: [] }),
  saveRecentSearch: jest.fn(),
}));
jest.mock('@/components/core/application-search/components/ContentLoader', () => ({
  ContentLoader: () => <div data-testid="loader" />,
}));
jest.mock('@/components/core/application-search/components/RecentSearch', () => ({ RecentSearch: () => null }));
jest.mock('@/components/core/application-search/components/RecentAiChats', () => ({ RecentAiChats: () => null }));
jest.mock('@/components/core/application-search/components/AiSearchHistorySection', () => ({
  AiSearchHistorySection: () => null,
}));
jest.mock('@/components/core/application-search/components/AnswerView', () => ({ AnswerView: () => null }));
jest.mock('next/dynamic', () => () => () => null);
jest.mock('@/components/core/application-search/components/DebouncedInput', () => ({
  DebouncedInput: ({ onChange, value, placeholder }: any) => (
    <input placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}));

import { AppSearchDesktop } from '@/components/core/application-search/components/AppSearchDesktop';
import { FullSearchResults } from '@/components/core/application-search/components/FullSearchResults';
import { AppSearchDialog } from '@/components/core/application-search/components/AppSearchDialog';

const EMPTY = { top: [], members: [], teams: [], projects: [], events: [], forumThreads: [] };
const TEST_MEMBER = { uid: 'm1', name: 'Test Member', image: undefined, index: 'members', matches: [] };
const TEST_TEAM = { uid: 't1', name: 'Test Team', image: undefined, index: 'teams', matches: [] };
const FOUND = { ...EMPTY, members: [TEST_MEMBER] };
const TEAMS_ONLY = { ...EMPTY, top: [TEST_TEAM], teams: [TEST_TEAM] };

const STATES: Record<string, SearchState> = {
  loading: { data: undefined, isLoading: true, isError: false },
  error: { data: undefined, isLoading: false, isError: true },
  results: { data: FOUND, isLoading: false, isError: false },
};

/** Opens the Members tab. Each surface shows the category badge "Members <count>". */
function openMembersTab() {
  fireEvent.click(screen.getByText(/^Members \d+$/));
}

function renderDesktop(isLoggedIn: boolean) {
  render(<AppSearchDesktop isLoggedIn={isLoggedIn} />);
  fireEvent.change(screen.getByPlaceholderText('Search'), { target: { value: 'zzqx' } });
}

function MobileHost({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [category, setCategory] = React.useState<any>('top');
  return (
    <FullSearchResults
      searchTerm="zzqx"
      onTryAiSearch={jest.fn()}
      activeCategory={category}
      setActiveCategory={setCategory}
      isLoggedIn={isLoggedIn}
    />
  );
}

function renderMobile(isLoggedIn: boolean) {
  render(<MobileHost isLoggedIn={isLoggedIn} />);
}

function renderDialog(isLoggedIn: boolean) {
  render(
    <AppSearchDialog
      isOpen
      onClose={jest.fn()}
      fullBleed={false}
      rawTerm="zzqx"
      onRawTermChange={jest.fn()}
      term="zzqx"
      view="search"
      onViewChange={jest.fn()}
      origin="search"
      onAskAi={jest.fn()}
      inputRef={React.createRef()}
      isLoggedIn={isLoggedIn}
      onOpenThread={jest.fn(async () => true)}
      shortcutLabel="⌘K"
      chat={
        {
          turns: [],
          status: 'idle',
          statusLine: null,
          isBusy: false,
          threadId: null,
          isThreadPersisted: false,
          limitLevel: null,
          limitRemaining: 10,
          ask: jest.fn(),
          regenerate: jest.fn(),
          stop: jest.fn(),
        } as any
      }
    />,
  );
}

const SURFACES = [
  ['desktop dropdown', renderDesktop],
  ['mobile results', renderMobile],
  ['search dialog', renderDialog],
] as const;

beforeEach(() => {
  search = { data: EMPTY, isLoading: false, isError: false };
});

describe.each(SURFACES)('navbar search %s invite copy (LAB-3398 R16)', (_name, renderSurface) => {
  it('shows one "Invite them." link to /settings/invite after a signed-in search with no results', () => {
    renderSurface(true);

    expect(screen.getByTestId('search-invite')).toHaveTextContent(
      'Can’t find them? They may not be on LabOS yet. Invite them.',
    );
    const links = screen.getAllByRole('link', { name: 'Invite them.' });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute('href', '/settings/invite');
  });

  it('keeps the guest empty state and shows no invite to a signed-out visitor', () => {
    renderSurface(false);

    expect(screen.getByText(/No results/)).toBeInTheDocument();
    expect(screen.queryByTestId('search-invite')).not.toBeInTheDocument();
  });

  it.each(Object.keys(STATES))('shows no invite when the search is %s', (state) => {
    search = STATES[state];
    renderSurface(true);

    expect(screen.queryByTestId('search-invite')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Invite them.' })).not.toBeInTheDocument();
  });
});

describe.each(SURFACES)('navbar search %s Members tab (LAB-3398 R16)', (_name, renderSurface) => {
  it('shows one invite on the Members tab with 0 members while other groups have results', () => {
    search = { data: TEAMS_ONLY, isLoading: false, isError: false };
    renderSurface(true);

    expect(screen.queryByTestId('search-invite')).not.toBeInTheDocument();
    openMembersTab();

    const links = screen.getAllByRole('link', { name: 'Invite them.' });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute('href', '/settings/invite');
    // The category controls stay visible.
    expect(screen.getByText(/^Members \d+$/)).toBeInTheDocument();
    expect(screen.getByText(/^Teams \d+$/)).toBeInTheDocument();
  });

  it('shows no invite on the Members tab to a signed-out visitor', () => {
    search = { data: TEAMS_ONLY, isLoading: false, isError: false };
    renderSurface(false);
    openMembersTab();

    expect(screen.queryByTestId('search-invite')).not.toBeInTheDocument();
  });

  it('shows no invite on the Members tab when members match', () => {
    search = { data: FOUND, isLoading: false, isError: false };
    renderSurface(true);
    openMembersTab();

    expect(screen.queryByTestId('search-invite')).not.toBeInTheDocument();
  });
});
