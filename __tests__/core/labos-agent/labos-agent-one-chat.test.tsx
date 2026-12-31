import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import type {
  LabosAgentClient,
  LabosAgentDraft,
  LabosAgentHistoryClient,
  LabosAgentOpenContext,
  LabosAgentProposal,
  LabosAgentThread,
  LabosAgentTurn,
} from '@/types/labos-agent.types';

/*
 * LAB-3469 (one chat across pages), LAB-3471 (a reload keeps the chat) and LAB-3472 (Recent chats in the History
 * menu): the panel has one chat, the page chip follows the page, the chat's saved thread is kept per member and
 * loaded back after a reload, and a Recent chats row loads its thread the same way.
 */

const chat = jest.fn();
const getAccess = jest.fn();
const client: LabosAgentClient = { chat, confirmAction: jest.fn(), getAccess, searchMentions: jest.fn() };

jest.mock('@/services/labos-agent/labos-agent.service', () => ({
  ...jest.requireActual('@/services/labos-agent/labos-agent.service'),
  getLabosAgentClient: () => client,
}));
jest.mock('@/services/labos-agent/labos-agent.access', () => ({
  getLabosAgentAccess: () => client.getAccess(),
}));

const listThreads = jest.fn();
const getThread = jest.fn();
const history: LabosAgentHistoryClient = { listThreads, getThread, deleteThread: jest.fn(), confirmDraft: jest.fn() };
jest.mock('@/services/labos-agent/labos-agent.history', () => ({
  ...jest.requireActual('@/services/labos-agent/labos-agent.history'),
  getLabosAgentHistoryClient: () => history,
}));

jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));
jest.mock('@/services/intro-requests/hooks/useIntroRequestEligibility', () => ({
  useIntroRequestEligibility: () => ({ canRequest: false, isResolved: true }),
}));
jest.mock('@/components/common/Markdown', () => ({
  Markdown: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}));

let mockPathname = '/';
jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), prefetch: jest.fn() }),
}));

const capture = jest.fn();
jest.mock('posthog-js/react', () => ({
  usePostHog: () => ({ capture: (...args: unknown[]) => capture(...args) }),
}));
jest.mock('@/services/members/hooks/useGetMemberPreferences', () => ({
  useGetMemberPreferences: () => ({ data: { memberPreferences: { showFeedbackButton: true } }, isLoading: false }),
}));
jest.mock('@/services/members/hooks/useSetShowFeedbackButton', () => ({ useSetShowFeedbackButton: () => jest.fn() }));
jest.mock('@/ai-apps-bridge/font-cache', () => ({ scheduleFontCache: () => () => {} }));
jest.mock('@/components/page/ai-apps/components/GiveAiAppFeedbackDialog', () => ({
  GiveAiAppFeedbackDialog: () => null,
}));

import { GlobalFeedback } from '@/components/core/GlobalFeedback';
import { LabosAgentRoot } from '@/components/core/labos-agent/LabosAgentRoot/LabosAgentRoot';
import { useCurrentUserStore } from '@/services/auth/store';
import { LABOS_AGENT_PANEL_CHAT_KEY } from '@/services/labos-agent/constants';
import { introDraftFor } from '@/services/labos-agent/hooks/useLabosAgentChat';
import { LabosAgentError } from '@/services/labos-agent/labos-agent.errors';
import { normalizeThread } from '@/services/labos-agent/labos-agent.history';
import { loadPanelThread, panelThreadStorageKey } from '@/services/labos-agent/labos-agent.panel-thread';
import { recentChatWhen } from '@/services/labos-agent/labos-agent.recent-chats';
import { useLabosAgentStore } from '@/services/labos-agent/store';
import type { IUserInfo } from '@/types/shared.types';

const answer = {
  steps: ['Writing the answer'],
  content: 'Mock answer text',
  sources: [],
  sourceRefs: [],
  followUpQuestions: [],
  actions: [],
  proposals: [],
};

const PROMPT = 'What happened in the network this week?';
const ME = 'me-1';

const savedThread = (threadId: string, content = 'Old answer') =>
  normalizeThread(
    {
      threadId,
      title: 'About Protocol Labs',
      source: 'agent',
      createdAt: '2026-11-30T09:00:00.000Z',
      updatedAt: '2026-11-30T09:00:00.000Z',
      turns: [{ chatId: `c-${threadId}`, kind: 'agent', question: 'Tell me about Protocol Labs', content }],
    },
    threadId,
  );

function app() {
  return (
    <>
      <GlobalFeedback isLoggedIn />
      <LabosAgentRoot />
    </>
  );
}

function renderApp() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(<QueryClientProvider client={qc}>{app()}</QueryClientProvider>);
  return { ...view, rerenderApp: () => view.rerender(<QueryClientProvider client={qc}>{app()}</QueryClientProvider>) };
}

const signIn = (uid = ME) => act(() => useCurrentUserStore.getState().actions.setCurrentUser({ uid } as IUserInfo));

/** A client-side navigation: the URL and `usePathname` change, the app stays mounted. */
const goTo = (url: string) => {
  window.history.pushState({}, '', url);
  mockPathname = new URL(url, 'http://localhost').pathname;
};

const flush = () => act(async () => {});

async function openAgent() {
  fireEvent.click(await screen.findByRole('button', { name: 'Agent' }));
  return screen.getByRole('complementary', { name: 'Agent' });
}

const chipRow = () => screen.getByRole('group', { name: 'What the agent reads' });

async function sendText(text: string) {
  const composer = screen.getByRole('textbox', { name: 'Message the agent' });
  fireEvent.change(composer, { target: { value: text } });
  fireEvent.keyDown(composer, { key: 'Enter' });
  await waitFor(() => expect(chat.mock.calls.some(([req]) => req.message === text)).toBe(true));
  await flush();
}

const lastRequest = () => chat.mock.calls[chat.mock.calls.length - 1][0];
/** LAB-3749: the stored value is the thread and the time of the last activity. */
const stored = (uid = ME) =>
  JSON.parse(window.localStorage.getItem(panelThreadStorageKey(uid)) ?? 'null')?.threadId ?? null;
const store = (threadId: string, uid = ME) =>
  window.localStorage.setItem(panelThreadStorageKey(uid), JSON.stringify({ threadId, activeAt: Date.now() }));

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const panelTurns = () => useLabosAgentStore.getState().chats[LABOS_AGENT_PANEL_CHAT_KEY]?.turns ?? [];
const events = (name: string) => capture.mock.calls.filter(([event]) => event === name);
const open = (context: LabosAgentOpenContext | null, prefill?: string) =>
  act(() => useLabosAgentStore.getState().actions.openAgent({ context, prefill }));
const introTo = (uid: string, name: string): LabosAgentOpenContext => ({
  page: 'intro',
  introTarget: { type: 'member', uid },
  label: `Intro to ${name}`,
  entryPoint: 'member-header',
});

beforeEach(() => {
  capture.mockReset();
  chat.mockReset().mockResolvedValue(answer);
  getAccess.mockReset().mockResolvedValue({ enabled: true });
  listThreads.mockReset().mockResolvedValue({ page: 1, limit: 20, total: 0, items: [] });
  getThread.mockReset();
  window.localStorage.clear();
  goTo('/');
  useLabosAgentStore.setState({
    isOpen: false,
    context: null,
    readsPage: true,
    pageLocked: false,
    chats: {},
    panelOwner: null,
    panelLoad: null,
    panelActiveAt: null,
    panelRestored: false,
    panelDraft: null,
    sentIntroTargets: {},
    unreadablePages: {},
  });
  useCurrentUserStore.setState({ currentUser: null, isHydrated: true });
  window.localStorage.setItem('labos-agent', 'on');
  signIn();
});

describe('LAB-3469: one chat across pages', () => {
  it('keeps the chat from Home to a team page; the chip and the C1 context follow the page', async () => {
    const { rerenderApp } = renderApp();
    await openAgent();
    expect(chipRow()).toHaveTextContent('ContextHome');
    fireEvent.click(screen.getByRole('button', { name: PROMPT }));
    expect(await screen.findByText('Mock answer text')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close agent' }));

    goTo('/teams/t-1');
    rerenderApp();
    await openAgent();

    expect(screen.getByText('Mock answer text')).toBeInTheDocument();
    expect(chipRow()).toHaveTextContent('ContextTeam page');
    await sendText('Who leads this team?');
    expect(chat).toHaveBeenCalledTimes(2);
    expect(lastRequest().threadId).toBe(chat.mock.calls[0][0].threadId);
    expect(lastRequest().context).toEqual({ page: 'team', teamUid: 't-1' });
  });

  it('with the panel open, a new page moves the chip and keeps the chat; a query change only keeps the chip', async () => {
    const { rerenderApp } = renderApp();
    await openAgent();
    fireEvent.click(screen.getByRole('button', { name: PROMPT }));
    expect(await screen.findByText('Mock answer text')).toBeInTheDocument();

    // A news story opens over Home: same path, so the chip stays (Ask a follow-up closes the story the same way).
    goTo('/?news=n-1');
    rerenderApp();
    expect(chipRow()).toHaveTextContent('ContextHome');

    goTo('/members/m-9');
    rerenderApp();
    expect(chipRow()).toHaveTextContent('ContextMember profile');
    expect(screen.getByText('Mock answer text')).toBeInTheDocument();

    goTo('/settings/email');
    rerenderApp();
    expect(chipRow()).toHaveTextContent('Can’t read this page');
    await sendText('And what about events?');
    expect(lastRequest().context).toBeUndefined();
    expect(lastRequest().threadId).toBe(chat.mock.calls[0][0].threadId);
  });

  it('another member signing in on the same tab never sees the chat', async () => {
    renderApp();
    await openAgent();
    fireEvent.click(screen.getByRole('button', { name: PROMPT }));
    expect(await screen.findByText('Mock answer text')).toBeInTheDocument();

    signIn('me-2');
    await flush();
    expect(screen.queryByRole('complementary', { name: 'Agent' })).not.toBeInTheDocument();
    await openAgent();
    expect(screen.queryByText('Mock answer text')).not.toBeInTheDocument();
  });

  it('an intro for another target sends no introDraft of the waiting card; the same target does', () => {
    const waiting = { target: { type: 'member' as const, uid: 'm-a' }, text: 'Hi A' };
    expect(introDraftFor(waiting, { page: 'intro', introTarget: { type: 'member', uid: 'm-b' } })).toBeUndefined();
    expect(introDraftFor(waiting, { page: 'intro', introTarget: { type: 'team', uid: 'm-a' } })).toBeUndefined();
    expect(introDraftFor(waiting, { page: 'intro', introTarget: { type: 'member', uid: 'm-a' } })).toBe(waiting);
    expect(introDraftFor(waiting, { page: 'team', teamUid: 't-1' })).toBe(waiting);
    expect(introDraftFor(waiting, undefined)).toBe(waiting);
    expect(introDraftFor(undefined, { page: 'home' })).toBeUndefined();
  });
});

describe('LAB-3471: a reload keeps the chat', () => {
  it("keeps the saved thread id under the member's uid, and New chat forgets it", async () => {
    renderApp();
    await openAgent();
    fireEvent.click(screen.getByRole('button', { name: PROMPT }));
    expect(await screen.findByText('Mock answer text')).toBeInTheDocument();
    expect(stored()).toBe(chat.mock.calls[0][0].threadId);

    fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
    expect(stored()).toBeNull();
  });

  it('loads the saved thread on the first open after a reload, and the chat goes on in it', async () => {
    store('th-saved');
    getThread.mockResolvedValue(savedThread('th-saved'));
    renderApp();
    await openAgent();

    expect(await screen.findByText('Old answer')).toBeInTheDocument();
    expect(getThread).toHaveBeenCalledWith('th-saved');
    await sendText('And what next?');
    expect(lastRequest().threadId).toBe('th-saved');

    // Close and reopen: the chat stays, T2 is not read again.
    fireEvent.click(screen.getByRole('button', { name: 'Close agent' }));
    await openAgent();
    expect(screen.getByText('Old answer')).toBeInTheDocument();
    expect(getThread).toHaveBeenCalledTimes(1);
  });

  it("ignores another member's stored thread", async () => {
    store('th-theirs', 'someone-else');
    getThread.mockResolvedValue(savedThread('th-theirs', 'Their answer'));
    renderApp();
    await openAgent();
    await flush();

    expect(getThread).not.toHaveBeenCalled();
    expect(screen.queryByText('Their answer')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: PROMPT })).toBeInTheDocument();
  });

  it('THREAD_NOT_FOUND starts an empty chat and forgets the stored id', async () => {
    store('th-gone');
    getThread.mockRejectedValue(new LabosAgentError(404, 'THREAD_NOT_FOUND', 'Not found'));
    renderApp();
    await openAgent();
    await waitFor(() => expect(getThread).toHaveBeenCalledWith('th-gone'));
    await flush();

    expect(stored()).toBeNull();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: PROMPT })).toBeInTheDocument();
    await sendText('Hello again');
    expect(lastRequest().threadId).not.toBe('th-gone');
  });

  it('another failure says so, and Try again loads the thread', async () => {
    store('th-saved');
    getThread
      .mockRejectedValueOnce(new LabosAgentError(503, 'UNKNOWN', 'Down'))
      .mockResolvedValueOnce(savedThread('th-saved'));
    renderApp();
    await openAgent();

    expect(await screen.findByRole('alert')).toHaveTextContent('This chat could not be loaded.');
    expect(stored()).toBe('th-saved');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Old answer')).toBeInTheDocument();
  });
});

describe('LAB-3472: Recent chats in the History menu', () => {
  const now = new Date();
  const daysAgo = (n: number) => new Date(now.getTime() - n * 24 * 60 * 60 * 1000).toISOString();

  it('lists the chats with their dates, ends with All AI Agent chats, and a row loads that chat', async () => {
    listThreads.mockResolvedValue({
      page: 1,
      limit: 20,
      total: 2,
      items: [
        {
          threadId: 'th-a',
          title: 'Intros for the fundraise',
          source: 'agent',
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        },
        { threadId: 'th-b', title: 'My profile update', source: 'agent', createdAt: daysAgo(3), updatedAt: daysAgo(3) },
      ],
    });
    getThread.mockResolvedValue(savedThread('th-b', 'Profile answer'));
    renderApp();
    await openAgent();
    fireEvent.click(screen.getByRole('button', { name: PROMPT }));
    expect(await screen.findByText('Mock answer text')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Agent history' }));
    const menu = await screen.findByRole('menu');
    expect(within(menu).getByText('Recent chats')).toBeInTheDocument();
    await within(menu).findByText('Intros for the fundraise');
    const items = within(menu).getAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toEqual([
      'Intros for the fundraiseToday',
      'My profile update3 days ago',
      'All AI Agent chats',
    ]);
    expect(listThreads).toHaveBeenCalledWith({ page: 1, limit: 20 });

    fireEvent.click(items[1]);
    expect(await screen.findByText('Profile answer')).toBeInTheDocument();
    expect(getThread).toHaveBeenCalledWith('th-b');
    expect(screen.queryByText('Mock answer text')).not.toBeInTheDocument();
    expect(stored()).toBe('th-b');
    await sendText('Make it shorter');
    expect(lastRequest().threadId).toBe('th-b');
  });

  it('asks T1 only once the menu opens', async () => {
    renderApp();
    await openAgent();
    await flush();
    expect(listThreads).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Agent history' }));
    await waitFor(() => expect(listThreads).toHaveBeenCalled());
  });

  it('says when the list failed, and Try again asks again', async () => {
    listThreads.mockRejectedValueOnce(new LabosAgentError(503, 'UNKNOWN', 'Down')).mockResolvedValueOnce({
      page: 1,
      limit: 20,
      total: 1,
      items: [{ threadId: 'th-a', title: 'Intros for the fundraise', source: 'agent', createdAt: '', updatedAt: '' }],
    });
    renderApp();
    await openAgent();
    fireEvent.click(screen.getByRole('button', { name: 'Agent history' }));
    const menu = await screen.findByRole('menu');
    expect(await within(menu).findByText('Your chats could not be loaded.')).toBeInTheDocument();
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Try again' }));
    expect(await within(menu).findByText('Intros for the fundraise')).toBeInTheDocument();
  });

  it.each([
    [0, 'Today'],
    [1, 'Yesterday'],
    [3, '3 days ago'],
    [6, '6 days ago'],
    [7, 'Last week'],
    [13, 'Last week'],
  ])('a chat %i days old reads "%s"', (days, label) => {
    const at = new Date(2026, 10, 30, 12);
    expect(recentChatWhen(new Date(2026, 10, 30 - days, 9).toISOString(), at)).toBe(label);
  });

  it('an older chat shows its day, and a bad date shows nothing', () => {
    const at = new Date(2026, 10, 30, 12);
    expect(recentChatWhen(new Date(2026, 9, 2, 9).toISOString(), at)).toBe('Oct 2');
    expect(recentChatWhen(new Date(2025, 9, 2, 9).toISOString(), at)).toBe('Oct 2, 2025');
    expect(recentChatWhen('', at)).toBe('');
    expect(recentChatWhen('not a date', at)).toBe('');
  });
});

describe('LAB-3469 review: race, privacy and prefill guards', () => {
  const draftA: LabosAgentDraft = {
    draftId: 'dr_a',
    kind: 'intro',
    target: { type: 'member', uid: 'm-a', name: 'Ada' },
    text: 'Hi Ada, I lead fundraising at Acme and would like your advice.',
    minLength: 20,
    maxLength: 3500,
    source: 'agent',
  };
  const bio: LabosAgentProposal = {
    proposalId: 'ap_bio',
    tool: 'update_my_profile',
    title: 'Update your bio',
    targetType: 'member',
    changes: [{ field: 'bio', label: 'Bio', oldValue: 'Old bio', newValue: 'New bio' }],
  };

  it("a load that started for one member never writes that member's chat into the next member's panel", async () => {
    store('th-saved');
    const load = deferred<LabosAgentThread>();
    getThread.mockReturnValue(load.promise);
    renderApp();
    await openAgent();
    await waitFor(() => expect(getThread).toHaveBeenCalledWith('th-saved'));

    signIn('me-2');
    await flush();
    await act(async () => load.resolve(savedThread('th-saved')));

    expect(panelTurns()).toHaveLength(0);
    expect(stored('me-2')).toBeNull();
    await openAgent();
    expect(screen.queryByText('Old answer')).not.toBeInTheDocument();
  });

  it('a message sent while the saved chat loads ends the load: the chat goes on, a late failure shows nothing', async () => {
    store('th-saved');
    const load = deferred<LabosAgentThread>();
    getThread.mockReturnValue(load.promise);
    renderApp();
    await openAgent();
    await waitFor(() => expect(useLabosAgentStore.getState().panelLoad?.status).toBe('loading'));

    await sendText('Hello while it loads');
    expect(lastRequest().threadId).not.toBe('th-saved');
    expect(useLabosAgentStore.getState().panelLoad).toBeNull();

    await act(async () => load.reject(new LabosAgentError(503, 'UNKNOWN', 'Down')));
    expect(useLabosAgentStore.getState().panelLoad).toBeNull();
    expect(screen.getByText('Mock answer text')).toBeInTheDocument();
  });

  it('a load that finds turns in the chat drops its answer and keeps the turns', async () => {
    useLabosAgentStore.setState({ panelOwner: ME });
    const load = deferred<LabosAgentThread>();
    getThread.mockReturnValue(load.promise);
    const pending = loadPanelThread('th-saved', ME);
    const live: LabosAgentTurn = {
      id: 'live',
      message: 'A live question',
      status: 'done',
      steps: [],
      content: 'A live answer',
      sources: [],
      sourceRefs: [],
      followUpQuestions: [],
      proposals: [],
      cards: {},
      drafts: [],
      draftCards: {},
      startedAt: 0,
    };
    act(() => useLabosAgentStore.getState().actions.updateTurns(LABOS_AGENT_PANEL_CHAT_KEY, () => [live]));

    load.resolve(savedThread('th-saved'));
    await act(async () => pending);

    expect(panelTurns().map((t) => t.message)).toEqual(['A live question']);
    expect(stored()).toBeNull();
    expect(useLabosAgentStore.getState().panelLoad).toBeNull();
  });

  it('a member change stops the stream of the member before', async () => {
    let signal: AbortSignal | undefined;
    chat.mockImplementation((_req, opts: { signal?: AbortSignal }) => {
      signal = opts.signal;
      return new Promise(() => {});
    });
    renderApp();
    await openAgent();
    fireEvent.click(screen.getByRole('button', { name: PROMPT }));
    await waitFor(() => expect(signal).toBeDefined());
    expect(signal?.aborted).toBe(false);

    signIn('me-2');
    await flush();

    expect(signal?.aborted).toBe(true);
  });

  it('a message sends the waiting intro card, but not with the intro page of another target', async () => {
    chat.mockResolvedValueOnce({ ...answer, drafts: [draftA] });
    renderApp();
    await openAgent();
    await sendText('Draft an intro to Ada');
    await sendText('Make it warmer');
    expect(lastRequest().introDraft).toEqual({ target: { type: 'member', uid: 'm-a' }, text: draftA.text });

    open(introTo('m-b', 'Bea'));
    await sendText('Help me write an intro request to Bea.');
    expect(lastRequest().context).toEqual({ page: 'intro', introTarget: { type: 'member', uid: 'm-b' } });
    expect(lastRequest().introDraft).toBeUndefined();
  });

  it('"Ask the agent" for another target replaces unsent text with its prefill; the same target keeps the text', async () => {
    renderApp();
    await openAgent();
    const composer = screen.getByRole('textbox', { name: 'Message the agent' }) as HTMLTextAreaElement;
    fireEvent.change(composer, { target: { value: 'half typed' } });

    open(introTo('m-b', 'Bea'), 'Help me write an intro request to Bea.');
    expect(composer).toHaveValue('Help me write an intro request to Bea.');
    expect(chipRow()).toHaveTextContent('Intro to Bea');

    fireEvent.change(composer, { target: { value: 'My own words for Bea' } });
    open(introTo('m-b', 'Bea'), 'Help me write an intro request to Bea.');
    expect(composer).toHaveValue('My own words for Bea');

    open(introTo('m-c', 'Cy'), 'Help me write an intro request to Cy.');
    expect(composer).toHaveValue('Help me write an intro request to Cy.');
  });

  it('a Recent chats row leaves the chat as New chat does: one agent-action-cancelled for a waiting card', async () => {
    chat.mockResolvedValue({ ...answer, proposals: [bio] });
    listThreads.mockResolvedValue({
      page: 1,
      limit: 20,
      total: 1,
      items: [{ threadId: 'th-b', title: 'My profile update', source: 'agent', createdAt: '', updatedAt: '' }],
    });
    getThread.mockResolvedValue(savedThread('th-b', 'Profile answer'));
    renderApp();
    await openAgent();
    fireEvent.click(screen.getByRole('button', { name: PROMPT }));
    expect(await screen.findByText('Mock answer text')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Agent history' }));
    const menu = await screen.findByRole('menu');
    fireEvent.click(await within(menu).findByText('My profile update'));
    expect(await screen.findByText('Profile answer')).toBeInTheDocument();

    expect(events('agent-action-cancelled')).toHaveLength(1);
  });
});
