import type { QueryClient } from '@tanstack/react-query';

import { LABOS_AGENT_PANEL_CHAT_KEY } from './constants';
import { draftTargetKey } from './labos-agent.drafts';
import { LabosAgentError } from './labos-agent.errors';
import { getLabosAgentHistoryClient } from './labos-agent.history';
import { sentDrafts, toChatTurns } from './labos-agent.thread-turns';
import { refreshLabosAgentHistory } from './hooks/useLabosAgentThreads';
import { useLabosAgentStore } from './store';

/*
 * LAB-3471: the panel chat survives a reload. The browser keeps the thread id of the member's current panel chat (the
 * thread of its newest saved turn), under a key with the member uid, so another member on the same browser never
 * reads it. After a reload the panel's first open loads that thread (T2) with the mapping AI agent chat uses
 * (`toChatTurns`). A turn that was still streaming at the reload is not in the thread, so it is lost.
 * LAB-3472: a Recent chats row loads its thread the same way.
 */

const STORAGE_PREFIX = 'labos-agent-panel-thread:';

/** The storage key of a member's current panel thread. */
export const panelThreadStorageKey = (uid: string) => `${STORAGE_PREFIX}${uid}`;

/** A thread id is a UUID; anything long or empty is not ours. */
const isThreadId = (v: string | null): v is string => !!v && v.length <= 128;

export function readPanelThreadId(uid: string): string | null {
  try {
    const value = window.localStorage.getItem(panelThreadStorageKey(uid));
    return isThreadId(value) ? value : null;
  } catch {
    return null;
  }
}

export function writePanelThreadId(uid: string, threadId: string): void {
  try {
    window.localStorage.setItem(panelThreadStorageKey(uid), threadId);
  } catch {
    // Blocked storage: the chat still works, a reload starts a new one.
  }
}

/** New chat, or a saved thread that is gone: the next reload starts empty. Only `threadId` is cleared, when given. */
export function clearPanelThreadId(uid: string, threadId?: string): void {
  try {
    const key = panelThreadStorageKey(uid);
    if (threadId && window.localStorage.getItem(key) !== threadId) return;
    window.localStorage.removeItem(key);
  } catch {
    // Blocked storage: nothing was kept.
  }
}

/** The newest load wins. A New chat or a message cancels the load in flight. */
let loadToken = 0;

/** Stops a load in flight: its answer is dropped, and the panel stops saying "Loading" or "could not be loaded". */
export function cancelPanelLoad(): void {
  loadToken += 1;
  if (useLabosAgentStore.getState().panelLoad) useLabosAgentStore.getState().actions.setPanelLoad(null);
}

/**
 * Loads a saved thread (T2) into the panel as its one chat, for the member `uid`. It is dropped when the member
 * changed, a newer load started, or the member sent a message meanwhile (their new chat wins). `THREAD_NOT_FOUND`
 * (deleted, or not the member's) forgets the stored id and leaves an empty chat. Any other failure shows "This chat
 * could not be loaded." with Try again (`panelLoad.status === 'error'`).
 */
export async function loadPanelThread(threadId: string, uid: string, queryClient?: QueryClient): Promise<void> {
  loadToken += 1;
  const token = loadToken;
  const { actions } = useLabosAgentStore.getState();
  actions.setPanelLoad({ status: 'loading', threadId });
  const current = () => token === loadToken && useLabosAgentStore.getState().panelOwner === uid;
  try {
    const thread = await getLabosAgentHistoryClient().getThread(threadId);
    if (!current()) return;
    const state = useLabosAgentStore.getState();
    if ((state.chats[LABOS_AGENT_PANEL_CHAT_KEY]?.turns.length ?? 0) > 0) {
      actions.setPanelLoad(null);
      return;
    }
    sentDrafts(thread).forEach((d) => actions.markIntroTargetSent(draftTargetKey(d)));
    actions.loadPanelChat(thread.threadId, toChatTurns(thread));
    writePanelThreadId(uid, thread.threadId);
    actions.setPanelLoad(null);
  } catch (error) {
    if (!current()) return;
    if (error instanceof LabosAgentError && error.code === 'THREAD_NOT_FOUND') {
      clearPanelThreadId(uid, threadId);
      actions.setPanelLoad(null);
      // The row may still be in the cached list (deleted in another tab).
      if (queryClient) refreshLabosAgentHistory(queryClient, threadId);
      return;
    }
    actions.setPanelLoad({ status: 'error', threadId });
  }
}
