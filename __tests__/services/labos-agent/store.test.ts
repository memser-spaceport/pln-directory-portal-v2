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

  describe('LAB-3467: a tab switch keeps the dock session', () => {
    const parked = { context: story('n-1'), pageLocked: false, readsPage: true, href: '/', draft: null };
    const conversationId = () => useLabosAgentStore.getState().session?.conversationId;

    beforeEach(() => useLabosAgentStore.setState({ session: null, parked: null }));

    it('the parked draft goes to resumeDraft on resume only; another open, a close and a member switch drop it', () => {
      const draft = { text: 'half-written question', mentions: [] };
      const { actions } = useLabosAgentStore.getState();
      act(() => actions.openAgent({ context: story('n-1') }));
      act(() => actions.parkForFeedback({ ...parked, draft }));
      act(() => actions.openAgent({ context: story('n-1'), resume: true }));
      expect(useLabosAgentStore.getState().resumeDraft).toEqual(draft);
      act(() => actions.clearResumeDraft());
      expect(useLabosAgentStore.getState().resumeDraft).toBeNull();

      act(() => actions.parkForFeedback({ ...parked, draft }));
      act(() => actions.openAgent({ context: story('n-2'), prefill: 'Help me write an intro' }));
      expect(useLabosAgentStore.getState().resumeDraft).toBeNull();

      act(() => actions.parkForFeedback({ ...parked, draft }));
      act(() => actions.openAgent({ context: story('n-1'), resume: true }));
      act(() => actions.closeAgent());
      expect(useLabosAgentStore.getState().resumeDraft).toBeNull();

      act(() => actions.setPanelOwner('m-1'));
      act(() => actions.parkForFeedback({ ...parked, draft }));
      act(() => actions.openAgent({ context: story('n-1'), resume: true }));
      act(() => actions.setPanelOwner('m-2'));
      expect(useLabosAgentStore.getState()).toMatchObject({ parked: null, resumeDraft: null });
    });

    it('the Agent tab after the Feedback tab goes on with the session, even on another context', () => {
      const { actions } = useLabosAgentStore.getState();
      act(() => actions.openAgent({ context: story('n-1') }));
      const first = conversationId();

      act(() => actions.parkForFeedback(parked));
      expect(useLabosAgentStore.getState()).toMatchObject({ isOpen: false, parked });

      act(() =>
        actions.openAgent({ context: { page: 'team', teamUid: 't-1' }, entryPoint: 'feedback-drawer', resume: true }),
      );
      expect(conversationId()).toBe(first);
      expect(useLabosAgentStore.getState().session?.entryPoint).toBe('corner');
      expect(useLabosAgentStore.getState()).toMatchObject({ isOpen: true, parked: null });
    });

    it('resume with nothing parked, a plain open after a park, and a close all start a new session', () => {
      const { actions } = useLabosAgentStore.getState();
      act(() => actions.openAgent({ context: story('n-1') }));
      act(() => actions.closeAgent());
      const first = conversationId();
      act(() => actions.openAgent({ context: story('n-1'), entryPoint: 'feedback-drawer', resume: true }));
      expect(conversationId()).not.toBe(first);
      expect(useLabosAgentStore.getState().session?.entryPoint).toBe('feedback-drawer');

      const second = conversationId();
      act(() => actions.parkForFeedback(parked));
      act(() => actions.openAgent({ context: story('n-1'), entryPoint: 'intro-entry' }));
      expect(conversationId()).not.toBe(second);

      act(() => actions.parkForFeedback(parked));
      act(() => actions.forgetParked());
      expect(useLabosAgentStore.getState().parked).toBeNull();
      act(() => actions.parkForFeedback(parked));
      act(() => actions.closeAgent());
      expect(useLabosAgentStore.getState().parked).toBeNull();
    });
  });
});
