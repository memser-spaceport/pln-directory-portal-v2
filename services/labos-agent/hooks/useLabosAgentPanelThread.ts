'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useCurrentUserStore } from '@/services/auth/store';

import { LABOS_AGENT_PANEL_CHAT_KEY } from '../constants';
import { holdsPanelChat } from '../labos-agent.open-cards';
import { loadPanelThread, readPanelThread } from '../labos-agent.panel-thread';
import { abortChatStream } from '../labos-agent.streams';
import { useLabosAgentStore } from '../store';

/**
 * LAB-3469 / LAB-3471: the panel chat belongs to the signed-in member and survives a reload. `LabosAgentRoot` runs
 * this once for the app.
 *
 * - The store's `panelOwner` follows the member. Sign-out or another member drops the panel chat (its stream stops)
 *   before anything of it can show.
 * - The first open after a page load (for a member inside the gate, `enabled`) loads the member's stored thread (T2)
 *   into the panel. LAB-3749: only inside 30 minutes since its last activity, and again on the open that drops an old
 *   chat (another tab may have an active one).
 */
export function useLabosAgentPanelThread(enabled: boolean) {
  const uid = useCurrentUserStore((st) => st.currentUser?.uid ?? null);
  const isHydrated = useCurrentUserStore((st) => st.isHydrated);
  const isOpen = useLabosAgentStore((st) => st.isOpen);
  const owner = useLabosAgentStore((st) => st.panelOwner);
  const setPanelOwner = useLabosAgentStore((st) => st.actions.setPanelOwner);
  const restored = useLabosAgentStore((st) => st.panelRestored);
  const markPanelRestored = useLabosAgentStore((st) => st.actions.markPanelRestored);
  const held = useLabosAgentStore((st) =>
    holdsPanelChat(st.chats[LABOS_AGENT_PANEL_CHAT_KEY]?.turns ?? [], st.sentIntroTargets),
  );
  const setPanelHeld = useLabosAgentStore((st) => st.actions.setPanelHeld);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isHydrated) return;
    if (useLabosAgentStore.getState().panelOwner !== uid) abortChatStream(LABOS_AGENT_PANEL_CHAT_KEY);
    setPanelOwner(uid);
  }, [isHydrated, uid, setPanelOwner]);

  // LAB-3749: `openAgent` reads this when a closed panel opens after 30 minutes.
  useEffect(() => setPanelHeld(held), [held, setPanelHeld]);

  useEffect(() => {
    if (!enabled || !isOpen || !uid || owner !== uid || restored) return;
    markPanelRestored();
    const { chats, panelLoad } = useLabosAgentStore.getState();
    // A chat of this page load (or a load in flight) stays as it is.
    if ((chats[LABOS_AGENT_PANEL_CHAT_KEY]?.turns.length ?? 0) > 0 || panelLoad) return;
    const stored = readPanelThread(uid);
    if (stored) void loadPanelThread(stored.threadId, uid, { queryClient, restoredAt: stored.activeAt });
  }, [enabled, isOpen, uid, owner, restored, markPanelRestored, queryClient]);
}
