import { act, renderHook, waitFor } from '@testing-library/react';

import type { LabosAgentClient, LabosAgentMentionChip } from '@/types/labos-agent.types';

/** LAB-3297: the pure helpers of the agent events, `mentionCount` (V0-R3) and the C1 counts (V0-R4). */
const capture = jest.fn();
jest.mock('posthog-js/react', () => ({
  usePostHog: () => ({ capture: (...args: unknown[]) => capture(...args) }),
}));

const chat = jest.fn();
const client: LabosAgentClient = {
  chat,
  confirmAction: jest.fn(),
  getAccess: async () => ({ enabled: true }),
  searchMentions: jest.fn(),
};
jest.mock('@/services/labos-agent/labos-agent.service', () => ({
  ...jest.requireActual('@/services/labos-agent/labos-agent.service'),
  getLabosAgentClient: () => client,
}));

import {
  agentActionType,
  agentErrorType,
  agentFlow,
  agentPageType,
  agentSharedProps,
} from '@/analytics/labos-agent.analytics';
import { useCurrentUserStore } from '@/services/auth/store';
import { useLabosAgentChat } from '@/services/labos-agent/hooks/useLabosAgentChat';
import { currentIntroDraft, openCards, replacedDraftIds } from '@/services/labos-agent/labos-agent.open-cards';
import { normalizeChatBody } from '@/services/labos-agent/labos-agent.service';
import { distinctSourceCount, sourceRefKind, sourceRefLink } from '@/services/labos-agent/labos-agent.sources';
import { useLabosAgentStore } from '@/services/labos-agent/store';
import type { IUserInfo } from '@/types/shared.types';
import { LABOS_AGENT_ANALYTICS_EVENTS } from '@/utils/constants';

describe('LAB-3297: agent event helpers', () => {
  it('names the 10 v0 events, the 2 LAB-3429 events and the LAB-3485 event in kebab case with the agent- prefix (V0-R1)', () => {
    expect(Object.values(LABOS_AGENT_ANALYTICS_EVENTS).sort()).toEqual([
      'agent-action-cancelled',
      'agent-action-confirmed',
      'agent-action-failed',
      'agent-action-proposed',
      'agent-answer-failed',
      'agent-answer-shown',
      'agent-dock-closed',
      'agent-dock-opened',
      'agent-message-sent',
      'agent-open-ai-search-clicked',
      'agent-panel-resized',
      'agent-source-clicked',
      'agent-sources-opened',
    ]);
    // S4 is out of v0.
    expect(Object.values(LABOS_AGENT_ANALYTICS_EVENTS)).not.toContain('agent-draft-copied');
  });

  it('maps each context to a flow and a page type', () => {
    expect(agentFlow({ page: 'news-story', newsUid: 'n' })).toBe('news');
    expect(agentFlow({ page: 'intro', introTarget: { type: 'team', uid: 't' } })).toBe('intro');
    expect(agentFlow({ page: 'profile' })).toBe('profile');
    expect(agentFlow({ page: 'team', teamUid: 't' })).toBe('team');
    expect(agentFlow({ page: 'job' })).toBe('job');
    expect(agentFlow({ page: 'member', memberUid: 'm' })).toBe('other');
    expect(agentFlow({ page: 'home' })).toBe('other');
    expect(agentFlow(null)).toBe('other');

    expect(agentPageType({ page: 'news-story', newsUid: 'n' })).toBe('news');
    expect(agentPageType({ page: 'intro', introTarget: { type: 'team', uid: 't' } })).toBe('team');
    expect(agentPageType({ page: 'member', memberUid: 'm' })).toBe('member');
    expect(agentPageType({ page: 'home' })).toBe('other');
  });

  it('maps each S2 tool to an actionType', () => {
    expect(agentActionType('update_my_profile')).toBe('profile-field');
    expect(agentActionType('add_experience')).toBe('experience');
    expect(agentActionType('update_experience')).toBe('experience');
    expect(agentActionType('update_team')).toBe('team-field');
    expect(agentActionType('submit_job')).toBe('job-draft');
    expect(agentActionType('submit_event')).toBe('event-draft');
  });

  it('maps each failure to an errorType', () => {
    expect(agentErrorType({ status: 200, stalled: true })).toBe('timeout');
    expect(agentErrorType({ status: 503 })).toBe('http-5xx');
    expect(agentErrorType({ status: 429 })).toBe('http-4xx');
    // LAB-3358: only the C1 daily limit is `rate-limited`.
    expect(agentErrorType({ status: 429, code: 'RATE_LIMITED' })).toBe('rate-limited');
    expect(agentErrorType({ status: 429, code: 'UNKNOWN' })).toBe('http-4xx');
    expect(agentErrorType({ status: 0 })).toBe('network');
    expect(agentErrorType({ status: 200, code: 'STREAM_FAILED' })).toBe('network');
    expect(agentErrorType({ status: 200, code: 'UNKNOWN' })).toBe('model-error');
  });

  it('shared properties hold no ID or label of the context (V0-R5)', () => {
    const props = agentSharedProps(null, { page: 'news-story', newsUid: 'news-uid-1', label: 'A story title' });
    expect(Object.keys(props).sort()).toEqual(['conversationId', 'entryPoint', 'flow', 'pageType']);
    expect(JSON.stringify(props)).not.toMatch(/news-uid-1|A story title/);
  });

  it('agent-answer-shown (V0-R4): normalizeChatBody keeps valid C1 counts and drops bad ones', () => {
    expect(normalizeChatBody({ toolCount: 2, usedWebSearch: false, sourceCount: 0 })).toMatchObject({
      toolCount: 2,
      usedWebSearch: false,
      sourceCount: 0,
    });
    const bad = normalizeChatBody({ toolCount: -1, usedWebSearch: 'yes', sourceCount: 1.5 });
    expect(bad).not.toHaveProperty('toolCount');
    expect(bad).not.toHaveProperty('usedWebSearch');
    expect(bad).not.toHaveProperty('sourceCount');
  });

  it('agent-answer-shown (V0-R4): the fallback sourceCount counts a page once, as the backend does', () => {
    const web = { type: 'web', title: 'About', externalUrl: 'https://a.example/about/' };
    const news = { type: 'news', title: 'Story', directoryLink: '/?news=n1' };
    expect(distinctSourceCount(['https://a.example/about'], [web, { ...web }, news, { ...news }])).toBe(2);
    expect(
      distinctSourceCount(
        [],
        [
          { type: 'team', title: 'A team' },
          { type: 'team', title: 'A team' },
        ],
      ),
    ).toBe(1);
    expect(distinctSourceCount([], [])).toBe(0);
  });

  it('agent-source-clicked (V0-R7): sourceRefKind maps type external and web to web, other types to labos', () => {
    expect(sourceRefKind({ type: 'external', title: 'W' })).toBe('web');
    expect(sourceRefKind({ type: 'web', title: 'W' })).toBe('web');
    expect(sourceRefKind({ type: 'External', title: 'W' })).toBe('web');
    ['news', 'team', 'project', 'member'].forEach((type) => expect(sourceRefKind({ type, title: 'L' })).toBe('labos'));
  });

  it('agent-source-clicked: sourceRefLink reads directoryLink and externalUrl, and never a bad scheme', () => {
    expect(sourceRefLink({ type: 'news', title: 'S', directoryLink: '/?news=n1' })).toEqual({
      href: '/?news=n1',
      external: false,
    });
    expect(sourceRefLink({ type: 'web', title: 'W', externalUrl: 'https://a.example' })).toEqual({
      href: 'https://a.example',
      external: true,
    });
    // Older body and the mock.
    expect(sourceRefLink({ type: 'news', title: 'S', uid: 'n 1' }).href).toBe('/?news=n%201');
    expect(sourceRefLink({ type: 'web', title: 'W', externalUrl: 'javascript:alert(1)' }).href).toBeUndefined();
    expect(sourceRefLink({ type: 'news', title: 'S', directoryLink: '//evil.example' }).href).toBeUndefined();
  });

  it('agent-action-cancelled (V0-R6): openCards lists only the cards that still wait', () => {
    const base = {
      id: 't',
      message: 'm',
      status: 'done' as const,
      steps: [],
      content: '',
      sources: [],
      sourceRefs: [],
      followUpQuestions: [],
      startedAt: 0,
    };
    const proposal = (proposalId: string) => ({
      proposalId,
      tool: 'update_team' as const,
      title: 'T',
      targetType: 'team' as const,
      changes: [],
    });
    const cards = openCards(
      [
        {
          ...base,
          proposals: [proposal('open'), proposal('done')],
          cards: { done: { status: 'done' } },
          drafts: [],
          draftCards: {},
        },
      ],
      {},
    );
    expect(cards).toEqual([{ key: 'open', props: { actionType: 'team-field', edited: false } }]);
  });

  const turnWith = (proposals: object[], cards: object) =>
    ({
      id: 't',
      message: 'm',
      status: 'done',
      steps: [],
      content: '',
      sources: [],
      sourceRefs: [],
      followUpQuestions: [],
      startedAt: 0,
      proposals,
      cards,
      drafts: [],
      draftCards: {},
    }) as unknown as Parameters<typeof openCards>[0][number];
  const prop = (proposalId: string, expiresAt?: string) => ({
    proposalId,
    tool: 'update_team',
    title: 'T',
    targetType: 'team',
    changes: [],
    ...(expiresAt ? { expiresAt } : {}),
  });

  it('agent-action-cancelled (V0-R6): an action card in error with Retry waits, an error with no Retry does not', () => {
    const cards = openCards(
      [
        turnWith([prop('retry'), prop('final')], {
          retry: { status: 'error', message: 'Retry.', canRetry: true },
          final: { status: 'error', message: 'Expired.' },
        }),
      ],
      {},
    );
    expect(cards.map((c) => c.key)).toEqual(['retry']);
  });

  const draftOf = (draftId: string, uid: string, text = 'A draft text that is long enough.') => ({
    draftId,
    kind: 'intro',
    target: { type: 'member', uid, name: 'Ada Lovelace' },
    text,
    minLength: 20,
    maxLength: 3500,
    source: 'agent',
  });
  const draftTurn = (drafts: object[], draftCards: object) =>
    ({ ...turnWith([], {}), drafts, draftCards }) as Parameters<typeof currentIntroDraft>[0][number];

  it('LAB-3362: currentIntroDraft is the newest waiting card, with its edited text, and no name', () => {
    const turns = [
      draftTurn([draftOf('dr_1', 'm-1')], {}),
      draftTurn([draftOf('dr_2', 'm-2'), draftOf('dr_3', 'm-3')], {
        dr_2: { status: 'open', text: 'Edit two' },
        dr_3: { status: 'error', text: '  Edit three  ', message: 'Retry.' },
      }),
    ];
    expect(currentIntroDraft(turns, {})).toEqual({ target: { type: 'member', uid: 'm-3' }, text: 'Edit three' });
  });

  it('LAB-3362: currentIntroDraft skips sent, cancelled and sending cards, and a target with an intro', () => {
    const turns = [
      draftTurn([draftOf('dr_1', 'm-1'), draftOf('dr_2', 'm-2')], {}),
      draftTurn([draftOf('dr_3', 'm-3'), draftOf('dr_4', 'm-4'), draftOf('dr_5', 'm-5')], {
        dr_3: { status: 'sent', text: 'x' },
        dr_4: { status: 'cancelled', text: 'x' },
        dr_5: { status: 'sending', text: 'x' },
      }),
    ];
    expect(currentIntroDraft(turns, { 'MEMBER:m-2': true })?.target.uid).toBe('m-1');
    expect(currentIntroDraft(turns, { 'MEMBER:m-1': true, 'MEMBER:m-2': true })).toBeUndefined();
    expect(currentIntroDraft([], {})).toBeUndefined();
  });

  it('LAB-3362, V0-R6: a turn that is not done shows no cards, so openCards and currentIntroDraft skip it', () => {
    const done = draftTurn([draftOf('dr_1', 'm-1')], {});
    const notDone = (['working', 'stalled', 'stopped', 'error'] as const).map(
      (status, i) =>
        ({
          ...turnWith([prop(`ap_${status}`)], {}),
          id: `t-${status}`,
          status,
          drafts: [draftOf(`dr_${status}`, `m-${i + 2}`)],
        }) as Parameters<typeof openCards>[0][number],
    );
    expect(currentIntroDraft([done, ...notDone], {})?.target.uid).toBe('m-1');
    expect(currentIntroDraft(notDone, {})).toBeUndefined();
    expect(openCards(notDone, {})).toEqual([]);
    expect(openCards([done, ...notDone], {}).map((c) => c.key)).toEqual(['dr_1']);
  });

  it('LAB-3362 (V0-R9): a draft in a later done turn replaces older waiting cards for the same target only', () => {
    const turns = [
      { ...draftTurn([draftOf('dr_1', 'm-1'), draftOf('dr_x', 'm-9')], {}), id: 't-1' },
      { ...draftTurn([draftOf('dr_sent', 'm-1')], { dr_sent: { status: 'sent', text: 'x' } }), id: 't-2' },
      { ...draftTurn([draftOf('dr_2', 'm-1'), draftOf('dr_2b', 'm-1')], {}), id: 't-3' },
      { ...draftTurn([draftOf('dr_3', 'm-1')], {}), id: 't-4' },
      { ...draftTurn([draftOf('dr_stalled', 'm-1')], {}), id: 't-5', status: 'stalled' },
    ] as Parameters<typeof openCards>[0];
    // dr_x has another target; dr_sent keeps its state; the stalled turn shows no card, so it replaces nothing.
    expect([...replacedDraftIds(turns)].sort()).toEqual(['dr_1', 'dr_2', 'dr_2b']);
    expect(openCards(turns, {}).map((c) => c.key)).toEqual(['dr_x', 'dr_3']);
    expect(currentIntroDraft(turns, {})?.text).toBe('A draft text that is long enough.');
    expect(currentIntroDraft(turns.slice(0, 1), {})?.target.uid).toBe('m-9');
  });

  it('LAB-3362: two drafts for one target in the same turn do not replace each other', () => {
    const turns = [draftTurn([draftOf('dr_1', 'm-1'), draftOf('dr_2', 'm-1')], {})];
    expect(replacedDraftIds(turns).size).toBe(0);
    expect(openCards(turns, {}).map((c) => c.key)).toEqual(['dr_1', 'dr_2']);
  });

  it('LAB-3362: currentIntroDraft is absent when the text is empty after trim, and stops at 3500 characters', () => {
    expect(
      currentIntroDraft([draftTurn([draftOf('dr_1', 'm-1')], { dr_1: { status: 'open', text: '   ' } })], {}),
    ).toBe(undefined);
    const long = currentIntroDraft([draftTurn([draftOf('dr_1', 'm-1', 'a'.repeat(4000))], {})], {});
    expect(long?.text).toHaveLength(3500);
  });

  it('agent-action-cancelled (V0-R6): a pending action card past its expiresAt does not wait', () => {
    const past = new Date(Date.now() - 60_000).toISOString();
    const future = new Date(Date.now() + 60_000).toISOString();
    const cards = openCards(
      [
        turnWith([prop('expired', past), prop('expiredPending', past), prop('live', future)], {
          expiredPending: { status: 'pending' },
        }),
      ],
      {},
    );
    expect(cards.map((c) => c.key)).toEqual(['live']);
  });
});

describe('LAB-3297: agent-message-sent mentionCount (V0-R3)', () => {
  const chips: LabosAgentMentionChip[] = [
    { key: 'member:m-secret', label: 'Ada Lovelace', kind: 'member', mention: { type: 'member', uid: 'm-secret' } },
    { key: 'team:t-secret', label: 'Acme', kind: 'team', mention: { type: 'team', uid: 't-secret' } },
  ];

  beforeEach(() => {
    capture.mockReset();
    chat.mockReset();
    chat.mockResolvedValue({
      steps: [],
      content: 'ok',
      sources: [],
      sourceRefs: [],
      followUpQuestions: [],
      actions: [],
      proposals: [],
      drafts: [],
    });
    useLabosAgentStore.setState({ isOpen: false, context: null, chats: {}, session: null, readsPage: true });
    useCurrentUserStore.setState({ currentUser: { uid: 'me' } as IUserInfo, isHydrated: true });
  });

  it('agent-message-sent: a message with 2 chips sends mentionCount=2 and no chip IDs or names', async () => {
    act(() => useLabosAgentStore.getState().actions.openAgent({ context: { page: 'home' }, entryPoint: 'corner' }));
    const { result } = renderHook(() => useLabosAgentChat({ page: 'home' }));
    act(() => {
      result.current.send('Compare @Ada Lovelace and @Acme', chips);
    });
    await waitFor(() => expect(result.current.busy).toBe(false));

    const sent = capture.mock.calls.filter(([event]) => event === 'agent-message-sent');
    expect(sent).toHaveLength(1);
    expect(sent[0][1]).toMatchObject({ mentionCount: 2, turnIndex: 1, flow: 'other', entryPoint: 'corner' });
    expect(JSON.stringify(capture.mock.calls)).not.toMatch(/m-secret|t-secret|Ada Lovelace|Acme/);
  });

  it('agent-message-sent: a message with no chip sends mentionCount=0', async () => {
    act(() => useLabosAgentStore.getState().actions.openAgent({ context: { page: 'home' } }));
    const { result } = renderHook(() => useLabosAgentChat({ page: 'home' }));
    act(() => {
      result.current.send('Hello');
    });
    await waitFor(() => expect(result.current.busy).toBe(false));
    const sent = capture.mock.calls.find(([event]) => event === 'agent-message-sent');
    expect(sent?.[1]).toMatchObject({ mentionCount: 0 });
  });
});
