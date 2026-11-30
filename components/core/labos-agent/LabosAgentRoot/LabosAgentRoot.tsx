'use client';

import { useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';

import { useFeedbackAnalytics } from '@/analytics/feedback.analytics';
import { useFeedbackDrawerStore } from '@/services/feedback/store';
import { isPassthroughModalOpen } from '@/services/labos-agent/labos-agent.dialogs';
import { useLabosAgentAccess } from '@/services/labos-agent/hooks/useLabosAgentAccess';
import { useLabosAgentDockEvents } from '@/services/labos-agent/hooks/useLabosAgentDockEvents';
import { useLabosAgentFollowPage } from '@/services/labos-agent/hooks/useLabosAgentFollowPage';
import { useLabosAgentPanelThread } from '@/services/labos-agent/hooks/useLabosAgentPanelThread';
import { useLabosAgentWidthVar } from '@/services/labos-agent/hooks/useLabosAgentWidth';
import { parkAgentForFeedback } from '@/services/labos-agent/labos-agent.slot';
import { useLabosAgentStore } from '@/services/labos-agent/store';

import { LabosAgentPanel } from '../LabosAgentPanel/LabosAgentPanel';
import { LabosAgentResizeHandle } from '../LabosAgentResizeHandle/LabosAgentResizeHandle';

/**
 * Mounts the agent panel once for the whole app (LAB-3298), through `app/ClientDynamics.tsx` (client-only). Renders
 * nothing until a caller runs `openAgent` and the visitor passes the gate (`useLabosAgentAccess`). LAB-3469: the panel
 * has one chat, in the store, on every page: a reopen or another page shows the same chat, and the page chip follows
 * the page (`useLabosAgentFollowPage`). LAB-3471: a reload restores it from its saved thread (`useLabosAgentPanelThread`).
 *
 * LAB-3302: the panel portals to `<body>`. When it opens over the news story modal (`isPassthroughModalOpen`), it goes
 * above the story (`overModal`) and stays out of the story's `inert` background.
 *
 * LAB-3297: the dock events (`agent-dock-opened`, `agent-dock-closed`) fire here, for every way to open the panel.
 *
 * LAB-3429: the slot width (`--labos-agent-w` on `<html>`) is set here for a member with the agent, so the Feedback tab
 * wears it too. The panel's left edge resizes it from 960px.
 *
 * LAB-3467: where the feedback drawer is the slot's other tab (`slotTabs`, set by `GlobalFeedback`), the panel's
 * header is the Agent | Feedback tabs. Feedback parks the agent (`parkAgentForFeedback`) and opens the drawer, with the
 * corner Feedback tab's `feedback-button-click`. Over the news story the drawer would open under the story, so the
 * panel keeps its plain title there.
 */
export function LabosAgentRoot() {
  const enabled = useLabosAgentAccess();
  const isOpen = useLabosAgentStore((s) => s.isOpen);
  const context = useLabosAgentStore((s) => s.context);
  const closeAgent = useLabosAgentStore((s) => s.actions.closeAgent);
  const slotTabs = useFeedbackDrawerStore((s) => s.slotTabs);
  const openDrawer = useFeedbackDrawerStore((s) => s.actions.openDrawer);
  const feedbackAnalytics = useFeedbackAnalytics();

  // Read once for each open: a story that opens later stays above the panel, as any page content does.
  const overModal = useMemo(() => isOpen && isPassthroughModalOpen(), [isOpen]);
  useLabosAgentDockEvents(!!enabled && isOpen);
  useLabosAgentWidthVar(!!enabled);
  useLabosAgentPanelThread(!!enabled);
  useLabosAgentFollowPage();

  const openFeedback = useCallback(() => {
    feedbackAnalytics.onFeedbackButtonClick({ source: 'floating-button', page: window.location.pathname });
    parkAgentForFeedback();
    openDrawer();
  }, [feedbackAnalytics, openDrawer]);

  if (!enabled || !isOpen) return null;
  return (
    <>
      {createPortal(
        <LabosAgentPanel
          context={context}
          onClose={closeAgent}
          overModal={overModal}
          onOpenFeedback={slotTabs && !overModal ? openFeedback : undefined}
        />,
        document.body,
      )}
      <LabosAgentResizeHandle tab="agent" overModal={overModal} />
    </>
  );
}
