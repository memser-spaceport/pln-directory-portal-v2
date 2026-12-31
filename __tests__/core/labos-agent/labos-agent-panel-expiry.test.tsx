import { act, fireEvent, render, renderHook, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import type {
  LabosAgentClient,
  LabosAgentDraft,
  LabosAgentHistoryClient,
  LabosAgentOpenContext,
  LabosAgentProposal,
} from '@/types/labos-agent.types';

/*
 * LAB-3749: the panel keeps its chat for 30 minutes since the last activity (a message sent, an answer finished, a
 * chat opened from History). The clock is Jest's: `later` moves the timers and `Date.now()` together.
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
const confirmDraft = jest.fn();
const history: LabosAgentHistoryClient = { listThreads, getThread, deleteThread: jest.fn(), confirmDraft };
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
import {
  LABOS_AGENT_PROFILE_FILL,
  LABOS_AGENT_PROFILE_PROMPT,
  labosAgentPageChatKey,
} from '@/services/labos-agent/constants';
import { useLabosAgentChat } from '@/services/labos-agent/hooks/useLabosAgentChat';
import { LabosAgentError } from '@/services/labos-agent/labos-agent.errors';
import { normalizeThread } from '@/services/labos-agent/labos-agent.history';
import { panelThreadStorageKey } from '@/services/labos-agent/labos-agent.panel-thread';
import { useLabosAgentStore } from '@/services/labos-agent/store';
import type { IUserInfo } from '@/types/shared.types';

const MIN = 60 * 1000;
const START = Date.parse('2026-12-22T09:00:00.000Z');
const ME = 'me-1';
const PROMPT = 'What happened in the network this week?';

const answer = {
  steps: [],
  content: 'Mock answer text',
  sources: [],
  sourceRefs: [],
  followUpQuestions: [],
  actions: [],
  proposals: [],
};

const draft: LabosAgentDraft = {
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

const savedThread = (threadId: string, content = 'Old answer', extra: object = {}) =>
  normalizeThread(
    {
      threadId,
      title: 'About Protocol Labs',
      source: 'agent',
      createdAt: '2026-11-30T09:00:00.000Z',
      updatedAt: '2026-11-30T09:00:00.000Z',
      turns: [{ chatId: `c-${threadId}`, kind: 'agent', question: 'Tell me about it', content, ...extra }],
    },
    threadId,
  );

function renderApp() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <GlobalFeedback isLoggedIn />
      <LabosAgentRoot />
    </QueryClientProvider>,
  );
}

const flush = () => act(async () => void (await jest.advanceTimersByTimeAsync(0)));
const later = (ms: number) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));
const signIn = (uid = ME) => act(() => useCurrentUserStore.getState().actions.setCurrentUser({ uid } as IUserInfo));

const emptyStore = () =>
  useLabosAgentStore.setState({
    ...useLabosAgentStore.getInitialState(),
    actions: useLabosAgentStore.getState().actions,
  });

/** A page reload: the app mounts again with an empty store. localStorage stays. */
async function reload(view: { unmount: () => void }) {
  view.unmount();
  act(emptyStore);
  const next = renderApp();
  await flush();
  return next;
}

async function openAgent() {
  await flush();
  fireEvent.click(screen.getByRole('button', { name: 'Agent' }));
  await flush();
  return screen.getByRole('complementary', { name: 'Agent' });
}
const closeAgent = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Close agent' }));
  await flush();
};
const composer = () => screen.getByRole('textbox', { name: 'Message the agent' }) as HTMLTextAreaElement;
const type = (value: string) => fireEvent.change(composer(), { target: { value } });

async function sendText(text: string) {
  type(text);
  fireEvent.keyDown(composer(), { key: 'Enter' });
  await flush();
}
const isFresh = () => screen.queryByRole('button', { name: PROMPT }) !== null;
const lastRequest = () => chat.mock.calls[chat.mock.calls.length - 1][0];
const events = (name: string) => capture.mock.calls.filter(([event]) => event === name);
const stored = (uid = ME) => JSON.parse(window.localStorage.getItem(panelThreadStorageKey(uid)) ?? 'null');
const store = (threadId: string, activeAt: unknown, uid = ME) =>
  window.localStorage.setItem(panelThreadStorageKey(uid), JSON.stringify({ threadId, activeAt }));

const introTo = (uid: string): LabosAgentOpenContext => ({
  page: 'intro',
  introTarget: { type: 'member', uid },
  label: `Intro to ${uid}`,
  entryPoint: 'member-header',
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** Adds a page of the + picker as a mention chip. */
const addFirstPage = () => addPage(0);
async function addPage(index: number) {
  fireEvent.click(screen.getByRole('button', { name: 'Add context' }));
  await flush();
  fireEvent.click(within(screen.getByRole('group', { name: 'Pages' })).getAllByRole('option')[index]);
  await flush();
}

async function openFromHistory(title: string) {
  fireEvent.click(screen.getByRole('button', { name: 'Agent history' }));
  await flush();
  fireEvent.click(within(screen.getByRole('menu')).getByText(title));
  await flush();
}
const historyRow = (threadId: string, title: string) => ({
  page: 1,
  limit: 20,
  total: 1,
  items: [{ threadId, title, source: 'agent', createdAt: '', updatedAt: '' }],
});

beforeEach(() => {
  jest.useFakeTimers({ now: START });
  capture.mockReset();
  chat.mockReset().mockResolvedValue(answer);
  getAccess.mockReset().mockResolvedValue({ enabled: true });
  listThreads.mockReset().mockResolvedValue({ page: 1, limit: 20, total: 0, items: [] });
  getThread.mockReset().mockImplementation(async (id: string) => savedThread(id));
  confirmDraft.mockReset().mockResolvedValue({ draftId: 'dr_a', status: 'sent' });
  window.localStorage.clear();
  emptyStore();
  useCurrentUserStore.setState({ currentUser: null, isHydrated: true });
  window.localStorage.setItem('labos-agent', 'on');
  signIn();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('LAB-3749: the window, in a tab left open', () => {
  it('a reopen at 29:59 keeps the chat; at 30:00 it starts a fresh one in a new thread', async () => {
    renderApp();
    await openAgent();
    await sendText('First question');
    const thread = lastRequest().threadId;
    await closeAgent();

    await later(30 * MIN - 1);
    await openAgent();
    expect(screen.getByText('Mock answer text')).toBeInTheDocument();
    await closeAgent();

    // The reopen is no activity: one more millisecond ends the window.
    await later(1);
    await openAgent();
    expect(screen.queryByText('Mock answer text')).not.toBeInTheDocument();
    expect(isFresh()).toBe(true);
    expect(composer()).toHaveValue('');
    await sendText('Second question');
    expect(lastRequest().threadId).not.toBe(thread);
    expect(getThread).not.toHaveBeenCalled();
  });

  it('each message sent and each answer finished starts the 30 minutes again', async () => {
    renderApp();
    await openAgent();
    await sendText('First question');
    expect(stored()).toEqual({ threadId: lastRequest().threadId, activeAt: START });

    await later(20 * MIN);
    const slow = deferred<typeof answer>();
    chat.mockReturnValueOnce(slow.promise);
    await sendText('Second question');
    expect(stored().activeAt).toBe(START + 20 * MIN);

    await later(5 * MIN);
    await act(async () => slow.resolve({ ...answer, content: 'A slow answer' }));
    expect(stored().activeAt).toBe(START + 25 * MIN);
    await closeAgent();

    await later(29 * MIN);
    await openAgent();
    expect(screen.getByText('A slow answer')).toBeInTheDocument();
  });

  it('an open panel does not change, also after 30 minutes; the next message goes on in the same thread', async () => {
    renderApp();
    await openAgent();
    await sendText('First question');
    const thread = lastRequest().threadId;

    await later(45 * MIN);
    expect(screen.getByText('Mock answer text')).toBeInTheDocument();
    // "Ask the agent" on another page while the panel is open is no reopen.
    act(() => useLabosAgentStore.getState().actions.openAgent({ context: { page: 'home' } }));
    expect(screen.getByText('Mock answer text')).toBeInTheDocument();

    await sendText('Second question');
    expect(lastRequest().threadId).toBe(thread);
    await closeAgent();
    await openAgent();
    expect(screen.getAllByText('Mock answer text')).toHaveLength(2);
  });

  it('a chat opened from History counts from the moment it opened', async () => {
    listThreads.mockResolvedValue(historyRow('th-b', 'My profile update'));
    renderApp();
    await openAgent();
    await openFromHistory('My profile update');
    expect(screen.getByText('Old answer')).toBeInTheDocument();
    expect(stored()).toEqual({ threadId: 'th-b', activeAt: START });
    await closeAgent();

    await later(29 * MIN);
    await openAgent();
    expect(screen.getByText('Old answer')).toBeInTheDocument();
    await closeAgent();
    await later(MIN);
    await openAgent();
    expect(isFresh()).toBe(true);
    // The chat is not lost: History opens it again.
    await openFromHistory('My profile update');
    expect(screen.getByText('Old answer')).toBeInTheDocument();
  });

  it('the History row of the open chat is activity too', async () => {
    listThreads.mockResolvedValue(historyRow('th-b', 'My profile update'));
    renderApp();
    await openAgent();
    await openFromHistory('My profile update');
    await later(29 * MIN);
    await openFromHistory('My profile update');
    expect(getThread).toHaveBeenCalledTimes(1);
    expect(stored()).toEqual({ threadId: 'th-b', activeAt: START + 29 * MIN });
    await closeAgent();
    await later(2 * MIN);
    await openAgent();
    expect(screen.getByText('Old answer')).toBeInTheDocument();
  });
});

describe('LAB-3749: the window, after a reload', () => {
  it('restores the chat inside the window, and the restore itself is no activity', async () => {
    store('th-saved', START - 20 * MIN);
    const view = renderApp();
    await openAgent();
    expect(screen.getByText('Old answer')).toBeInTheDocument();
    expect(stored()).toEqual({ threadId: 'th-saved', activeAt: START - 20 * MIN });
    await closeAgent();

    await later(10 * MIN);
    await openAgent();
    expect(isFresh()).toBe(true);
    await reload(view);
    await openAgent();
    expect(isFresh()).toBe(true);
    expect(getThread).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['30 minutes old', JSON.stringify({ threadId: 'th-saved', activeAt: START - 30 * MIN })],
    ['the old format, with no time', 'th-saved'],
    ['no time', JSON.stringify({ threadId: 'th-saved' })],
    ['a time that is no number', JSON.stringify({ threadId: 'th-saved', activeAt: 'now' })],
    ['a null time', JSON.stringify({ threadId: 'th-saved', activeAt: null })],
    ['no thread', JSON.stringify({ activeAt: START })],
    ['a thread that is no text', JSON.stringify({ threadId: 7, activeAt: START })],
    ['null', 'null'],
    ['broken JSON', '{"threadId":"th-sa'],
    [
      'a time far in the future (the clock went back)',
      JSON.stringify({ threadId: 'th-saved', activeAt: START + 30 * MIN }),
    ],
  ])('starts fresh, with no error, for %s', async (_name, value) => {
    window.localStorage.setItem(panelThreadStorageKey(ME), value);
    renderApp();
    await openAgent();
    expect(getThread).not.toHaveBeenCalled();
    expect(isFresh()).toBe(true);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('keeps the chat when the clock went back a few minutes', async () => {
    store('th-saved', START + 5 * MIN);
    renderApp();
    await openAgent();
    expect(screen.getByText('Old answer')).toBeInTheDocument();
  });

  it('a chat that could not load is no reason to skip the window: 30 minutes later the panel is fresh', async () => {
    store('th-saved', START);
    getThread.mockRejectedValue(new LabosAgentError(503, 'UNKNOWN', 'Down'));
    renderApp();
    await openAgent();
    expect(screen.getByRole('alert')).toHaveTextContent('This chat could not be loaded.');
    await closeAgent();
    await later(10 * MIN);
    await openAgent();
    expect(screen.getByRole('alert')).toBeInTheDocument();
    await closeAgent();
    await later(20 * MIN);
    await openAgent();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(isFresh()).toBe(true);
  });

  it('Try again opens the chat: the 30 minutes start then', async () => {
    store('th-saved', START - 25 * MIN);
    getThread.mockRejectedValueOnce(new LabosAgentError(503, 'UNKNOWN', 'Down'));
    renderApp();
    await openAgent();
    await later(10 * MIN);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await flush();
    expect(screen.getByText('Old answer')).toBeInTheDocument();
    await closeAgent();
    await openAgent();
    expect(screen.getByText('Old answer')).toBeInTheDocument();
  });
});

describe('LAB-3749: nothing is cut', () => {
  it('a running answer keeps its chat past 30 minutes, and its end starts the window again', async () => {
    const slow = deferred<typeof answer>();
    chat.mockReturnValueOnce(slow.promise);
    renderApp();
    await openAgent();
    await sendText('A long question');
    await closeAgent();

    await later(40 * MIN);
    await openAgent();
    expect(screen.getByText('A long question')).toBeInTheDocument();
    await closeAgent();
    await act(async () => slow.resolve(answer));

    await later(29 * MIN);
    await openAgent();
    expect(screen.getByText('Mock answer text')).toBeInTheDocument();
  });

  it('unsent text stays through a close, and goes to the fresh chat after 30 minutes', async () => {
    renderApp();
    await openAgent();
    await sendText('First question');
    type('half typed');
    await closeAgent();
    await openAgent();
    expect(composer()).toHaveValue('half typed');
    await closeAgent();

    await later(31 * MIN);
    await openAgent();
    expect(isFresh()).toBe(true);
    expect(composer()).toHaveValue('half typed');
    await sendText('half typed, now sent');
    await closeAgent();
    await openAgent();
    expect(composer()).toHaveValue('');
  });

  it('"Ask the agent" for the same target keeps the unsent text; for another target its message replaces it', async () => {
    renderApp();
    await flush();
    const ask = async (uid: string) => {
      act(() =>
        useLabosAgentStore.getState().actions.openAgent({ context: introTo(uid), prefill: `Intro to ${uid}.` }),
      );
      await flush();
    };
    await ask('m-a');
    type('My own words for A');
    await closeAgent();
    await ask('m-a');
    expect(composer()).toHaveValue('My own words for A');
    await closeAgent();
    await ask('m-b');
    expect(composer()).toHaveValue('Intro to m-b.');
  });

  it("one member's unsent text never shows to the next member", async () => {
    renderApp();
    await openAgent();
    type('private words');
    signIn('me-2');
    await flush();
    await openAgent();
    expect(composer()).toHaveValue('');
  });

  it('a panel that closes after the member changed keeps nothing of the member before', () => {
    const { setPanelOwner, keepPanelDraft } = useLabosAgentStore.getState().actions;
    const words = { text: 'private words', chips: [], prefillKey: null, prefillText: null };
    act(() => setPanelOwner(ME));
    act(() => keepPanelDraft(ME, words));
    expect(useLabosAgentStore.getState().panelDraft).toEqual(words);
    act(() => setPanelOwner('me-2'));
    act(() => keepPanelDraft(ME, words));
    expect(useLabosAgentStore.getState().panelDraft).toBeNull();
  });

  it('a chat that still loads stays, and shows when it arrives', async () => {
    const load = deferred<ReturnType<typeof savedThread>>();
    getThread.mockReturnValue(load.promise);
    store('th-saved', START);
    renderApp();
    await openAgent();
    await closeAgent();
    await later(31 * MIN);
    await openAgent();
    expect(screen.getByText('Loading your chat…')).toBeInTheDocument();
    await act(async () => load.resolve(savedThread('th-saved')));
    expect(screen.getByText('Old answer')).toBeInTheDocument();
  });

  it('a last message with no saved answer is not in History: its text goes to the fresh composer', async () => {
    chat.mockRejectedValueOnce(new LabosAgentError(503, 'UNKNOWN', 'Down'));
    renderApp();
    await openAgent();
    await sendText('A question that failed');
    await closeAgent();
    await later(31 * MIN);
    await openAgent();
    expect(isFresh()).toBe(true);
    expect(composer()).toHaveValue('A question that failed');
  });

  it('the text a page 404 put back is not unsent text: a reopen starts empty, the fresh chat gets it', async () => {
    chat.mockRejectedValueOnce(new LabosAgentError(404, 'TEAM_NOT_FOUND', 'Not found.'));
    renderApp();
    await openAgent();
    await sendText('What does this team do?');
    expect(composer()).toHaveValue('What does this team do?');
    await closeAgent();
    await openAgent();
    expect(composer()).toHaveValue('');
    await closeAgent();
    await later(31 * MIN);
    await openAgent();
    expect(isFresh()).toBe(true);
    expect(composer()).toHaveValue('What does this team do?');
  });

  it('an untouched prefill is not unsent text: it goes at the close, but stays with a chip or a change', async () => {
    renderApp();
    await flush();
    const profile: LabosAgentOpenContext = { page: 'profile' };
    const fromLink = async () => {
      act(() => useLabosAgentStore.getState().actions.openAgent({ context: profile, prefill: 'Update my profile: ' }));
      await flush();
    };
    await fromLink();
    expect(composer()).toHaveValue('Update my profile: ');
    await closeAgent();
    await openAgent();
    expect(composer()).toHaveValue('');
    await closeAgent();

    await fromLink();
    await addFirstPage();
    await closeAgent();
    await openAgent();
    expect(composer()).toHaveValue('Update my profile: ');
    // The chip goes: only the prefill is left, so this close drops it.
    fireEvent.click(screen.getByRole('button', { name: /^Remove / }));
    await closeAgent();
    await openAgent();
    expect(composer()).toHaveValue('');
    await closeAgent();

    await fromLink();
    type('Update my profile: I moved to Berlin');
    await closeAgent();
    await openAgent();
    expect(composer()).toHaveValue('Update my profile: I moved to Berlin');
  });

  it('the untouched text of the "Update my profile" card is not unsent text', async () => {
    renderApp();
    await openAgent();
    fireEvent.click(screen.getByRole('button', { name: LABOS_AGENT_PROFILE_PROMPT }));
    expect(composer()).toHaveValue(LABOS_AGENT_PROFILE_FILL);
    await closeAgent();
    await openAgent();
    expect(composer()).toHaveValue('');
  });

  it('the text a page 404 put back stays when the member added a chip to it', async () => {
    chat.mockRejectedValueOnce(new LabosAgentError(404, 'TEAM_NOT_FOUND', 'Not found.'));
    renderApp();
    await openAgent();
    await sendText('What does this team do?');
    await addFirstPage();
    await closeAgent();
    await openAgent();
    expect(composer()).toHaveValue('What does this team do?');
    expect(screen.getByRole('button', { name: /^Remove / })).toBeInTheDocument();
  });

  it('a mention 404: the text and chips the panel put back go at the close, but stay when the member removed one', async () => {
    const failed = new LabosAgentError(404, 'MEMBER_NOT_FOUND', 'Not found.', undefined, undefined, 0);
    chat.mockRejectedValue(failed);
    renderApp();
    await openAgent();
    await addFirstPage();
    await sendText('Compare with this');
    expect(composer()).toHaveValue('Compare with this');
    expect(screen.getByRole('button', { name: /^Remove / })).toBeInTheDocument();
    await closeAgent();
    await openAgent();
    expect(composer()).toHaveValue('');
    expect(screen.queryByRole('button', { name: /^Remove / })).not.toBeInTheDocument();

    await addFirstPage();
    await sendText('Compare again');
    fireEvent.click(screen.getByRole('button', { name: /^Remove / }));
    await closeAgent();
    await openAgent();
    expect(composer()).toHaveValue('Compare again');
  });

  it('a mention 404: the text stays when the member put another chip in the place of the failed one', async () => {
    const failed = new LabosAgentError(404, 'MEMBER_NOT_FOUND', 'Not found.', undefined, undefined, 0);
    chat.mockRejectedValueOnce(failed);
    renderApp();
    await openAgent();
    await addPage(0);
    await sendText('Compare with this');
    const chip = () => screen.getByRole('button', { name: /^Remove / });
    const before = chip().getAttribute('aria-label');
    fireEvent.click(chip());
    await addPage(1);
    const after = chip().getAttribute('aria-label');
    expect(after).not.toBe(before);
    await closeAgent();
    await openAgent();
    expect(composer()).toHaveValue('Compare with this');
    expect(chip()).toHaveAttribute('aria-label', after);
  });

  it('unsent text wins over the text of a failed message', async () => {
    chat.mockRejectedValueOnce(new LabosAgentError(503, 'UNKNOWN', 'Down'));
    renderApp();
    await openAgent();
    await sendText('A question that failed');
    type('newer words');
    await closeAgent();
    await later(31 * MIN);
    await openAgent();
    expect(composer()).toHaveValue('newer words');
  });

  it('the mention chips of the unsent message stay with its text', async () => {
    renderApp();
    await openAgent();
    type('Compare with');
    await addFirstPage();
    await closeAgent();
    await later(31 * MIN);
    await openAgent();
    await sendText('Compare with this');
    expect(lastRequest().mentions).toHaveLength(1);
  });

  it('an open intro card does not hold the chat: opened from History, Send still works', async () => {
    chat.mockResolvedValueOnce({ ...answer, drafts: [draft] });
    listThreads.mockResolvedValue(historyRow('th-card', 'Intro to Ada'));
    getThread.mockResolvedValue(savedThread('th-card', 'Here is a draft', { drafts: [{ ...draft, status: 'open' }] }));
    renderApp();
    await openAgent();
    await sendText('Draft an intro to Ada');
    await closeAgent();
    await later(31 * MIN);
    await openAgent();
    expect(isFresh()).toBe(true);
    // The member did not cancel the card, so no cancel goes out.
    expect(events('agent-action-cancelled')).toHaveLength(0);

    await openFromHistory('Intro to Ada');
    fireEvent.click(screen.getByRole('button', { name: /^Send/ }));
    await flush();
    expect(confirmDraft).toHaveBeenCalledWith({
      threadId: 'th-card',
      draftId: 'dr_a',
      decision: 'send',
      text: draft.text,
    });
  });

  it('an intro card with edited text holds the chat: the edits are only in this tab', async () => {
    chat.mockResolvedValueOnce({ ...answer, drafts: [draft] });
    renderApp();
    await openAgent();
    await sendText('Draft an intro to Ada');
    const field = screen.getByDisplayValue(draft.text);
    fireEvent.change(field, { target: { value: `${draft.text} My own line.` } });
    await closeAgent();
    await later(3 * 60 * MIN);
    await openAgent();
    expect(screen.getByDisplayValue(`${draft.text} My own line.`)).toBeInTheDocument();
  });

  it.each([
    ['a change that is being saved', { proposals: [bio] }, 'Confirm'],
    ['an intro that is being sent', { drafts: [draft] }, 'Send'],
  ])('%s holds the chat', async (_name, extra, button) => {
    chat.mockResolvedValueOnce({ ...answer, ...extra });
    (client.confirmAction as jest.Mock).mockReturnValue(new Promise(() => {}));
    confirmDraft.mockReturnValue(new Promise(() => {}));
    renderApp();
    await openAgent();
    await sendText('Do it');
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${button}`) }));
    await flush();
    await closeAgent();
    await later(31 * MIN);
    await openAgent();
    expect(screen.getByText('Mock answer text')).toBeInTheDocument();
  });
});

describe('LAB-3749: two tabs (one localStorage)', () => {
  it("this tab's chat is old and the other tab is active: a reopen loads the other tab's chat", async () => {
    renderApp();
    await openAgent();
    await sendText('First question');
    await closeAgent();
    await later(40 * MIN);
    store('th-other-tab', START + 35 * MIN);

    await openAgent();
    expect(getThread).toHaveBeenCalledWith('th-other-tab');
    expect(screen.getByText('Old answer')).toBeInTheDocument();
    expect(screen.queryByText('Mock answer text')).not.toBeInTheDocument();
    // Loading it is no activity of this tab.
    expect(stored().activeAt).toBe(START + 35 * MIN);
  });

  it("this tab's chat is inside the window: it stays, whatever the other tab stored, and a message takes the key", async () => {
    renderApp();
    await openAgent();
    await sendText('First question');
    const thread = lastRequest().threadId;
    await closeAgent();
    await later(10 * MIN);
    store('th-other-tab', START + 9 * MIN);

    await openAgent();
    expect(screen.getByText('Mock answer text')).toBeInTheDocument();
    expect(stored().threadId).toBe('th-other-tab');
    await sendText('Second question');
    expect(stored()).toEqual({ threadId: thread, activeAt: START + 10 * MIN });
  });

  it('New chat stays empty on a reopen, also when the other tab stored its chat after it', async () => {
    renderApp();
    await openAgent();
    await sendText('First question');
    fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
    expect(stored()).toBeNull();
    await closeAgent();
    store('th-other-tab', START);
    await openAgent();
    expect(isFresh()).toBe(true);
    expect(getThread).not.toHaveBeenCalled();
  });

  it('New chat stays empty on a reopen, also when the chat before it was 40 minutes old', async () => {
    renderApp();
    await openAgent();
    await sendText('First question');
    await later(40 * MIN);
    fireEvent.click(screen.getByRole('button', { name: 'New chat' }));
    await closeAgent();
    store('th-other-tab', START + 40 * MIN);
    await openAgent();
    expect(isFresh()).toBe(true);
    expect(getThread).not.toHaveBeenCalled();
  });

  it('a restore does not write over what the other tab stored while it loaded', async () => {
    const load = deferred<ReturnType<typeof savedThread>>();
    getThread.mockReturnValue(load.promise);
    store('th-saved', START - 10 * MIN);
    renderApp();
    await openAgent();
    store('th-other-tab', START);
    await act(async () => load.resolve(savedThread('th-saved')));
    expect(screen.getByText('Old answer')).toBeInTheDocument();
    expect(stored()).toEqual({ threadId: 'th-other-tab', activeAt: START });
  });

  it('the next member in the same tab gets their own stored chat back', async () => {
    store('th-mine', START);
    store('th-second', START, 'me-2');
    getThread.mockImplementation(async (id: string) => savedThread(id, `Answer of ${id}`));
    renderApp();
    await openAgent();
    expect(screen.getByText('Answer of th-mine')).toBeInTheDocument();
    signIn('me-2');
    await flush();
    await openAgent();
    expect(screen.getByText('Answer of th-second')).toBeInTheDocument();
    expect(screen.queryByText('Answer of th-mine')).not.toBeInTheDocument();
  });
});

describe('LAB-3749: AI Agent (/ai-search) does not share the state', () => {
  it('a message there leaves the stored panel chat and its time as they are', async () => {
    act(() => useLabosAgentStore.getState().actions.setPanelOwner(ME));
    store('th-panel', START - 10 * MIN);
    const page = { key: labosAgentPageChatKey('th-page'), threadId: 'th-page', surface: 'page' as const };
    const { result } = renderHook(() => useLabosAgentChat(null, page), {
      wrapper: ({ children }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>,
    });
    act(() => void result.current.send('A question on the page'));
    await flush();
    expect(chat).toHaveBeenCalledTimes(1);
    expect(result.current.turns[0]).toMatchObject({ status: 'done', savedIn: 'th-page' });
    expect(stored()).toEqual({ threadId: 'th-panel', activeAt: START - 10 * MIN });
    expect(useLabosAgentStore.getState().panelActiveAt).toBeNull();
  });
});
