import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import type { LabosAgentClient } from '@/types/labos-agent.types';

const getAccess = jest.fn();
const client: LabosAgentClient = { chat: jest.fn(), confirmAction: jest.fn(), getAccess, searchMentions: jest.fn() };

jest.mock('@/services/labos-agent/labos-agent.service', () => ({
  ...jest.requireActual('@/services/labos-agent/labos-agent.service'),
  getLabosAgentClient: () => client,
}));
jest.mock('@/services/labos-agent/labos-agent.access', () => ({
  getLabosAgentAccess: () => client.getAccess(),
}));

// jest.setup.js replaces useQuery with a stub; the access check needs the real one.
jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));

let mockPathname = '/members/m-2';
const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: mockPush }),
}));

// Each flag key answers on its own: `true` open, `false` closed, `undefined` not known yet (the hook says closed).
const mockFlags: Record<string, boolean | undefined> = {};
const mockDismiss: Record<string, jest.Mock> = {};
jest.mock('@/hooks/useOneTimeCallout', () => ({
  useOneTimeCallout: (key: string) => {
    mockDismiss[key] ??= jest.fn();
    return { open: mockFlags[key] === true, dismiss: mockDismiss[key] };
  },
}));

// The MCP bar's audience: a member who can connect and has no connection yet (it shows the MCP bar).
let mockMcpConnected = false;
jest.mock('@/components/core/mcp-hints/useMcpHintAudience', () => ({
  useMcpHintAudience: () => ({ eligible: true, ready: true, connected: mockMcpConnected }),
}));

const mockMcpAnalytics = { onHintShown: jest.fn(), onHintDismissed: jest.fn(), onHintConnectClicked: jest.fn() };
jest.mock('@/analytics/mcp.analytics', () => ({ useMcpAnalytics: () => mockMcpAnalytics }));

import { LaunchBar } from '@/components/core/navbar/components/SiteHeader/LaunchBar';
import { useCurrentUserStore } from '@/services/auth/store';
import { useFeedbackDrawerStore } from '@/services/feedback/store';
import { LABOS_AGENT_LAUNCH_BAR_FLAG } from '@/services/labos-agent/constants';
import { LABOS_AGENT_PAGE_FOCUS_EVENT } from '@/services/labos-agent/labos-agent.handoff';
import { useLabosAgentStore } from '@/services/labos-agent/store';
import type { IUserInfo } from '@/types/shared.types';

const AGENT_FLAG = 'labos_agent_launch_bar';
const MCP_FLAG = 'mcp_launch_bar';
// Polina's copy (LAB-3486, Dec 1), verbatim.
const AGENT_TEXT = 'Meet the LabOS agent. Ask it anything about the network, or have it complete a LabOS task for you.';
const MCP_TEXT =
  'Search teams and members, post news or team updates right from your AI session. LabOS now works with AI agents.';

const tryIt = () => screen.queryByRole('button', { name: 'Try it' });

function renderBar() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <LaunchBar />
    </QueryClientProvider>,
  );
}

/** Moves the test page. `usePathname` and `window.location` agree, as in the app. */
const goTo = (url: string) => {
  window.history.pushState({}, '', url);
  mockPathname = new URL(url, 'http://localhost').pathname;
};

beforeEach(() => {
  jest.clearAllMocks();
  getAccess.mockReset().mockResolvedValue({ enabled: true });
  window.localStorage.clear();
  goTo('/members/m-2');
  mockMcpConnected = false;
  mockFlags[AGENT_FLAG] = true;
  mockFlags[MCP_FLAG] = true;
  useLabosAgentStore.setState({ isOpen: false, context: null, readsPage: true, chats: {}, session: null });
  useCurrentUserStore.setState({ currentUser: { uid: 'me-1' } as IUserInfo, isHydrated: true });
  act(() => useFeedbackDrawerStore.getState().actions.closeDrawer());
});

describe('LAB-3486: the launch bar promotes the LabOS agent', () => {
  it('uses a new one-time flag key, apart from the MCP bar', () => {
    expect(LABOS_AGENT_LAUNCH_BAR_FLAG).toBe(AGENT_FLAG);
  });

  it('shows a member with agent access the agent copy, the New pill and "Try it", and never the MCP bar', async () => {
    renderBar();

    expect(await screen.findByText(AGENT_TEXT)).toBeInTheDocument();
    expect(screen.getByText('New')).toBeInTheDocument();
    expect(tryIt()).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
    expect(screen.queryByText(MCP_TEXT)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Set up now' })).not.toBeInTheDocument();
    // The agent bar sends no mcp-hint-* events.
    expect(mockMcpAnalytics.onHintShown).not.toHaveBeenCalled();
  });

  it('shows the agent bar to a member with agent access who has an MCP connection', async () => {
    mockMcpConnected = true;
    renderBar();
    expect(await screen.findByText(AGENT_TEXT)).toBeInTheDocument();
  });

  it('shows the agent bar once to a member who closed the MCP bar', async () => {
    mockFlags[MCP_FLAG] = false;
    renderBar();
    expect(await screen.findByText(AGENT_TEXT)).toBeInTheDocument();
  });

  it('keeps the MCP bar, as before, for a member without agent access', async () => {
    getAccess.mockResolvedValue({ enabled: false });
    renderBar();

    expect(await screen.findByText(MCP_TEXT)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Set up now' })).toBeInTheDocument();
    expect(screen.queryByText(AGENT_TEXT)).not.toBeInTheDocument();
    expect(mockMcpAnalytics.onHintShown).toHaveBeenCalledWith({ context: 'launch_bar', connected: false });
  });

  it("keeps the MCP bar with the agent gate off (localStorage['labos-agent'] = 'off')", async () => {
    window.localStorage.setItem('labos-agent', 'off');
    renderBar();

    expect(screen.getByText(MCP_TEXT)).toBeInTheDocument();
    expect(getAccess).not.toHaveBeenCalled();
  });

  it('shows no MCP bar to a member with agent access who closed the agent bar', async () => {
    mockFlags[AGENT_FLAG] = false;
    const { container } = renderBar();
    await act(async () => {});

    expect(getAccess).toHaveBeenCalled();
    expect(container).toBeEmptyDOMElement();
    expect(mockMcpAnalytics.onHintShown).not.toHaveBeenCalled();
  });

  it('renders nothing while GET /access has not answered', async () => {
    getAccess.mockReturnValue(new Promise(() => {}));
    const { container } = renderBar();
    await act(async () => {});

    expect(container).toBeEmptyDOMElement();
    expect(mockMcpAnalytics.onHintShown).not.toHaveBeenCalled();
  });

  it('renders nothing while the member store is not hydrated', async () => {
    useCurrentUserStore.setState({ currentUser: null, isHydrated: false });
    const { container } = renderBar();
    await act(async () => {});

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing while the agent bar flag is not known', async () => {
    mockFlags[AGENT_FLAG] = undefined;
    const { container } = renderBar();
    await act(async () => {});

    expect(getAccess).toHaveBeenCalled();
    expect(container).toBeEmptyDOMElement();
  });

  it('"Try it" opens the agent on the current page with the launch-bar entry point, and keeps the bar', async () => {
    renderBar();
    fireEvent.click(await screen.findByRole('button', { name: 'Try it' }));

    const state = useLabosAgentStore.getState();
    expect(state.isOpen).toBe(true);
    expect(state.context).toEqual({ page: 'member', memberUid: 'm-2', label: 'Member profile' });
    expect(state.session?.entryPoint).toBe('launch-bar');
    expect(mockPush).not.toHaveBeenCalled();
    // Only ✕ closes the bar, as on the MCP bar.
    expect(mockDismiss[AGENT_FLAG]).not.toHaveBeenCalled();
    expect(screen.getByText(AGENT_TEXT)).toBeInTheDocument();
    expect(mockMcpAnalytics.onHintConnectClicked).not.toHaveBeenCalled();
  });

  it('"Try it" closes the feedback drawer, as the corner does', async () => {
    act(() => useFeedbackDrawerStore.getState().actions.openDrawer());
    renderBar();
    fireEvent.click(await screen.findByRole('button', { name: 'Try it' }));

    expect(useFeedbackDrawerStore.getState().open).toBe(false);
    expect(useLabosAgentStore.getState().isOpen).toBe(true);
  });

  it('"Try it" on a page the agent cannot read opens it locked, with no context', async () => {
    goTo('/settings/email');
    renderBar();
    fireEvent.click(await screen.findByRole('button', { name: 'Try it' }));

    const state = useLabosAgentStore.getState();
    expect(state.isOpen).toBe(true);
    expect(state.context).toBeNull();
    expect(state.pageLocked).toBe(true);
  });

  it('"Try it" on AI agent chat focuses the page composer and opens no panel', async () => {
    goTo('/ai-search');
    const onFocus = jest.fn();
    document.addEventListener(LABOS_AGENT_PAGE_FOCUS_EVENT, onFocus);
    renderBar();
    fireEvent.click(await screen.findByRole('button', { name: 'Try it' }));
    document.removeEventListener(LABOS_AGENT_PAGE_FOCUS_EVENT, onFocus);

    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(useLabosAgentStore.getState().isOpen).toBe(false);
  });

  it('✕ writes the new key only, and sends no mcp-hint-* event', async () => {
    renderBar();
    fireEvent.click(await screen.findByRole('button', { name: 'Close' }));

    expect(mockDismiss[AGENT_FLAG]).toHaveBeenCalledTimes(1);
    expect(mockDismiss[MCP_FLAG]?.mock.calls.length ?? 0).toBe(0);
    expect(mockMcpAnalytics.onHintDismissed).not.toHaveBeenCalled();
  });
});
