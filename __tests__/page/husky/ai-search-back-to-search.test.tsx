import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

const push = jest.fn();
const replace = jest.fn();
const setOpen = jest.fn();
const setOpenMobile = jest.fn();
let mockSearchParams = new URLSearchParams();

// LAB-3457: these tests cover AI search's own History rail, which members outside the agent gate keep.
jest.mock('@/services/labos-agent/hooks/useLabosAgentAccess', () => ({
  useLabosAgentAccessState: () => 'off',
  useLabosAgentAccess: () => false,
}));
jest.mock('@/services/labos-agent/hooks/useLabosAgentThreads', () => ({
  useLabosAgentThreads: () => ({ rows: [], isPending: false, hasNextPage: false, refetch: jest.fn() }),
  useDeleteLabosAgentThread: () => ({ mutateAsync: jest.fn() }),
}));

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace }),
  useParams: () => ({}),
  useSearchParams: () => mockSearchParams,
  usePathname: () => '/ai-search',
}));

jest.mock('@/analytics/husky.analytics', () => ({
  useHuskyAnalytics: () => new Proxy({}, { get: () => jest.fn() }),
}));

jest.mock('@/components/page/husky/Sidebar', () => ({
  Sidebar: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
jest.mock('@/components/page/husky/hooks/useSidebar', () => ({
  useSidebar: () => ({ toggleSidebar: jest.fn(), setOpen, setOpenMobile, state: 'expanded', isMobile: false }),
}));

jest.mock('@/components/core/login/utils', () => ({ useLoginRedirect: () => jest.fn() }));

jest.mock('@/services/husky.service', () => ({
  getHuskyHistory: async () => [],
  deleteThread: jest.fn(),
}));

jest.mock('@/utils/auth.utils', () => ({
  getUserCredentials: async () => ({ authToken: 'token' }),
}));

import { ChatTitleBar } from '@/components/page/husky/Chat/components/ChatTitleBar';
import { AppSidebar } from '@/components/page/husky/AppSidebar';
import { AI_SEARCH_RETURN_KEY, REOPEN_HEADER_SEARCH_EVENT } from '@/components/constants/aiSearchHandoff';
import { fullPageUrl } from '@/services/labos-agent/labos-agent.handoff';

const setWidth = (width: number) => Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });

beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  mockSearchParams = new URLSearchParams();
  setWidth(1440);
});

describe('Back to search on the AI Search page', () => {
  // LAB-3493: `openAiSearch` (the header search) opens `/ai-search…?from=search`.
  const fromSearch = () => (mockSearchParams = new URLSearchParams('from=search'));

  it('leads the bar on the new-chat page and beside an open chat that search opened', () => {
    fromSearch();
    const { container, unmount } = render(<ChatTitleBar />);
    expect(screen.getByRole('button', { name: 'Back to search' })).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass('bare', 'bareBack');
    unmount();

    const { container: pinned } = render(<ChatTitleBar chat={{ threadId: 't-1', title: 'Storage teams' }} />);
    expect(screen.getByRole('button', { name: 'Back to search' })).toBeInTheDocument();
    expect(pinned.querySelector('.barDivider')).toBeInTheDocument();
  });

  it('is not offered on a chat that did not start in search, and leaves no divider or empty desktop bar', () => {
    // The navbar, a typed URL, the agent drawer's hand-off (fullPageUrl), History and New chat open URLs with no flag.
    expect(fullPageUrl('t-1')).not.toContain('from=');
    const { container, unmount } = render(<ChatTitleBar />);
    expect(screen.queryByRole('button', { name: 'Back to search' })).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass('bare');
    expect(container.firstElementChild).not.toHaveClass('bareBack');
    unmount();

    const { container: pinned } = render(<ChatTitleBar chat={{ threadId: 't-1', title: 'Storage teams' }} />);
    expect(screen.queryByRole('button', { name: 'Back to search' })).not.toBeInTheDocument();
    expect(pinned.querySelector('.barDivider')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Storage teams' })).toBeInTheDocument();
  });

  it('is not offered for another flag value', () => {
    mockSearchParams = new URLSearchParams('from=detail');
    render(<ChatTitleBar chat={{ threadId: 't-1', title: 'Storage teams' }} />);
    expect(screen.queryByRole('button', { name: 'Back to search' })).not.toBeInTheDocument();
  });

  it('New chat leaves the search chat for a chat that does not offer it', () => {
    fromSearch();
    render(<ChatTitleBar chat={{ threadId: 't-1', title: 'Storage teams' }} />);

    fireEvent.click(screen.getByRole('button', { name: 'New chat' }));

    expect(push).toHaveBeenCalledWith('/ai-search');
  });

  it('returns to the page the member came from and reopens the popover with their term', () => {
    fromSearch();
    sessionStorage.setItem(AI_SEARCH_RETURN_KEY, JSON.stringify({ path: '/teams?focus=storage', term: 'filecoin' }));
    const reopened = jest.fn();
    document.addEventListener(REOPEN_HEADER_SEARCH_EVENT, reopened);
    render(<ChatTitleBar />);

    fireEvent.click(screen.getByRole('button', { name: 'Back to search' }));

    expect(push).toHaveBeenCalledWith('/teams?focus=storage');
    expect((reopened.mock.calls[0][0] as CustomEvent).detail).toEqual({ term: 'filecoin' });
    document.removeEventListener(REOPEN_HEADER_SEARCH_EVENT, reopened);
  });

  it('opens the phone search sheet on the way back', () => {
    fromSearch();
    setWidth(390);
    sessionStorage.setItem(AI_SEARCH_RETURN_KEY, JSON.stringify({ path: '/teams?focus=storage', term: 'filecoin' }));
    render(<ChatTitleBar />);

    fireEvent.click(screen.getByRole('button', { name: 'Back to search' }));

    expect(push).toHaveBeenCalledWith('/teams?focus=storage&searchState=open');
  });

  it('goes home with an empty search when the return place is gone (a search link opened in a new tab)', () => {
    fromSearch();
    render(<ChatTitleBar />);

    fireEvent.click(screen.getByRole('button', { name: 'Back to search' }));

    expect(push).toHaveBeenCalledWith('/');
  });
});

describe('All chats opens the AI Search page with History showing', () => {
  it('expands the rail on desktop and drops the parameter', () => {
    mockSearchParams = new URLSearchParams('history=open');
    render(<AppSidebar isLoggedIn />);

    expect(setOpen).toHaveBeenCalledWith(true);
    expect(setOpenMobile).not.toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith(window.location.pathname, { scroll: false });
  });

  it('keeps the search flag when it drops the parameter, so Back to search stays', () => {
    window.history.replaceState(null, '', '/ai-search?from=search&history=open');
    mockSearchParams = new URLSearchParams('from=search&history=open');
    render(<AppSidebar isLoggedIn />);

    expect(replace).toHaveBeenCalledWith('/ai-search?from=search', { scroll: false });
    window.history.replaceState(null, '', '/');
  });

  it('opens the drawer on a phone', () => {
    setWidth(390);
    mockSearchParams = new URLSearchParams('history=open');
    render(<AppSidebar isLoggedIn />);

    expect(setOpenMobile).toHaveBeenCalledWith(true);
    expect(setOpen).not.toHaveBeenCalled();
  });
});
