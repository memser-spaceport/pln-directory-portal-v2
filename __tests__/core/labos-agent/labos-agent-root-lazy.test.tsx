import '@testing-library/jest-dom';
import { act, render, screen, waitFor } from '@testing-library/react';

import { LabosAgentRoot } from '@/components/core/labos-agent/LabosAgentRoot/LabosAgentRoot';
import type { LabosAgentAccessState } from '@/services/labos-agent/hooks/useLabosAgentAccess';
import { useCurrentUserStore } from '@/services/auth/store';
import { useLabosAgentStore } from '@/services/labos-agent/store';
import type { IUserInfo } from '@/types/shared.types';

// LAB-3589: the panel is fetched only for a signed-in member with the local gate on. Its factory runs when the module
// is first required and counts that on globalThis (a static import would run it before any const here exists). The
// tests run in order: the cases that must not load come before anything loads the panel.
const panelLoads = (): number => Reflect.get(globalThis, 'agentPanelEvaluated') ?? 0;
jest.mock('@/components/core/labos-agent/LabosAgentPanel/LabosAgentPanel', () => {
  Object.assign(globalThis, { agentPanelEvaluated: (Reflect.get(globalThis, 'agentPanelEvaluated') ?? 0) + 1 });
  return { LabosAgentPanel: () => <div data-testid="agent-panel" /> };
});
jest.mock('@/components/core/labos-agent/LabosAgentResizeHandle/LabosAgentResizeHandle', () => ({
  LabosAgentResizeHandle: () => <div data-testid="agent-resize-handle" />,
}));

let mockAccess: LabosAgentAccessState = 'off';
jest.mock('@/services/labos-agent/hooks/useLabosAgentAccess', () => ({
  useLabosAgentAccessState: () => mockAccess,
  useLabosAgentAccess: () => mockAccess === 'on',
}));
jest.mock('@/services/labos-agent/hooks/useLabosAgentDockEvents', () => ({ useLabosAgentDockEvents: () => {} }));
jest.mock('@/services/labos-agent/hooks/useLabosAgentFollowPage', () => ({ useLabosAgentFollowPage: () => {} }));
jest.mock('@/services/labos-agent/hooks/useLabosAgentPanelThread', () => ({ useLabosAgentPanelThread: () => {} }));
jest.mock('@/services/labos-agent/hooks/useLabosAgentWidth', () => ({ useLabosAgentWidthVar: () => {} }));

const member = { uid: 'member-1', name: 'Member' } as IUserInfo;
const flush = () => act(async () => new Promise((r) => setTimeout(r, 0)));
const setVisitor = (state: { currentUser: IUserInfo | null; isHydrated: boolean }) =>
  act(() => useCurrentUserStore.setState(state));

describe('LabosAgentRoot loads the panel code only for a signed-in member (LAB-3589)', () => {
  afterEach(() => {
    act(() => useLabosAgentStore.setState({ isOpen: false }));
  });

  it('does not load the panel for a signed-out visitor', async () => {
    setVisitor({ currentUser: null, isHydrated: true });
    mockAccess = 'off';

    render(<LabosAgentRoot />);
    await flush();

    expect(panelLoads()).toBe(0);
  });

  it('does not load the panel while the member store is not hydrated yet', async () => {
    setVisitor({ currentUser: null, isHydrated: false });
    mockAccess = 'unknown';

    render(<LabosAgentRoot />);
    await flush();

    expect(panelLoads()).toBe(0);
  });

  it('does not load or show the panel for a member with the gate off, even when something opens the agent', async () => {
    setVisitor({ currentUser: member, isHydrated: true });
    mockAccess = 'off';
    act(() => useLabosAgentStore.setState({ isOpen: true }));

    render(<LabosAgentRoot />);
    await flush();

    expect(panelLoads()).toBe(0);
    expect(screen.queryByTestId('agent-panel')).not.toBeInTheDocument();
  });

  it('starts the load while the access check is still running, and shows nothing yet', async () => {
    setVisitor({ currentUser: member, isHydrated: true });
    mockAccess = 'unknown';

    render(<LabosAgentRoot />);

    await waitFor(() => expect(panelLoads()).toBe(1));
    expect(screen.queryByTestId('agent-panel')).not.toBeInTheDocument();
    expect(screen.queryByTestId('agent-resize-handle')).not.toBeInTheDocument();
  });

  it('shows the preloaded panel on the same render as the open', () => {
    setVisitor({ currentUser: member, isHydrated: true });
    mockAccess = 'on';
    render(<LabosAgentRoot />);

    act(() => useLabosAgentStore.setState({ isOpen: true }));

    // No await: the code is already in, so ⌘J or `?agent=profile` opens the panel with no extra wait.
    expect(screen.getByTestId('agent-panel')).toBeInTheDocument();
    expect(screen.getByTestId('agent-resize-handle')).toBeInTheDocument();
  });
});
