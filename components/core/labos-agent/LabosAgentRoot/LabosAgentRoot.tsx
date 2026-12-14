'use client';

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';

import { isPassthroughModalOpen } from '@/services/labos-agent/labos-agent.dialogs';
import { useCurrentUserStore } from '@/services/auth/store';
import { useLabosAgentAccessState } from '@/services/labos-agent/hooks/useLabosAgentAccess';
import { useLabosAgentDockEvents } from '@/services/labos-agent/hooks/useLabosAgentDockEvents';
import { useLabosAgentFollowPage } from '@/services/labos-agent/hooks/useLabosAgentFollowPage';
import { useLabosAgentPanelThread } from '@/services/labos-agent/hooks/useLabosAgentPanelThread';
import { useLabosAgentWidthVar } from '@/services/labos-agent/hooks/useLabosAgentWidth';
import { useLabosAgentStore } from '@/services/labos-agent/store';

import { LabosAgentResizeHandle } from '../LabosAgentResizeHandle/LabosAgentResizeHandle';
import { getLoadedLabosAgentPanel, loadLabosAgentPanel, type LabosAgentPanelComponent } from './labosAgentPanelLoader';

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
 * LAB-3589: the panel (with Markdown and the code highlighter) is a separate chunk. A signed-in member with the local
 * gate on fetches it while the access check runs (or once it says yes), so neither Ctrl/⌘ J nor `?agent=profile`
 * waits for it; `app/ClientDynamics.tsx` starts that fetch together with this component's own chunk. Signed-out visitors and members with the gate off never fetch it. If the fetch fails, the next open
 * tries once more; if that fails too, the agent closes so the corner comes back.
 */
export function LabosAgentRoot() {
  const access = useLabosAgentAccessState();
  const enabled = access === 'on';
  const signedIn = useCurrentUserStore((s) => s.isHydrated && !!s.currentUser);
  const isOpen = useLabosAgentStore((s) => s.isOpen);
  const context = useLabosAgentStore((s) => s.context);
  const closeAgent = useLabosAgentStore((s) => s.actions.closeAgent);
  const [Panel, setPanel] = useState<LabosAgentPanelComponent | null>(getLoadedLabosAgentPanel);
  const [failed, setFailed] = useState(false);

  // Read once for each open: a story that opens later stays above the panel, as any page content does.
  const overModal = useMemo(() => isOpen && isPassthroughModalOpen(), [isOpen]);
  useLabosAgentDockEvents(!!enabled && isOpen);
  useLabosAgentWidthVar(!!enabled);
  useLabosAgentPanelThread(!!enabled);
  useLabosAgentFollowPage();

  // First load: a signed-in member with the gate on (access `unknown` or `on`). After a failure: the next open.
  const load = !Panel && (failed ? enabled && isOpen : signedIn && access !== 'off');
  useEffect(() => {
    if (!load) return;
    let live = true;
    const isRetry = failed;
    loadLabosAgentPanel()
      .then((panel) => {
        if (live) setPanel(() => panel);
      })
      .catch((error) => {
        console.error(error);
        if (!live) return;
        if (isRetry) closeAgent();
        else setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [load, failed, closeAgent]);

  if (!enabled || !isOpen || !Panel) return null;
  return (
    <>
      {createPortal(<Panel context={context} onClose={closeAgent} overModal={overModal} />, document.body)}
      <LabosAgentResizeHandle tab="agent" overModal={overModal} />
    </>
  );
}
