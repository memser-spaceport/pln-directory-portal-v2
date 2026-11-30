import type { LabosAgentEntryPoint } from '@/types/labos-agent.types';

import { isUnreadablePage, pageContextFromLocation } from './labos-agent.page-context';
import { type LabosAgentComposerDraft, useLabosAgentStore } from './store';

/**
 * LAB-3467: the agent slot is one right-hand drawer with two tabs, Agent | Feedback (dock prototype
 * `home-v2-agent-dock/AgentCorner` `SlotTabs`). The Agent tab is `LabosAgentPanel`, the Feedback tab is the LabOS-wide
 * feedback drawer. A tab press closes one and opens the other.
 *
 * The Feedback tab of the panel parks the agent as it is (`parked` in the store): its context, its locked page and the
 * page chip. The Agent tab of the feedback drawer opens it again from there, so the chat, and a removed page chip, come
 * back. The chat lives in the store and keeps streaming while the panel is closed. When the member has gone to another
 * page since, the Agent tab opens the agent on that page, as the corner does. Either way a tab switch keeps the dock
 * session (no `agent-dock-closed` and `agent-dock-opened` pair): closing the drawer ends it.
 */

const currentHref = () => `${window.location.pathname}${window.location.search}`;

/** The corner, Ctrl/⌘ J and the Agent tab: open the agent with the page the member is on now (S5-R3). */
export function openAgentOnCurrentPage(
  uid: string | null | undefined,
  entryPoint: LabosAgentEntryPoint,
  resume = false,
) {
  const context = pageContextFromLocation(window.location.pathname, window.location.search, uid);
  useLabosAgentStore
    .getState()
    .actions.openAgent({ context, entryPoint, pageLocked: isUnreadablePage(window.location.pathname), resume });
}

/**
 * The panel's Feedback tab: remember the agent as it is, with the unsent composer text and chips, then close it. The
 * chat and the dock session stay.
 */
export function parkAgentForFeedback(draft: LabosAgentComposerDraft | null = null) {
  const { context, pageLocked, readsPage, actions } = useLabosAgentStore.getState();
  const kept = draft && (draft.text.trim() || draft.mentions.length) ? draft : null;
  actions.parkForFeedback({ context, pageLocked, readsPage, href: currentHref(), draft: kept });
}

/** The feedback drawer closed without the Agent tab: nothing to come back to, and the parked session ends. */
export function forgetParkedAgent() {
  if (useLabosAgentStore.getState().parked) useLabosAgentStore.getState().actions.forgetParked();
}

/** What the drawer's Agent tab did, for `agent-slot-agent-tab-clicked`. */
export interface AgentTabResult {
  /** The panel's Feedback tab had parked the agent: its dock session goes on. */
  resumed: boolean;
  /** The member is still on the page the agent was parked on: the same context and page chip come back. */
  samePage: boolean;
}

/**
 * The feedback drawer's Agent tab, and Ctrl/⌘ J while the Feedback tab holds a parked agent: the parked agent on the
 * same page, else the agent on the page the member is on. A parked agent keeps its dock session (its `entryPoint` too:
 * the `entryPoint` given here is ignored then). With nothing parked, a new session starts with this `entryPoint`.
 */
export function openParkedOrCurrentAgent(
  uid: string | null | undefined,
  entryPoint: LabosAgentEntryPoint,
): AgentTabResult {
  const { parked, actions } = useLabosAgentStore.getState();
  if (!parked || parked.href !== currentHref()) {
    openAgentOnCurrentPage(uid, entryPoint, true);
    return { resumed: !!parked, samePage: false };
  }
  actions.openAgent({ context: parked.context, pageLocked: parked.pageLocked, entryPoint, resume: true });
  // `openAgent` sets `readsPage` to true. A chip the member removed stays removed.
  if (!parked.readsPage) actions.setReadsPage(false);
  return { resumed: true, samePage: true };
}

/**
 * The feedback drawer's Agent tab (`openParkedOrCurrentAgent`). With nothing parked (the drawer opened from the corner or
 * the (?) menu), a new session starts with `entryPoint` `feedback-drawer`.
 */
export const openAgentFromFeedbackTab = (uid: string | null | undefined): AgentTabResult =>
  openParkedOrCurrentAgent(uid, 'feedback-drawer');
