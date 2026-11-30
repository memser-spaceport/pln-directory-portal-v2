'use client';

import { useEffect, useRef } from 'react';

import { useLabosAgentAnalytics } from '@/analytics/labos-agent.analytics';
import type { LabosAgentSession } from '@/types/labos-agent.types';

import { useLabosAgentStore } from '../store';

/**
 * LAB-3297: `agent-dock-opened` when the panel shows, and `agent-dock-closed` when it closes or when a new context
 * replaces the session. A close sends no `agent-action-cancelled`: a card that waits stays in the chat, and the
 * member can still Send, Confirm or Cancel it after a reopen (V0-R6). `LabosAgentRoot` runs this
 * once for the app. `shown` is true when the panel renders (open and the member passes the gate).
 *
 * LAB-3467: the panel's Feedback tab parks the agent (`parked` in the store). The panel closes, but the session goes on
 * for the drawer's Agent tab, so a tab switch sends neither event. A drawer closed without the Agent tab ends it.
 */
export function useLabosAgentDockEvents(shown: boolean) {
  const session = useLabosAgentStore((s) => s.session);
  const parked = useLabosAgentStore((s) => !!s.parked);
  const { onDockOpened, onDockClosed } = useLabosAgentAnalytics();
  /** The session of the panel on the screen, with its latest counts. `null` when the panel does not show. */
  const active = useRef<LabosAgentSession | null>(null);

  useEffect(() => {
    const close = (ended: LabosAgentSession) => {
      onDockClosed(ended, {
        turnCount: ended.turnCount,
        actionCount: ended.actionCount,
        confirmedCount: ended.confirmedCount,
        openMs: Math.max(0, Date.now() - ended.openedAt),
      });
    };

    const current = active.current;
    if (!shown && parked && current && session?.conversationId === current.conversationId) {
      // The Feedback tab holds the session: keep its latest counts for the Agent tab or the close.
      active.current = session;
      return;
    }
    if (!shown || !session) {
      if (current) close(current);
      active.current = null;
      return;
    }
    if (current?.conversationId === session.conversationId) {
      // The same session: keep its latest counts for the close.
      active.current = session;
      return;
    }
    if (current) close(current);
    active.current = session;
    onDockOpened(session);
  }, [shown, parked, session, onDockOpened, onDockClosed]);
}
