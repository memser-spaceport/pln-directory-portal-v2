import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import type { LabosAgentChatResponse, LabosAgentClient } from '@/types/labos-agent.types';
import { mockMentions } from '@/services/labos-agent/labos-agent.mock';
import { LabosAgentError } from '@/services/labos-agent/labos-agent.errors';
import { formatResetTime } from '@/services/labos-agent/labos-agent.rate-limit';

/**
 * LAB-3457: AI agent chat runs on the agent for members inside the gate. The real page, store, composer hook, turn
 * and analytics run; C1, C4, PostHog and the page's own neighbours (title bar, MCP hint, today's page) are mocked.
 */
const capture = jest.fn();
jest.mock('posthog-js/react', () => ({
  usePostHog: () => ({ capture: (...args: unknown[]) => capture(...args) }),
}));

const chat = jest.fn();
const searchMentions = jest.fn();
const getAccess = jest.fn(async () => ({ enabled: true }));
const client: LabosAgentClient = { chat, confirmAction: jest.fn(), getAccess, searchMentions };
jest.mock('@/services/labos-agent/labos-agent.service', () => ({
  ...jest.requireActual('@/services/labos-agent/labos-agent.service'),
  getLabosAgentClient: () => client,
}));
jest.mock('@/services/labos-agent/labos-agent.access', () => ({
  getLabosAgentAccess: () => client.getAccess(),
}));

jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));
const canRequestIntro = jest.fn(() => false);
jest.mock('@/services/intro-requests/hooks/useIntroRequestEligibility', () => ({
  useIntroRequestEligibility: () => ({ canRequest: canRequestIntro(), isResolved: true }),
}));
// LAB-3492: the agent's new chat reads no news prompts; the mock still has some, so a "Try asking" block would show.
const newsPrompts = jest.fn(() => ({
  data: [
    { uid: 'p1', question: 'Question one?' },
    { uid: 'p2', question: 'Question two?' },
  ],
}));
jest.mock('@/services/team-news/hooks/useTeamNewsPrompts', () => ({
  useTeamNewsPrompts: () => newsPrompts(),
}));
// The real request prompts, unless a test asks for none.
const noRequestPrompts = { on: false };
jest.mock('@/services/labos-agent/labos-agent.page', () => {
  const actual = jest.requireActual('@/services/labos-agent/labos-agent.page');
  return {
    ...actual,
    labosAgentRequestPrompts: (...args: Parameters<typeof actual.labosAgentRequestPrompts>) =>
      noRequestPrompts.on ? [] : actual.labosAgentRequestPrompts(...args),
  };
});
jest.mock('@/components/common/Markdown', () => ({
  Markdown: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}));
jest.mock('@/components/core/mcp-hints/McpHint', () => ({ McpHint: () => null }));
jest.mock('@/components/page/husky/hooks/useSidebar', () => ({
  useSidebar: () => ({ toggleSidebar: jest.fn(), state: 'expanded', isMobile: false }),
}));
jest.mock('@/components/page/husky/Chat/components/ChatTitleBar', () => ({
  ChatTitleBar: ({ chat: shown }: { chat?: { title: string; threadId?: string } }) => (
    <div data-testid="title-bar" data-thread-id={shown?.threadId ?? ''}>
      {shown?.title ?? ''}
    </div>
  ),
}));
jest.mock('@/components/page/husky/ChatContainer', () => ({
  ChatContainer: ({ isLoggedIn }: { isLoggedIn: boolean }) => (
    <div data-testid="husky-page" data-logged-in={String(isLoggedIn)} />
  ),
}));

import { AiSearchPageBody } from '@/components/page/husky/AiSearchPageBody/AiSearchPageBody';
import { AgentChat } from '@/components/page/husky/AgentChat/AgentChat';
import { useCurrentUserStore } from '@/services/auth/store';
import { useLabosAgentStore } from '@/services/labos-agent/store';
import type { IUserInfo } from '@/types/shared.types';

const answer: LabosAgentChatResponse = {
  steps: ['Searching the directory'],
  content: 'Three teams work on storage.',
  sources: [],
  sourceRefs: [],
  followUpQuestions: ['Which one is hiring?'],
  actions: [],
  proposals: [],
  drafts: [],
};

const signIn = (user: Partial<IUserInfo> = {}) =>
  act(() => useCurrentUserStore.getState().actions.setCurrentUser({ uid: 'viewer-1', ...user } as IUserInfo));

const wrap = (ui: React.ReactElement) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return { qc, ...render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>) };
};

const field = () => screen.getByLabelText('Message the agent') as HTMLTextAreaElement;
const type = (input: HTMLTextAreaElement, value: string) =>
  fireEvent.change(input, { target: { value, selectionStart: value.length, selectionEnd: value.length } });

describe('LAB-3457: AI agent chat on the agent', () => {
  beforeEach(() => {
    chat.mockReset();
    chat.mockResolvedValue(answer);
    searchMentions.mockReset();
    searchMentions.mockImplementation(async (query) => mockMentions(query));
    getAccess.mockReset();
    getAccess.mockResolvedValue({ enabled: true });
    capture.mockReset();
    canRequestIntro.mockReturnValue(false);
    newsPrompts.mockClear();
    noRequestPrompts.on = false;
    window.localStorage.clear();
    useLabosAgentStore.setState({ chats: {}, session: null, pageSession: null, sentIntroTargets: {} });
    useCurrentUserStore.setState({ currentUser: null, isHydrated: true });
  });

  describe('the gate switch', () => {
    it('signed out keeps today’s page and never asks the gate', async () => {
      wrap(<AiSearchPageBody isLoggedIn={false} />);
      expect(screen.getByTestId('husky-page')).toHaveAttribute('data-logged-in', 'false');
      expect(getAccess).not.toHaveBeenCalled();
    });

    it('a member inside the gate gets the agent page, not today’s page', async () => {
      signIn();
      wrap(<AiSearchPageBody isLoggedIn />);
      expect(await screen.findByLabelText('Message the agent')).toBeInTheDocument();
      expect(screen.queryByTestId('husky-page')).not.toBeInTheDocument();
    });

    it('a member outside the gate keeps today’s page', async () => {
      getAccess.mockResolvedValue({ enabled: false });
      signIn();
      wrap(<AiSearchPageBody isLoggedIn />);
      expect(await screen.findByTestId('husky-page')).toHaveAttribute('data-logged-in', 'true');
      expect(screen.queryByLabelText('Message the agent')).not.toBeInTheDocument();
    });

    it('shows neither page while the gate has not answered, so today’s page reads no handed-over question', async () => {
      getAccess.mockImplementation(() => new Promise(() => {}));
      signIn();
      wrap(<AiSearchPageBody isLoggedIn />);
      await waitFor(() => expect(getAccess).toHaveBeenCalled());
      expect(screen.queryByTestId('husky-page')).not.toBeInTheDocument();
      expect(screen.queryByLabelText('Message the agent')).not.toBeInTheDocument();
    });

    it('LAB-3783: a failed first check with a good retry never mounts today’s page', async () => {
      getAccess.mockRejectedValueOnce(new Error('down'));
      const todaysPage = jest.fn();
      const seen = new MutationObserver(() => screen.queryByTestId('husky-page') && todaysPage());
      seen.observe(document.body, { childList: true, subtree: true });
      signIn();
      wrap(<AiSearchPageBody isLoggedIn />);
      expect(await screen.findByLabelText('Message the agent', undefined, { timeout: 3000 })).toBeInTheDocument();
      seen.disconnect();
      expect(getAccess).toHaveBeenCalledTimes(2);
      expect(todaysPage).not.toHaveBeenCalled();
    });

    it('LAB-3783: after one failed retry, today’s page shows within 2 s, and stays while a later check runs', async () => {
      getAccess.mockRejectedValue(new Error('down'));
      signIn();
      const { qc } = wrap(<AiSearchPageBody isLoggedIn />);
      const page = await screen.findByTestId('husky-page', undefined, { timeout: 2000 });
      expect(getAccess).toHaveBeenCalledTimes(2);

      getAccess.mockImplementation(() => new Promise(() => {}));
      await act(async () => {
        void qc.refetchQueries();
        await new Promise((resolve) => setTimeout(resolve, 20));
      });
      expect(getAccess).toHaveBeenCalledTimes(3);
      expect(screen.getByTestId('husky-page')).toBe(page);
    });

    it('localStorage labos-agent=off keeps today’s page for a member', async () => {
      window.localStorage.setItem('labos-agent', 'off');
      signIn();
      wrap(<AiSearchPageBody isLoggedIn />);
      expect(await screen.findByTestId('husky-page')).toBeInTheDocument();
    });
  });

  describe('the new chat', () => {
    it('has the agent placeholder, the new line and the request prompts with no heading and no Try asking', () => {
      signIn();
      wrap(<AgentChat />);
      expect(field()).toHaveAttribute('placeholder', 'Ask, request an intro, or type @');
      expect(screen.getByRole('heading', { name: 'Explore Protocol Labs with AI Agent' })).toBeInTheDocument();
      expect(screen.getByTestId('chat-home-scope')).toHaveTextContent('Ask about the network, or make a request.');
      // LAB-3492: one list, its rows are the only thing in it.
      const prompts = screen.getByTestId('agent-chat-prompts');
      expect(prompts.tagName).toBe('UL');
      expect(
        within(prompts)
          .getAllByRole('button')
          .map((b) => b.textContent),
      ).toEqual(['Update my profile']);
      expect(prompts).toHaveTextContent(/^Update my profile$/);
      expect(screen.queryByText('Try asking')).not.toBeInTheDocument();
      expect(screen.queryByText('Make a request')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Question one?' })).not.toBeInTheDocument();
      expect(newsPrompts).not.toHaveBeenCalled();
    });

    it('shows no list when the member has no request prompt', () => {
      noRequestPrompts.on = true;
      signIn();
      wrap(<AgentChat />);
      expect(field()).toBeInTheDocument();
      expect(screen.queryByTestId('agent-chat-prompts')).not.toBeInTheDocument();
      expect(screen.queryByText('Make a request')).not.toBeInTheDocument();
    });

    it('a Team Admin gets the team request too (LAB-3816)', () => {
      signIn({ leadingTeams: [], adminTeams: ['team-1'], mainTeamName: 'Lattice Compute' });
      wrap(<AgentChat />);
      expect(screen.getByRole('button', { name: 'Update Lattice Compute’s profile from its website' })).toBeVisible();
    });

    it('a member who can request intros, and leads a team, gets intro, team and profile requests', () => {
      canRequestIntro.mockReturnValue(true);
      signIn({ leadingTeams: ['team-1'], mainTeamName: 'Lattice Compute' });
      wrap(<AgentChat />);
      const prompts = screen.getByTestId('agent-chat-prompts');
      expect(
        within(prompts)
          .getAllByRole('button')
          .map((b) => b.textContent),
      ).toEqual([
        "I need intros to founders who raised a Series A this year, I'm planning a fundraise",
        'Update Lattice Compute’s profile from its website',
        'Update my profile',
      ]);
    });

    it('a member who can’t request intros gets no intro request', () => {
      signIn();
      wrap(<AgentChat />);
      const prompts = screen.getByTestId('agent-chat-prompts');
      expect(within(prompts).queryByRole('button', { name: /intros/ })).not.toBeInTheDocument();
      expect(within(prompts).getByRole('button', { name: 'Update my profile' })).toBeInTheDocument();
    });
  });

  describe('a message', () => {
    it('goes to the agent (C1) with the page’s thread id, and the answer shows steps, sources and follow-ups', async () => {
      signIn();
      wrap(<AgentChat />);
      type(field(), 'Which teams work on decentralized storage?');
      fireEvent.keyDown(field(), { key: 'Enter' });

      expect(await screen.findByText('Three teams work on storage.')).toBeInTheDocument();
      expect(chat).toHaveBeenCalledTimes(1);
      const [request] = chat.mock.calls[0];
      expect(request.message).toBe('Which teams work on decentralized storage?');
      const key = Object.keys(useLabosAgentStore.getState().chats)[0];
      expect(key).toBe(`ai-search:${request.threadId}`);
      expect(request.context).toBeUndefined();
      // The finished turn is saved in the thread, for the shared history.
      expect(request.persist).toBe(true);
      const chatState = useLabosAgentStore.getState().chats[key];
      expect(chatState.turns[0].savedIn).toBe(request.threadId);
      expect(screen.getByRole('button', { name: /Worked for \d+s · 1 step/ })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Which one is hiring?' })).toBeInTheDocument();
      expect(screen.getByTestId('title-bar')).toHaveTextContent('Which teams work on decentralized storage?');
    });

    it('LAB-3358: the daily limit says when to ask again, with no Retry, and the composer still sends', async () => {
      const resetAt = '2026-12-02T00:00:00.000Z';
      chat.mockRejectedValueOnce(
        Object.assign(new LabosAgentError(429, 'RATE_LIMITED', 'Limit'), { limit: 50, resetAt }),
      );
      signIn();
      wrap(<AgentChat />);
      type(field(), 'Which teams work on storage?');
      fireEvent.keyDown(field(), { key: 'Enter' });

      expect(await screen.findByRole('alert')).toHaveTextContent(
        `You've reached today's limit of 50 messages to the agent. You can ask again after ${formatResetTime(new Date(resetAt), new Date())}.`,
      );
      expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();

      type(field(), 'And which one is hiring?');
      fireEvent.keyDown(field(), { key: 'Enter' });
      expect(await screen.findByText('Three teams work on storage.')).toBeInTheDocument();
      expect(chat).toHaveBeenCalledTimes(2);
    });

    it('LAB-3358: a 5xx keeps the plain message and Retry', async () => {
      chat.mockRejectedValueOnce(new LabosAgentError(503, 'UNKNOWN', 'Down'));
      signIn();
      wrap(<AgentChat />);
      type(field(), 'Which teams work on storage?');
      fireEvent.keyDown(field(), { key: 'Enter' });

      expect(await screen.findByRole('alert')).toHaveTextContent('The agent did not finish the answer.');
      expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    });

    it('Ctrl/⌘ J on this page (the corner event) puts focus in the composer, on a new chat and in a thread', async () => {
      signIn();
      wrap(<AgentChat />);
      const before = field();
      before.blur();
      act(() => {
        document.dispatchEvent(new CustomEvent('labos-agent-page-focus'));
      });
      expect(document.activeElement).toBe(before);

      type(field(), 'Which teams work on decentralized storage?');
      fireEvent.keyDown(field(), { key: 'Enter' });
      await screen.findByText('Three teams work on storage.');
      field().blur();
      act(() => {
        document.dispatchEvent(new CustomEvent('labos-agent-page-focus'));
      });
      expect(document.activeElement).toBe(field());
    });

    it('a saved chat tells the rail its thread and gives the title bar its id (Delete)', async () => {
      const announced = jest.fn();
      const listen = (e: Event) => announced((e as CustomEvent).detail);
      document.addEventListener('refresh-husky-history', listen);
      signIn();
      wrap(<AgentChat />);
      type(field(), 'Which teams work on decentralized storage?');
      fireEvent.keyDown(field(), { key: 'Enter' });

      await screen.findByText('Three teams work on storage.');
      const { threadId } = chat.mock.calls[0][0];
      expect(announced).toHaveBeenCalledWith({ openThreadId: threadId });
      expect(screen.getByTestId('title-bar')).toHaveAttribute('data-thread-id', threadId);
      document.removeEventListener('refresh-husky-history', listen);
    });

    it('C1 THREAD_NOT_FOUND before the stream: the message goes again once, in a new thread', async () => {
      chat.mockRejectedValueOnce(new LabosAgentError(404, 'THREAD_NOT_FOUND', 'No'));
      signIn();
      wrap(<AgentChat />);
      type(field(), 'Which teams work on decentralized storage?');
      fireEvent.keyDown(field(), { key: 'Enter' });

      expect(await screen.findByText('Three teams work on storage.')).toBeInTheDocument();
      expect(chat).toHaveBeenCalledTimes(2);
      const [first, second] = chat.mock.calls.map(([r]) => r);
      expect(second.threadId).not.toBe(first.threadId);
      expect(second.chatId).toBe(first.chatId);
      expect(second.message).toBe(first.message);
      const chatState = Object.values(useLabosAgentStore.getState().chats)[0];
      expect(chatState.threadId).toBe(second.threadId);
      expect(chatState.turns).toHaveLength(1);
      expect(chatState.turns[0].savedIn).toBe(second.threadId);
    });

    it('a second THREAD_NOT_FOUND shows the error, with no third call', async () => {
      chat.mockRejectedValue(new LabosAgentError(404, 'THREAD_NOT_FOUND', 'No'));
      signIn();
      wrap(<AgentChat />);
      type(field(), 'Which teams work on decentralized storage?');
      fireEvent.keyDown(field(), { key: 'Enter' });

      await waitFor(() =>
        expect(Object.values(useLabosAgentStore.getState().chats)[0]?.turns[0]?.status).toBe('error'),
      );
      expect(chat).toHaveBeenCalledTimes(2);
      expect(Object.values(useLabosAgentStore.getState().chats)[0].turns[0].savedIn).toBeUndefined();
    });

    it('sends agent-message-sent with surface page, in the page’s own session', async () => {
      signIn();
      wrap(<AgentChat />);
      type(field(), 'Hello');
      fireEvent.keyDown(field(), { key: 'Enter' });
      await screen.findByText('Three teams work on storage.');

      const sent = capture.mock.calls.find(([event]) => event === 'agent-message-sent');
      expect(sent?.[1]).toMatchObject({ surface: 'page', entryPoint: 'ai-search-page', turnIndex: 1 });
      expect(sent?.[1].conversationId).toBe(useLabosAgentStore.getState().pageSession?.conversationId);
      expect(useLabosAgentStore.getState().session).toBeNull();
      expect(useLabosAgentStore.getState().pageSession?.turnCount).toBe(1);
    });

    it('LAB-3485: the answer shows its sources as one pill, and opening it sends agent-sources-opened with surface page', async () => {
      chat.mockResolvedValue({
        ...answer,
        sources: ['https://example.com/a'],
        sourceRefs: [{ type: 'team', title: 'Textile', directoryLink: '/teams/t-1' }],
      });
      signIn();
      wrap(<AgentChat />);
      type(field(), 'Hello');
      fireEvent.keyDown(field(), { key: 'Enter' });
      await screen.findByText('Three teams work on storage.');
      expect(screen.queryByText('Textile')).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: '2 sources' }));
      const list = await screen.findByRole('dialog');
      expect(within(list).getAllByRole('link')).toHaveLength(2);
      const opened = capture.mock.calls.filter(([event]) => event === 'agent-sources-opened');
      expect(opened).toHaveLength(1);
      expect(opened[0][1]).toMatchObject({ sourceCount: 2, surface: 'page', entryPoint: 'ai-search-page' });
    });

    it('the Profile suggestion fills the field without sending', async () => {
      signIn();
      wrap(<AgentChat />);
      fireEvent.click(screen.getByRole('button', { name: 'Update my profile' }));
      expect(field()).toHaveValue('Update my profile: ');
      expect(field()).toHaveFocus();
      expect(field().selectionStart).toBe('Update my profile: '.length);
      await act(async () => {});
      expect(chat).not.toHaveBeenCalled();
    });

    it('a picked team prompt still sends at once', async () => {
      signIn({ leadingTeams: ['team-1'], mainTeamName: 'Lattice Compute' });
      wrap(<AgentChat />);
      fireEvent.click(screen.getByRole('button', { name: 'Update Lattice Compute’s profile from its website' }));
      await waitFor(() => expect(chat).toHaveBeenCalledTimes(1));
      expect(chat.mock.calls[0][0].message).toBe('Update Lattice Compute’s profile from its website');
    });

    it('the field becomes Stop while the answer streams, and Stop ends the turn', async () => {
      chat.mockImplementation(() => new Promise(() => {}));
      signIn();
      wrap(<AgentChat />);
      type(field(), 'Long question');
      fireEvent.keyDown(field(), { key: 'Enter' });
      const stopButton = await screen.findByRole('button', { name: 'Stop answering' });
      fireEvent.click(stopButton);
      expect(await screen.findByText('Stopped')).toBeInTheDocument();
    });

    it('caps the field at 2000 characters', () => {
      signIn();
      wrap(<AgentChat />);
      expect(field()).toHaveAttribute('maxLength', '2000');
    });

    it('a question handed over in localStorage.input goes to the agent once', async () => {
      window.localStorage.setItem('input', 'Who works on IPFS?');
      signIn();
      wrap(<AgentChat />);
      await waitFor(() => expect(chat).toHaveBeenCalledTimes(1));
      expect(chat.mock.calls[0][0].message).toBe('Who works on IPFS?');
      expect(window.localStorage.getItem('input')).toBeNull();
    });
  });

  describe('@mentions', () => {
    it('@ opens the agent’s picker; a pick writes @name and puts a chip inside the field; the send carries it', async () => {
      signIn();
      wrap(<AgentChat />);
      type(field(), 'Tell me about @ad');
      const option = await screen.findByRole('option', { name: /Ada Mock/ });
      fireEvent.click(option);

      expect(field().value).toBe('Tell me about @Ada Mock ');
      const chips = screen.getByRole('group', { name: 'What the agent reads' });
      expect(within(chips).getByText('Ada Mock')).toBeInTheDocument();
      // Inside the field: the chip row sits in the composer box, with the textarea.
      expect(screen.getByTestId('chat-composer')).toContainElement(chips);

      fireEvent.keyDown(field(), { key: 'Enter' });
      await waitFor(() => expect(chat).toHaveBeenCalledTimes(1));
      expect(chat.mock.calls[0][0].mentions).toEqual([expect.objectContaining({ type: 'member' })]);
      expect(screen.queryByRole('group', { name: 'What the agent reads' })).not.toBeInTheDocument();
    });

    it('Esc closes the picker and keeps the text', async () => {
      signIn();
      wrap(<AgentChat />);
      type(field(), '@ad');
      expect(await screen.findByRole('dialog', { name: 'Add context' })).toBeInTheDocument();
      fireEvent.keyDown(field(), { key: 'Escape' });
      expect(screen.queryByRole('dialog', { name: 'Add context' })).not.toBeInTheDocument();
      expect(field().value).toBe('@ad');
    });
  });
});
