import type { QueryClient } from '@tanstack/react-query';

import { LABOS_AGENT_PANEL_CHAT_KEY } from './constants';
import { draftTargetKey } from './labos-agent.drafts';
import { LabosAgentError } from './labos-agent.errors';
import { getLabosAgentHistoryClient } from './labos-agent.history';
import { sentDrafts, toChatTurns } from './labos-agent.thread-turns';
import { isInPanelWindow } from './labos-agent.panel-window';
import { refreshLabosAgentHistory } from './hooks/useLabosAgentThreads';
import { useLabosAgentStore } from './store';

/*
 * LAB-3471: the panel chat survives a reload. The browser keeps the thread id of the member's current panel chat (the
 * thread of its newest saved turn), under a key with the member uid, so another member on the same browser never
 * reads it. After a reload the panel's first open loads that thread (T2) with the mapping AI agent chat uses
 * (`toChatTurns`). A turn that was still streaming at the reload is not in the thread, so it is lost.
 * LAB-3472: a Recent chats row loads its thread the same way.
 * LAB-3749: the time of the last activity is stored with the thread id. The stored chat counts for 30 minutes since then.
 */

const STORAGE_PREFIX = 'labos-agent-panel-thread:';

/** The storage key of a member's current panel thread. */
export const panelThreadStorageKey = (uid: string) => `${STORAGE_PREFIX}${uid}`;

/** The member's stored panel chat: its thread and its last activity (ms). */
interface StoredPanelThread {
  threadId: string;
  activeAt: number;
}

/** A thread id is a UUID; anything long or empty is not ours. */
const isThreadId = (v: unknown): v is string => typeof v === 'string' && !!v && v.length <= 128;

/** The stored chat. `null` for no value, a broken one, or one from before LAB-3749 (a thread id with no time). */
function parseStored(uid: string): StoredPanelThread | null {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(panelThreadStorageKey(uid)) ?? 'null');
    if (!value || typeof value !== 'object') return null;
    const { threadId, activeAt } = value as Partial<Record<keyof StoredPanelThread, unknown>>;
    return isThreadId(threadId) && typeof activeAt === 'number' ? { threadId, activeAt } : null;
  } catch {
    return null; // Blocked storage, or no JSON.
  }
}

/** The member's stored panel chat, while it is inside the 30 minutes. */
export function readPanelThread(uid: string): StoredPanelThread | null {
  const stored = parseStored(uid);
  return stored && isInPanelWindow(stored.activeAt) ? stored : null;
}

function writePanelThread(uid: string, stored: StoredPanelThread): void {
  try {
    window.localStorage.setItem(panelThreadStorageKey(uid), JSON.stringify(stored));
  } catch {
    // Blocked storage: the chat still works, a reload starts a new one.
  }
}

/**
 * Activity in the panel chat now (a message sent, an answer finished): the 30 minutes start again, in this tab and,
 * once the chat has a saved thread, in the browser.
 */
export function touchPanelChat(threadId: string | null): void {
  const { panelOwner, actions } = useLabosAgentStore.getState();
  const activeAt = Date.now();
  actions.setPanelActiveAt(activeAt);
  if (panelOwner && threadId) writePanelThread(panelOwner, { threadId, activeAt });
}

/** New chat, or a saved thread that is gone: the next reload starts empty. Only `threadId` is cleared, when given. */
export function clearPanelThreadId(uid: string, threadId?: string): void {
  try {
    if (threadId && parseStored(uid)?.threadId !== threadId) return;
    window.localStorage.removeItem(panelThreadStorageKey(uid));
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
 * LAB-3749: a restore passes `restoredAt`, the stored time of the last activity. It does not start the 30 minutes again
 * and writes nothing: another tab may have stored a newer chat meanwhile. A chat the member opens (a History row, Try
 * again) counts from now and becomes the stored one.
 */
export async function loadPanelThread(
  threadId: string,
  uid: string,
  { queryClient, restoredAt }: { queryClient?: QueryClient; restoredAt?: number } = {},
): Promise<void> {
  loadToken += 1;
  const token = loadToken;
  const { actions } = useLabosAgentStore.getState();
  const activeAt = restoredAt ?? Date.now();
  actions.setPanelActiveAt(activeAt);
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
    if (restoredAt === undefined) writePanelThread(uid, { threadId: thread.threadId, activeAt });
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
