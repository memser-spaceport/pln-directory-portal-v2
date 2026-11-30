import { act } from '@testing-library/react';

import { LABOS_AGENT_PANEL_CHAT_KEY } from '@/services/labos-agent/constants';
import { contextKey, useLabosAgentStore } from '@/services/labos-agent/store';
import type { LabosAgentTurn } from '@/types/labos-agent.types';

const story = (newsUid: string) => ({ page: 'news-story' as const, newsUid, label: 'Title' });

const turn = (id: string): LabosAgentTurn => ({
  id,
  message: 'Hi',
  status: 'done',
  steps: [],
  content: 'Answer',
  sources: [],
  sourceRefs: [],
  followUpQuestions: [],
  proposals: [],
  cards: {},
  drafts: [],
  draftCards: {},
  startedAt: 0,
});

describe('LAB-3298: agent store', () => {
  beforeEach(() =>
    useLabosAgentStore.setState({
      isOpen: false,
      context: null,
      chats: {},
      panelOwner: null,
      sentIntroTargets: {},
      unreadablePages: {},
    }),
  );

  it('opens the panel on the context and closes it', () => {
    act(() => useLabosAgentStore.getState().actions.openAgent({ context: story('n-1') }));
    expect(useLabosAgentStore.getState()).toMatchObject({ isOpen: true, context: story('n-1') });
    act(() => useLabosAgentStore.getState().actions.closeAgent());
    expect(useLabosAgentStore.getState().isOpen).toBe(false);
  });

  it('opens with no context', () => {
    act(() => useLabosAgentStore.getState().actions.openAgent());
    expect(useLabosAgentStore.getState().context).toBeNull();
  });

  it('gives one page key per context', () => {
    expect(contextKey(story('n-1'))).toBe('news-story:n-1');
    expect(contextKey(story('n-2'))).not.toBe(contextKey(story('n-1')));
    expect(contextKey({ page: 'home' })).toBe('home');
    expect(contextKey(null)).toBe('none');
  });

  it('keeps the one panel chat when the panel closes and on another context, and New chat gives a new thread', () => {
    const { openAgent, closeAgent, updateTurns, resetChat } = useLabosAgentStore.getState().actions;
    const key = LABOS_AGENT_PANEL_CHAT_KEY;
    act(() => openAgent({ context: story('n-1') }));
    act(() => updateTurns(key, (t) => [...t, turn('c-1')]));
    const threadId = useLabosAgentStore.getState().chats[key].threadId;
    expect(threadId).toBeTruthy();

    act(() => closeAgent());
    act(() => openAgent({ context: story('n-2') }));
    expect(useLabosAgentStore.getState().context).toEqual(story('n-2'));
    expect(useLabosAgentStore.getState().chats).toEqual({ [key]: { threadId, turns: [turn('c-1')] } });

    act(() => resetChat(key));
    const chat = useLabosAgentStore.getState().chats[key];
    expect(chat.turns).toEqual([]);
    expect(chat.threadId).not.toBe(threadId);
  });

  it('LAB-3469: following a page keeps the chat and the session, and marks no page twice', () => {
    const { openAgent, updateTurns, followPage, markPageUnreadable } = useLabosAgentStore.getState().actions;
    act(() => openAgent({ context: { page: 'home', label: 'Home' } }));
    act(() => updateTurns(LABOS_AGENT_PANEL_CHAT_KEY, (t) => [...t, turn('c-1')]));
    const session = useLabosAgentStore.getState().session;
    act(() => markPageUnreadable(contextKey({ page: 'team', teamUid: 't-gone' })));

    act(() => followPage({ page: 'team', teamUid: 't-1', label: 'Team page' }));
    expect(useLabosAgentStore.getState()).toMatchObject({
      context: { page: 'team', teamUid: 't-1' },
      readsPage: true,
      pageLocked: false,
      session,
    });
    act(() => followPage({ page: 'team', teamUid: 't-gone', label: 'Team page' }));
    expect(useLabosAgentStore.getState().readsPage).toBe(false);
    act(() => followPage(null, true));
    expect(useLabosAgentStore.getState()).toMatchObject({ context: null, readsPage: true, pageLocked: true });
    expect(useLabosAgentStore.getState().chats[LABOS_AGENT_PANEL_CHAT_KEY].turns).toEqual([turn('c-1')]);
  });

  it('LAB-3469: another member drops the panel chat, the sent intros and the unreadable pages, and closes it', () => {
    const { openAgent, updateTurns, setPanelOwner, markIntroTargetSent, markPageUnreadable, ensureChat } =
      useLabosAgentStore.getState().actions;
    act(() => setPanelOwner('m-1'));
    act(() => openAgent({ context: story('n-1') }));
    act(() => updateTurns(LABOS_AGENT_PANEL_CHAT_KEY, (t) => [...t, turn('c-1')]));
    act(() => ensureChat('ai-search:th-9', 'th-9'));
    act(() => markIntroTargetSent('MEMBER:x'));
    act(() => markPageUnreadable('team:t-1'));

    act(() => setPanelOwner('m-2'));
    const state = useLabosAgentStore.getState();
    expect(state.chats[LABOS_AGENT_PANEL_CHAT_KEY]).toBeUndefined();
    expect(state.chats['ai-search:th-9']).toBeDefined();
    expect(state).toMatchObject({ isOpen: false, panelOwner: 'm-2', sentIntroTargets: {}, unreadablePages: {} });
  });
});
