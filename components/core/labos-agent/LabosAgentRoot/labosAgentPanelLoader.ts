import { isLabosAgentGateOn } from '@/services/labos-agent/labos-agent.config';
import { hasSession } from '@/utils/third-party.helper';

/**
 * LAB-3589: the agent panel (with Markdown and the code highlighter) is a separate chunk, fetched only for a signed-in
 * member with the local gate on. The bundler shares one request between the root and the early start below, and
 * fetches again after a failure.
 */
export type LabosAgentPanelComponent = (typeof import('../LabosAgentPanel/LabosAgentPanel'))['LabosAgentPanel'];

let loaded: LabosAgentPanelComponent | null = null;

/** The panel, once loaded (kept for the page's life, so a remount shows it at once). */
export const getLoadedLabosAgentPanel = (): LabosAgentPanelComponent | null => loaded;

export const loadLabosAgentPanel = (): Promise<LabosAgentPanelComponent> =>
  import('../LabosAgentPanel/LabosAgentPanel').then((m) => (loaded = m.LabosAgentPanel));

/**
 * Starts the fetch together with the agent root's own chunk (`app/ClientDynamics.tsx`), when the browser has a session
 * and the local gate is on, so the panel is not queued behind the root on a slow network. Signed-out visitors and
 * members with the gate off fetch nothing.
 */
export function preloadLabosAgentPanelForMember(): void {
  if (typeof window === 'undefined' || !hasSession() || !isLabosAgentGateOn()) return;
  loadLabosAgentPanel().catch(() => undefined); // the root retries on open
}
