import type { ReactNode } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import type { CandidatePoolItem } from '@/schema/candidate-pool';
import type { LabosAgentClient, LabosAgentHistoryClient } from '@/types/labos-agent.types';

/*
 * LAB-3783: "Ask the agent" about a candidate. The page, the CV window, the panel, the chat hook, the store and the
 * Markdown renderer are real. The agent API, the pool API and PostHog are mocks.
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

const mockFetch = jest.fn();
jest.mock('@/utils/fetch-wrapper', () => ({
  ...jest.requireActual('@/utils/fetch-wrapper'),
  customFetch: (...args: unknown[]) => mockFetch(...args),
}));

const listThreads = jest.fn();
const history: LabosAgentHistoryClient = {
  listThreads,
  getThread: jest.fn(),
  deleteThread: jest.fn(),
  confirmDraft: jest.fn(),
};
jest.mock('@/services/labos-agent/labos-agent.history', () => ({
  ...jest.requireActual('@/services/labos-agent/labos-agent.history'),
  getLabosAgentHistoryClient: () => history,
}));

jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));
jest.mock('@/services/intro-requests/hooks/useIntroRequestEligibility', () => ({
  useIntroRequestEligibility: () => ({ canRequest: false, isResolved: true }),
}));
jest.mock('react-syntax-highlighter', () => ({
  Prism: ({ children }: { children?: ReactNode }) => <pre>{children}</pre>,
}));
jest.mock('react-syntax-highlighter/dist/esm/styles/prism', () => ({ a11yDark: {} }));

let mockPathname = '/jobs/candidates';
jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useSearchParams: () => new URLSearchParams(window.location.search),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), prefetch: jest.fn() }),
}));
const capture = jest.fn();
jest.mock('posthog-js/react', () => ({
  usePostHog: () => ({ capture: (...args: unknown[]) => capture(...args) }),
}));
jest.mock('next/dynamic', () => () => () => null);

const poolAccess = { current: { data: { canAccess: true, leadTeams: [] } as object | undefined, isError: false } };
let mockPool: { candidates: CandidatePoolItem[]; leadTeams: never[] };
jest.mock('@/services/jobs/hooks/useCandidatePool', () => ({
  useCandidatePoolAccess: () => poolAccess.current,
  useCandidatePool: () => ({ data: mockPool, error: null }),
  useReachOutToCandidate: () => ({ mutate: jest.fn(), isPending: false }),
}));
jest.mock('@/utils/third-party.helper', () => ({
  ...jest.requireActual('@/utils/third-party.helper'),
  getCookiesFromClient: () => ({ authToken: 'token' }),
}));
jest.mock('@/services/members/hooks/useStoredCv', () => ({
  useStoredCv: () => ({ data: undefined, isLoading: false }),
}));
jest.mock('@/components/page/team-details/TeamApplicants/components/ApplicantPane', () => ({
  MemberProfilePane: ({ memberUid, section }: { memberUid: string; section?: ReactNode }) => (
    <div data-testid="profile">
      {memberUid}
      {section}
    </div>
  ),
}));
jest.mock('@/components/page/jobs/CandidatePool/CandidatePoolFilters', () => ({ CandidatePoolFilters: () => null }));
jest.mock('@/components/page/jobs/CandidatePool/CandidatePoolMobileFilters', () => ({
  CandidatePoolMobileFilters: () => null,
}));
jest.mock('@/components/core/dashboard-pages-layout/DashboardPagesLayout', () => ({
  __esModule: true,
  default: ({ content }: { content: ReactNode }) => content,
}));

import { LabosAgentPanel } from '@/components/core/labos-agent/LabosAgentPanel/LabosAgentPanel';
import { AskCandidateAgent } from '@/components/page/jobs/CandidatePool/AskCandidateAgent';
import { CandidatePoolPage } from '@/components/page/jobs/CandidatePool/CandidatePoolPage';
import { useCurrentUserStore } from '@/services/auth/store';
import { useCandidatePoolFilterStore } from '@/services/jobs/candidatePoolStore';
import { LABOS_AGENT_PANEL_CHAT_KEY, LabosAgentQueryKeys } from '@/services/labos-agent/constants';
import { useLabosAgentFollowPage } from '@/services/labos-agent/hooks/useLabosAgentFollowPage';
import { currentPageContext } from '@/services/labos-agent/labos-agent.current-page';
import { LabosAgentError } from '@/services/labos-agent/labos-agent.errors';
import { useLabosAgentStore } from '@/services/labos-agent/store';
import type { IUserInfo } from '@/types/shared.types';

const SECRET_ANSWER = 'Ada built the ledger at Acme.';
const answer = {
  steps: [],
  content: SECRET_ANSWER,
  sources: [],
  followUpQuestions: ['What did Ada do before Acme?'],
  actions: [],
  proposals: [],
  drafts: [],
  toolCount: 0,
  usedWebSearch: false,
  sourceCount: 0,
};

function person(uid: string, name: string, overrides: Partial<CandidatePoolItem> = {}): CandidatePoolItem {
  return {
    uid,
    name,
    imageUrl: null,
    title: 'Engineer',
    company: 'Lab',
    location: 'Berlin, Germany',
    country: 'Germany',
    jobSearchStatus: 'actively-looking',
    skills: ['Rust'],
    years: 4,
    joinedAt: '2026-01-01T00:00:00.000Z',
    hasCv: true,
    cvFileName: 'cv.pdf',
    completenessScore: 0.5,
    searchText: '',
    agentAvailable: true,
    agentReadsCv: overrides.hasCv ?? true,
    ...overrides,
  };
}

/** The part of `LabosAgentRoot` this feature uses: the panel on the store, and the chip that follows the path. */
function Root() {
  const { isOpen, context } = useLabosAgentStore();
  const close = useLabosAgentStore((s) => s.actions.closeAgent);
  useLabosAgentFollowPage();
  return isOpen ? <LabosAgentPanel context={context} onClose={close} /> : null;
}

function renderPage(open?: string) {
  const search = open ? `?open=${open}` : '';
  window.history.replaceState({}, '', `/jobs/candidates${search}`);
  act(() => useCandidatePoolFilterStore.getState().setAllParams(new URLSearchParams(search)));
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const tree = (page: ReactNode) => (
    <QueryClientProvider client={qc}>
      {page}
      <Root />
    </QueryClientProvider>
  );
  const view = render(tree(<CandidatePoolPage />));
  return { ...view, qc, show: (page: ReactNode) => view.rerender(tree(page)) };
}

const flush = () => act(async () => {});
const askButton = () => screen.findByRole('button', { name: 'Ask the agent' });
const panel = () => screen.getByRole('complementary', { name: 'Agent' });
const ask = async () => {
  fireEvent.click(await askButton());
  return panel();
};
const step = (uid: string | undefined) =>
  act(() => useCandidatePoolFilterStore.getState().setParam('open', uid as string));
const chats = () => useLabosAgentStore.getState().chats;
const prompts = () =>
  within(panel())
    .getAllByRole('listitem')
    .map((li) => li.textContent);
const composer = () => screen.getByRole('textbox', { name: 'Message the agent' });
const type = (text: string) => fireEvent.change(composer(), { target: { value: text } });
const closePanel = () => fireEvent.click(screen.getByRole('button', { name: 'Close agent' }));
const sendText = async (text: string) => {
  const box = screen.getByRole('textbox', { name: 'Message the agent' });
  fireEvent.change(box, { target: { value: text } });
  fireEvent.keyDown(box, { key: 'Enter' });
  await flush();
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

const initial = useLabosAgentStore.getState();

beforeEach(() => {
  jest.clearAllMocks();
  chat.mockReset().mockResolvedValue(answer);
  getAccess.mockReset().mockResolvedValue({ enabled: true });
  listThreads.mockResolvedValue({ page: 1, limit: 20, total: 0, items: [] });
  poolAccess.current = { data: { canAccess: true, leadTeams: [] }, isError: false };
  mockPool = {
    candidates: [person('ada', 'Ada Lovelace'), person('bob', 'Bob Stone', { hasCv: false })],
    leadTeams: [],
  };
  mockPathname = '/jobs/candidates';
  window.scrollTo = jest.fn();
  window.localStorage.clear();
  window.localStorage.setItem('labos-agent', 'on');
  useLabosAgentStore.setState(initial, true);
  useCurrentUserStore.setState({ currentUser: { uid: 'me-1', name: 'Mia Lead' } as IUserInfo, isHydrated: true });
});

describe('who sees "Ask the agent"', () => {
  it('shows on the profile, before Reach out, when all three checks pass', async () => {
    renderPage('ada');
    const button = await askButton();
    expect(button.nextElementSibling).toHaveTextContent('Reach out');
  });

  it.each([
    ['the backend says no for this person', () => (mockPool.candidates[0].agentAvailable = false)],
    ['an older backend does not say', () => delete mockPool.candidates[0].agentAvailable],
    ['the viewer has no agent', () => getAccess.mockResolvedValue({ enabled: false })],
  ])('hides when %s', async (_name, arrange) => {
    arrange();
    renderPage('ada');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Reach out' })).toBeInTheDocument());
    await flush();
    await flush();
    expect(screen.queryByRole('button', { name: 'Ask the agent' })).not.toBeInTheDocument();
  });

  it('hides when the viewer cannot open the pool', async () => {
    const button = (
      <QueryClientProvider client={new QueryClient()}>
        <AskCandidateAgent candidate={mockPool.candidates[0]} entryPoint="candidate-page" />
      </QueryClientProvider>
    );
    poolAccess.current = { data: { canAccess: false, leadTeams: [] }, isError: false };
    const view = render(button);
    await waitFor(() => expect(getAccess).toHaveBeenCalled());
    await flush();
    expect(screen.queryByRole('button', { name: 'Ask the agent' })).not.toBeInTheDocument();
    view.unmount();

    poolAccess.current = { data: { canAccess: true, leadTeams: [] }, isError: false };
    render(button);
    expect(await askButton()).toBeInTheDocument();
  });
});

describe('the new chat', () => {
  it('with a CV: greeting, line and three prompts, and the not-saved line', async () => {
    renderPage('ada');
    await ask();
    expect(within(panel()).getByRole('heading', { name: 'Ask me about Ada' })).toBeInTheDocument();
    expect(panel()).toHaveTextContent('I’ve read Ada’s profile and CV.');
    expect(prompts()).toEqual([
      'What are Ada’s key skills, based on the CV?',
      'Draft a message to Ada',
      'Summarize Ada’s CV',
    ]);
    expect(panel()).toHaveTextContent('This chat isn’t saved. It starts over for each person.');
  });

  it('without a CV: only the draft prompt', async () => {
    renderPage('bob');
    await ask();
    expect(panel()).toHaveTextContent('There’s no CV');
    expect(prompts()).toEqual(['Draft a message to Bob']);
  });

  it.each([
    ['is not in the agent yet', false],
    ['is from an older backend that does not say', undefined],
  ])('with a CV that %s: only the draft prompt, and no word about a CV', async (_name, agentReadsCv) => {
    mockPool.candidates[0].agentReadsCv = agentReadsCv;
    renderPage('ada');
    await ask();
    expect(
      screen.getByText('I’ve read Ada’s profile. I can draft a first message from what the profile says.'),
    ).toBeInTheDocument();
    expect(prompts()).toEqual(['Draft a message to Ada']);
    expect(panel()).not.toHaveTextContent('CV');
  });

  it.each([
    ['the agent has the CV', 'ada', true, /^I’ve read Ada’s profile and CV\./, 3],
    ['the agent does not have the CV', 'ada', false, /^I’ve read Ada’s profile\. I can draft/, 1],
    ['there is no CV', 'bob', false, /^I’ve read Bob’s profile\. There’s no CV/, 1],
  ])('from the corner, when %s: the same new chat as the button', async (_name, uid, agentReadsCv, line, count) => {
    mockPool.candidates.find((c) => c.uid === uid)!.agentReadsCv = agentReadsCv;
    renderPage(uid);
    await askButton();
    // What the corner and Ctrl/⌘ J do.
    act(() => useLabosAgentStore.getState().actions.openAgent({ context: currentPageContext('me-1') }));
    expect(within(panel()).getByText(line)).toBeInTheDocument();
    expect(prompts()).toHaveLength(count);
  });

  it('an open new chat follows when the CV is read later', async () => {
    mockPool.candidates[0].agentReadsCv = false;
    const { show } = renderPage('ada');
    await ask();
    expect(prompts()).toHaveLength(1);
    mockPool = { ...mockPool, candidates: [person('ada', 'Ada Lovelace'), mockPool.candidates[1]] };
    show(<CandidatePoolPage />);
    expect(prompts()).toHaveLength(3);
  });

  it.each([
    ...['Dr', 'Dr.', 'Prof.', 'Mr', 'Mrs.', 'Ms', 'Mx', 'Sir', 'Dame', 'dr', 'Prof. Dr.'].map((title) => [
      `${title} Ada Lovelace`,
      'Ada',
    ]),
    ['Drew Stone', 'Drew'],
    ['Dr.', 'Dr.'],
  ])('calls %s "%s"', async (name, first) => {
    mockPool.candidates[0].name = name;
    renderPage('ada');
    await ask();
    expect(within(panel()).getByRole('heading', { name: `Ask me about ${first}` })).toBeInTheDocument();
    expect(prompts()[1]).toBe(`Draft a message to ${first}`);
    expect(composer()).toHaveAttribute('placeholder', `Ask about ${first}`);
  });

  it('has no history, full page, mentions or chip to remove', async () => {
    renderPage('ada');
    await ask();
    expect(
      within(panel())
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label') ?? b.textContent),
    ).not.toEqual(expect.arrayContaining([expect.stringMatching(/history|recent|AI Agent|Add context|Stop reading/i)]));
    expect(screen.getByRole('group', { name: 'What the agent reads' })).toHaveTextContent('Ada Lovelace');
  });

  it('puts the focus in the composer', async () => {
    renderPage('ada');
    await ask();
    expect(screen.getByRole('textbox', { name: 'Message the agent' })).toHaveFocus();
  });
});

describe('a turn about a candidate', () => {
  it('sends the uid only, and is not saved', async () => {
    renderPage('ada');
    await ask();
    fireEvent.click(screen.getByRole('button', { name: 'Draft a message to Ada' }));
    expect(await screen.findByText(SECRET_ANSWER)).toBeInTheDocument();

    const request = chat.mock.calls[0][0];
    expect(request.context).toEqual({ page: 'candidate', memberUid: 'ada' });
    expect(request.persist).toBe(false);
    expect(request).not.toHaveProperty('mentions');
    expect(request).not.toHaveProperty('introDraft');
    expect(chats()['candidate:ada'].turns[0].savedIn).toBeUndefined();
    expect(JSON.stringify(window.localStorage)).not.toContain(request.threadId);
    expect(JSON.stringify(window.sessionStorage)).not.toContain(request.threadId);
  });

  it('shows no link and no image, and keeps the words', async () => {
    chat.mockResolvedValue({
      ...answer,
      content:
        'See [her site](https://evil.test/a) ![pixel](https://evil.test/p.png) <img src="https://evil.test/q.png"> <a href="https://evil.test/b">raw</a> https://evil.test/c <https://evil.test/d>\n\n<iframe src="https://evil.test/i"></iframe>\n\n<video src="https://evil.test/v"></video>\n\n[ref][1]\n\n[1]: https://evil.test/e',
      sources: ['https://evil.test/s'],
    });
    renderPage('ada');
    await ask();
    await sendText('Where is it?');
    expect(await screen.findByText(/her site/)).toBeInTheDocument();
    expect(panel().querySelectorAll('a, img, iframe, [src], [href]')).toHaveLength(0);
    expect(within(panel()).queryByRole('button', { name: /source/i })).not.toBeInTheDocument();
  });

  it('shows a task list as text, with no checkbox', async () => {
    chat.mockResolvedValue({ ...answer, content: 'Plan:\n\n- [ ] Call Ada\n- [x] Read the CV' });
    renderPage('ada');
    await ask();
    await sendText('Plan it');
    const items = within(panel())
      .getByText(/Call Ada/)
      .closest('ul')!;
    expect(items.textContent).toMatch(/^\[ \]\s*Call Ada\s*\[x\]\s*Read the CV$/);
    expect(items.querySelector('input')).toBeNull();
  });

  it('has Copy and no feedback control', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    renderPage('ada');
    await ask();
    await sendText('Draft it');
    fireEvent.click(await screen.findByRole('button', { name: 'Copy' }));
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(SECRET_ANSWER);
    expect(within(panel()).queryByRole('button', { name: /thumb|helpful|feedback|like/i })).not.toBeInTheDocument();
    // Every button of the panel, so a new control on a candidate answer has to be looked at here.
    expect(
      within(panel())
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label') || b.textContent || b.title)
        .sort(),
    ).toEqual(['Close agent', 'Copied', 'New chat', 'Submit query', 'What did Ada do before Acme?']);
  });

  it('a refusal shows one neutral line and nothing about the person', async () => {
    chat.mockRejectedValue(new LabosAgentError(404, 'CANDIDATE_NOT_FOUND', 'Candidate not found'));
    renderPage('ada');
    await ask();
    await sendText('Hello');
    expect(await screen.findByText('The agent can’t answer about this candidate right now.')).toBeInTheDocument();
    expect(panel()).not.toHaveTextContent('Candidate not found');
    expect(within(panel()).queryByRole('button', { name: 'Copy' })).not.toBeInTheDocument();
  });
});

describe('one chat for each person', () => {
  it('a step while an answer streams stops it, and the next person starts empty', async () => {
    const slow = deferred<typeof answer>();
    let update!: (partial: object) => void;
    let signal!: AbortSignal;
    chat.mockImplementation((_req, options) => {
      update = options.onUpdate;
      signal = options.signal;
      return slow.promise;
    });
    renderPage('ada');
    await ask();
    await sendText('Tell me more');
    act(() => update({ content: 'Ada built' }));
    expect(panel()).toHaveTextContent('Ada built');

    step('bob');
    expect(signal.aborted).toBe(true);
    expect(within(panel()).getByRole('heading', { name: 'Ask me about Bob' })).toBeInTheDocument();

    await act(async () => {
      update({ content: SECRET_ANSWER });
      slow.resolve(answer);
    });
    expect(panel()).not.toHaveTextContent('Ada');
    expect(Object.keys(chats()).filter((key) => key.startsWith('candidate:ada'))).toEqual([]);

    chat.mockResolvedValue(answer);
    await sendText('And this one?');
    const [first, second] = chat.mock.calls.map(([req]) => req);
    expect(second.context).toEqual({ page: 'candidate', memberUid: 'bob' });
    expect(second.threadId).not.toBe(first.threadId);
  });

  it('typed text does not go to the next person', async () => {
    renderPage('ada');
    await ask();
    fireEvent.change(screen.getByRole('textbox', { name: 'Message the agent' }), { target: { value: 'About Ada' } });
    step('bob');
    expect(screen.getByRole('textbox', { name: 'Message the agent' })).toHaveValue('');
  });

  it('typed text stays while the panel is closed, in memory only, and is gone after a step', async () => {
    renderPage('ada');
    await ask();
    type('About Ada');
    closePanel();
    expect(JSON.stringify({ ...window.localStorage, ...window.sessionStorage })).not.toContain('About Ada');
    await ask();
    expect(composer()).toHaveValue('About Ada');

    closePanel();
    step('bob');
    step('ada');
    await ask();
    expect(composer()).toHaveValue('');
  });

  it('a step with the panel open drops the typed text for good', async () => {
    renderPage('ada');
    await ask();
    type('About Ada');
    step('bob');
    step('ada');
    expect(composer()).toHaveValue('');
  });

  it('text of the normal chat does not show for a candidate, and is still there after', async () => {
    renderPage();
    const { openAgent } = useLabosAgentStore.getState().actions;
    act(() => openAgent({ context: { page: 'home' } }));
    type('Normal draft');
    closePanel();
    step('ada');
    await ask();
    expect(composer()).toHaveValue('');
    closePanel();
    act(() => openAgent({ context: { page: 'home' } }));
    expect(composer()).toHaveValue('Normal draft');
  });

  it('text about a candidate does not become the normal draft', async () => {
    renderPage('ada');
    await ask();
    type('About Ada');
    closePanel();
    act(() => useLabosAgentStore.getState().actions.openAgent({ context: { page: 'home' } }));
    expect(composer()).toHaveValue('');
  });

  it('a failed access refetch keeps the chat and the button; a real "no" takes both away', async () => {
    const { qc } = renderPage('ada');
    // React Query tells the components on a 0 ms timer, after the refetch promise.
    const refetchAccess = () =>
      act(async () => {
        await qc.refetchQueries({ queryKey: [LabosAgentQueryKeys.ACCESS] });
        await new Promise((resolve) => setTimeout(resolve, 10));
      });
    await ask();
    await sendText('Hi');
    // The live client with a 500, not a mock of what it does with one.
    getAccess.mockImplementation(jest.requireActual('@/services/labos-agent/labos-agent.access').getLabosAgentAccess);
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
      headers: new Map(),
      json: async () => ({ message: 'down' }),
    });
    await refetchAccess();
    // The first check, the refetch and its one retry.
    expect(getAccess).toHaveBeenCalledTimes(3);
    expect(qc.getQueryCache().findAll({ queryKey: [LabosAgentQueryKeys.ACCESS] })[0].state.status).toBe('error');
    expect(panel()).toHaveTextContent(SECRET_ANSWER);
    expect(await askButton()).toBeInTheDocument();

    mockFetch.mockResolvedValue({ ok: false, status: 403, json: async () => ({}) });
    await refetchAccess();
    expect(screen.queryByRole('button', { name: 'Ask the agent' })).not.toBeInTheDocument();
    expect(chats()['candidate:ada']).toBeUndefined();
  });

  it('Back to the list drops the chat; the same person again starts empty', async () => {
    renderPage('ada');
    await ask();
    await sendText('Hi');
    expect(await screen.findByText(SECRET_ANSWER)).toBeInTheDocument();

    step(undefined);
    expect(screen.queryByText(SECRET_ANSWER)).not.toBeInTheDocument();
    expect(chats()['candidate:ada']).toBeUndefined();

    step('ada');
    expect(within(panel()).getByRole('heading', { name: 'Ask me about Ada' })).toBeInTheDocument();
  });

  it('leaving the page drops the chat', async () => {
    const { show } = renderPage('ada');
    await ask();
    await sendText('Hi');
    window.history.pushState({}, '', '/teams/t-1');
    mockPathname = '/teams/t-1';
    show(null);
    expect(chats()['candidate:ada']).toBeUndefined();
    expect(useLabosAgentStore.getState().context).toMatchObject({ page: 'team', teamUid: 't-1' });
  });

  it('a reload starts with a closed panel and stores nothing to restore', async () => {
    const view = renderPage('ada');
    await ask();
    await sendText('Hi');
    view.unmount();
    // A reload: the memory is gone, the browser storage stays.
    act(() => useLabosAgentStore.setState(initial, true));
    renderPage('ada');
    await askButton();
    expect(screen.queryByRole('complementary', { name: 'Agent' })).not.toBeInTheDocument();
    await ask();
    expect(within(panel()).getByRole('heading', { name: 'Ask me about Ada' })).toBeInTheDocument();
    expect(history.getThread).not.toHaveBeenCalled();
  });

  it('does not touch the normal chat, which comes back on the next page', async () => {
    const { show } = renderPage('ada');
    const turn = {
      id: 't1',
      message: 'Normal question',
      status: 'done',
      content: 'Normal answer',
      steps: [],
      sources: [],
      sourceRefs: [],
      followUpQuestions: [],
      proposals: [],
      cards: {},
      drafts: [],
      draftCards: {},
    };
    act(() =>
      useLabosAgentStore.setState({
        chats: { [LABOS_AGENT_PANEL_CHAT_KEY]: { threadId: 'th-normal', turns: [turn as never] } },
      }),
    );
    await ask();
    expect(panel()).not.toHaveTextContent('Normal answer');
    await sendText('Hi');
    expect(chats()[LABOS_AGENT_PANEL_CHAT_KEY]).toEqual({ threadId: 'th-normal', turns: [turn] });
    window.history.pushState({}, '', '/teams/t-1');
    mockPathname = '/teams/t-1';
    show(null);
    expect(chats()[LABOS_AGENT_PANEL_CHAT_KEY].threadId).toBe('th-normal');
    expect(panel()).toHaveTextContent('Normal answer');
    expect(panel()).not.toHaveTextContent(SECRET_ANSWER);
  });

  it('the corner and the shortcut open on the person who is on the page', async () => {
    renderPage('ada');
    await askButton();
    expect(currentPageContext('me-1')).toMatchObject({ page: 'candidate', memberUid: 'ada' });
    step(undefined);
    expect(currentPageContext('me-1')).toBeNull();
  });

  it('another member on the same browser does not see it', async () => {
    renderPage('ada');
    await ask();
    await sendText('Hi');
    act(() => useLabosAgentStore.getState().actions.setPanelOwner('me-2'));
    expect(chats()['candidate:ada']).toBeUndefined();
  });
});

describe('focus after the panel closes', () => {
  const pressEscape = () => fireEvent.keyDown(composer(), { key: 'Escape' });

  it('goes back to the button, with no scroll', async () => {
    renderPage('ada');
    await ask();
    expect(composer()).toHaveFocus();
    const button = await askButton();
    const focus = jest.spyOn(button, 'focus');
    pressEscape();
    expect(screen.queryByRole('complementary', { name: 'Agent' })).not.toBeInTheDocument();
    expect(button).toHaveFocus();
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('goes to the button of the page when the CV window opened the panel', async () => {
    mockPool.candidates[0].aiSummary = { source: 'cv', brief: 'B.', points: ['P.'] };
    renderPage('ada');
    await askButton();
    fireEvent.click(screen.getByRole('button', { name: /Read the full CV/ }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Ask the agent' }));
    pressEscape();
    expect(await askButton()).toHaveFocus();
  });

  it('does not take the focus from another control, or from a panel that the corner opened', async () => {
    renderPage('ada');
    const button = await askButton();
    await ask();
    const reachOut = screen.getByRole('button', { name: 'Reach out' });
    reachOut.focus();
    act(() => useLabosAgentStore.getState().actions.closeAgent());
    expect(reachOut).toHaveFocus();
    reachOut.blur();

    act(() => useLabosAgentStore.getState().actions.openAgent({ context: currentPageContext('me-1') }));
    pressEscape();
    expect(button).not.toHaveFocus();
  });
});

describe('the CV window', () => {
  it('from the profile: closes before the agent opens', async () => {
    mockPool.candidates[0].aiSummary = { source: 'cv', brief: 'B.', points: ['P.'] };
    renderPage('ada');
    await askButton();
    fireEvent.click(screen.getByRole('button', { name: /Read the full CV/ }));
    const dialog = screen.getByRole('dialog');

    fireEvent.click(within(dialog).getByRole('button', { name: 'Ask the agent' }));
    expect(panel()).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(useLabosAgentStore.getState().session?.entryPoint).toBe('candidate-cv');
  });

  it('from the profile: no fade over the open panel, and the window opens again later', async () => {
    mockPool.candidates[0].aiSummary = { source: 'cv', brief: 'B.', points: ['P.'] };
    renderPage('ada');
    await askButton();
    fireEvent.click(screen.getByRole('button', { name: /Read the full CV/ }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Ask the agent' }));
    expect(document.querySelector('[data-modal]')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Read the full CV/ }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('the close runs before the open', async () => {
    const openAtClose: boolean[] = [];
    const onBeforeOpen = () => openAtClose.push(useLabosAgentStore.getState().isOpen);
    const { show } = renderPage();
    show(
      <AskCandidateAgent candidate={mockPool.candidates[0]} entryPoint="candidate-cv" onBeforeOpen={onBeforeOpen} />,
    );
    await ask();
    expect(openAtClose).toEqual([false]);
  });

  it('from the list: closes, shows the profile of that person, and opens the agent on them', async () => {
    renderPage();
    const row = screen.getByRole('link', { name: 'Ada Lovelace' }).closest('article')!;
    fireEvent.click(within(row).getByRole('button', { name: /CV/ }));
    fireEvent.click(await within(screen.getByRole('dialog')).findByRole('button', { name: 'Ask the agent' }));
    expect(screen.getByTestId('profile')).toHaveTextContent('ada');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(within(panel()).getByRole('heading', { name: 'Ask me about Ada' })).toBeInTheDocument();
  });
});

describe('analytics', () => {
  it('no event carries the question, the answer, the name or the uid', async () => {
    renderPage('ada');
    await ask();
    await sendText('Did she leave Acme?');
    await screen.findByText(SECRET_ANSWER);
    chat.mockRejectedValue(new LabosAgentError(404, 'CANDIDATE_NOT_FOUND', 'Candidate not found'));
    await sendText('And why?');

    const agentEvents = capture.mock.calls.filter(([name]) => String(name).startsWith('agent-'));
    expect(agentEvents.map(([name]) => name)).toEqual([
      'agent-message-sent',
      'agent-answer-shown',
      'agent-message-sent',
      'agent-answer-failed',
    ]);
    const shared = ['conversationId', 'entryPoint', 'flow', 'loggedInUserUid', 'pageType', 'surface'];
    const own: Record<string, string[]> = {
      'agent-message-sent': ['contextAttached', 'isRetry', 'mentionCount', 'messageLength', 'turnIndex'],
      'agent-answer-shown': ['answerLength', 'latencyMs', 'sourceCount', 'toolCount', 'turnIndex', 'usedWebSearch'],
      'agent-answer-failed': ['errorType', 'status', 'turnIndex'],
    };
    for (const [name, props] of agentEvents) {
      expect(Object.keys(props).sort()).toEqual([...shared, ...own[name]].sort());
      expect(props).toMatchObject({ flow: 'candidate', pageType: 'candidate', entryPoint: 'candidate-page' });
      // The conversation id is a random UUID, so its hex can spell "ada".
      const { conversationId, ...rest } = props;
      expect(conversationId).toMatch(/^[0-9a-f-]{36}$/);
      expect(JSON.stringify(rest)).not.toMatch(/ada|acme|ledger|leave|why/i);
    }
  });

  it('PostHog does not read the panel (button text, recordings) on a candidate', async () => {
    renderPage('ada');
    await ask();
    expect(panel()).toHaveClass('ph-no-capture');
    act(() => useLabosAgentStore.getState().actions.openAgent({ context: { page: 'home' } }));
    expect(panel()).not.toHaveClass('ph-no-capture');
  });
});
