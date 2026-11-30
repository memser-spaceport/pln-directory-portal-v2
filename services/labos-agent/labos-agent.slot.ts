import type { LabosAgentEntryPoint, LabosAgentOpenContext } from '@/types/labos-agent.types';

import { isUnreadablePage, pageContextFromLocation } from './labos-agent.page-context';
import { useLabosAgentStore } from './store';

/**
 * LAB-3467: the agent slot is one right-hand drawer with two tabs, Agent | Feedback (dock prototype
 * `home-v2-agent-dock/AgentCorner` `SlotTabs`). The Agent tab is `LabosAgentPanel`, the Feedback tab is the LabOS-wide
 * feedback drawer. A tab press closes one and opens the other.
 *
 * The Feedback tab of the panel parks the agent as it is: its context, its locked page and the page chip. The Agent tab
 * of the feedback drawer opens it again from there, so the chat, and a removed page chip, come back. The chat lives in
 * the store and keeps streaming while the panel is closed. When the member has gone to another page since, the Agent
 * tab opens the agent on that page, as the corner does.
 */
type ParkedAgent = {
  context: LabosAgentOpenContext | null;
  pageLocked: boolean;
  readsPage: boolean;
  /** The page (path and query) the agent was parked on. */
  href: string;
};

let parked: ParkedAgent | null = null;

const currentHref = () => `${window.location.pathname}${window.location.search}`;

/** The corner, Ctrl/⌘ J and the Agent tab: open the agent with the page the member is on now (S5-R3). */
export function openAgentOnCurrentPage(uid: string | null | undefined, entryPoint: LabosAgentEntryPoint) {
  const context = pageContextFromLocation(window.location.pathname, window.location.search, uid);
  useLabosAgentStore
    .getState()
    .actions.openAgent({ context, entryPoint, pageLocked: isUnreadablePage(window.location.pathname) });
}

/** The panel's Feedback tab: remember the agent as it is, then close it. The chat stays in the store. */
export function parkAgentForFeedback() {
  const { context, pageLocked, readsPage, actions } = useLabosAgentStore.getState();
  parked = { context, pageLocked, readsPage, href: currentHref() };
  actions.closeAgent();
}

/** The feedback drawer closed without the Agent tab: nothing to come back to. */
export function forgetParkedAgent() {
  parked = null;
}

/** The feedback drawer's Agent tab: the parked agent on the same page, else the agent on the page the member is on. */
export function openAgentFromFeedbackTab(uid: string | null | undefined) {
  const back = parked && parked.href === currentHref() ? parked : null;
  parked = null;
  if (!back) {
    openAgentOnCurrentPage(uid, 'corner');
    return;
  }
  const { openAgent, setReadsPage } = useLabosAgentStore.getState().actions;
  openAgent({ context: back.context, pageLocked: back.pageLocked, entryPoint: 'corner' });
  // `openAgent` sets `readsPage` to true. A chip the member removed stays removed.
  if (!back.readsPage) setReadsPage(false);
}
