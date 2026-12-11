import '@testing-library/jest-dom';
import { act, render, screen, waitFor } from '@testing-library/react';

import { LabosAgentRoot } from '@/components/core/labos-agent/LabosAgentRoot/LabosAgentRoot';
import { useCurrentUserStore } from '@/services/auth/store';
import { useLabosAgentStore } from '@/services/labos-agent/store';
import type { IUserInfo } from '@/types/shared.types';

// LAB-3589: a failed panel fetch is retried on the next open; if the retry fails too, the agent closes so the corner
// comes back. The factory throws while `agentPanelFailures` is above 0, so that many loads fail; jest runs a throwing
// mock factory again on the next require, as a browser fetches a failed chunk again. Its own file: the root keeps a
// loaded panel for the whole module, so the test that ends with a loaded panel runs last.
const attempts = (): number => Reflect.get(globalThis, 'agentPanelAttempts') ?? 0;
jest.mock('@/components/core/labos-agent/LabosAgentPanel/LabosAgentPanel', () => {
  Object.assign(globalThis, { agentPanelAttempts: (Reflect.get(globalThis, 'agentPanelAttempts') ?? 0) + 1 });
  const failures: number = Reflect.get(globalThis, 'agentPanelFailures') ?? 0;
  if (failures > 0) {
    Object.assign(globalThis, { agentPanelFailures: failures - 1 });
    throw new Error('ChunkLoadError');
  }
  return { LabosAgentPanel: () => <div data-testid="agent-panel" /> };
});
jest.mock('@/components/core/labos-agent/LabosAgentResizeHandle/LabosAgentResizeHandle', () => ({
  LabosAgentResizeHandle: () => null,
}));

jest.mock('@/services/labos-agent/hooks/useLabosAgentAccess', () => ({
  useLabosAgentAccessState: () => 'on',
  useLabosAgentAccess: () => true,
}));
jest.mock('@/services/labos-agent/hooks/useLabosAgentDockEvents', () => ({ useLabosAgentDockEvents: () => {} }));
jest.mock('@/services/labos-agent/hooks/useLabosAgentFollowPage', () => ({ useLabosAgentFollowPage: () => {} }));
jest.mock('@/services/labos-agent/hooks/useLabosAgentPanelThread', () => ({ useLabosAgentPanelThread: () => {} }));
jest.mock('@/services/labos-agent/hooks/useLabosAgentWidth', () => ({ useLabosAgentWidthVar: () => {} }));

const member = { uid: 'member-1', name: 'Member' } as IUserInfo;
const failNextLoads = (n: number) => Object.assign(globalThis, { agentPanelFailures: n });

describe('LabosAgentRoot retries a failed panel fetch (LAB-3589)', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    act(() => useCurrentUserStore.setState({ currentUser: member, isHydrated: true }));
  });

  afterEach(() => {
    (console.error as jest.Mock).mockRestore();
    act(() => useLabosAgentStore.setState({ isOpen: false }));
  });

  it('closes the agent when the retry on open fails too, so the corner comes back', async () => {
    failNextLoads(2);
    render(<LabosAgentRoot />);
    await waitFor(() => expect(attempts()).toBe(1));

    act(() => useLabosAgentStore.setState({ isOpen: true }));

    await waitFor(() => expect(useLabosAgentStore.getState().isOpen).toBe(false));
    expect(attempts()).toBe(2);
    expect(screen.queryByTestId('agent-panel')).not.toBeInTheDocument();
  });

  it('shows the panel when the preload failed but the retry on open works', async () => {
    const before = attempts();
    failNextLoads(1);
    render(<LabosAgentRoot />);
    await waitFor(() => expect(attempts()).toBe(before + 1));
    expect(screen.queryByTestId('agent-panel')).not.toBeInTheDocument();

    act(() => useLabosAgentStore.setState({ isOpen: true }));

    expect(await screen.findByTestId('agent-panel')).toBeInTheDocument();
    expect(attempts()).toBe(before + 2);
    expect(useLabosAgentStore.getState().isOpen).toBe(true);
  });
});
