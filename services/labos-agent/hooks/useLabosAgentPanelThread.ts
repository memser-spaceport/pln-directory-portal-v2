'use client';

import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useCurrentUserStore } from '@/services/auth/store';
import type { LabosAgentTurn } from '@/types/labos-agent.types';

import { LABOS_AGENT_PANEL_CHAT_KEY } from '../constants';
import { loadPanelThread, readPanelThreadId, writePanelThreadId } from '../labos-agent.panel-thread';
import { savedThreadId } from '../labos-agent.thread-turns';
import { useLabosAgentStore } from '../store';
import { abortChatStream } from './useLabosAgentChat';

const NO_TURNS: LabosAgentTurn[] = [];

/**
 * LAB-3469 / LAB-3471: the panel chat belongs to the signed-in member and survives a reload. `LabosAgentRoot` runs
 * this once for the app.
 *
 * - The store's `panelOwner` follows the member. Sign-out or another member drops the panel chat (its stream stops)
 *   before anything of it can show.
 * - Each saved turn of the panel chat writes its thread id to the browser, under the member's uid.
 * - The first open after a page load (for a member inside the gate, `enabled`) loads that thread (T2) into the panel.
 */
export function useLabosAgentPanelThread(enabled: boolean) {
  const uid = useCurrentUserStore((st) => st.currentUser?.uid ?? null);
  const isHydrated = useCurrentUserStore((st) => st.isHydrated);
  const isOpen = useLabosAgentStore((st) => st.isOpen);
  const owner = useLabosAgentStore((st) => st.panelOwner);
  const setPanelOwner = useLabosAgentStore((st) => st.actions.setPanelOwner);
  const saved = useLabosAgentStore((st) => savedThreadId(st.chats[LABOS_AGENT_PANEL_CHAT_KEY]?.turns ?? NO_TURNS));
  const queryClient = useQueryClient();
  /** The member whose saved chat this page load already looked for. */
  const restoredFor = useRef<string | null>(null);

  useEffect(() => {
    if (!isHydrated) return;
    if (useLabosAgentStore.getState().panelOwner !== uid) abortChatStream(LABOS_AGENT_PANEL_CHAT_KEY);
    setPanelOwner(uid);
    if (restoredFor.current !== uid) restoredFor.current = null;
  }, [isHydrated, uid, setPanelOwner]);

  useEffect(() => {
    if (uid && owner === uid && saved) writePanelThreadId(uid, saved);
  }, [uid, owner, saved]);

  useEffect(() => {
    if (!enabled || !isOpen || !uid || owner !== uid || restoredFor.current === uid) return;
    restoredFor.current = uid;
    const { chats, panelLoad } = useLabosAgentStore.getState();
    // A chat of this page load (or a load in flight) stays as it is.
    if ((chats[LABOS_AGENT_PANEL_CHAT_KEY]?.turns.length ?? 0) > 0 || panelLoad) return;
    const threadId = readPanelThreadId(uid);
    if (threadId) void loadPanelThread(threadId, uid, queryClient);
  }, [enabled, isOpen, uid, owner, queryClient]);
}
