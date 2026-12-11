import {
  getLoadedLabosAgentPanel,
  loadLabosAgentPanel,
  preloadLabosAgentPanelForMember,
} from '@/components/core/labos-agent/LabosAgentRoot/labosAgentPanelLoader';

// LAB-3589: the early start in `app/ClientDynamics.tsx` fetches the panel only for a browser with a session and the
// gate on. The panel factory counts each evaluation on globalThis; the tests run in order, the "no fetch" cases first.
const panelLoads = (): number => Reflect.get(globalThis, 'loaderPanelEvaluated') ?? 0;
jest.mock('@/components/core/labos-agent/LabosAgentPanel/LabosAgentPanel', () => {
  Object.assign(globalThis, { loaderPanelEvaluated: (Reflect.get(globalThis, 'loaderPanelEvaluated') ?? 0) + 1 });
  return { LabosAgentPanel: function MockPanel() {} };
});

let mockSession = false;
let mockGateOn = true;
jest.mock('@/utils/third-party.helper', () => ({ hasSession: () => mockSession }));
jest.mock('@/services/labos-agent/labos-agent.config', () => ({ isLabosAgentGateOn: () => mockGateOn }));

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('preloadLabosAgentPanelForMember (LAB-3589)', () => {
  it('fetches nothing without a session (signed out)', async () => {
    mockSession = false;
    mockGateOn = true;

    preloadLabosAgentPanelForMember();
    await flush();

    expect(panelLoads()).toBe(0);
  });

  it('fetches nothing for a member with the local gate off', async () => {
    mockSession = true;
    mockGateOn = false;

    preloadLabosAgentPanelForMember();
    await flush();

    expect(panelLoads()).toBe(0);
  });

  it('fetches the panel for a member with the gate on, and keeps it for later mounts', async () => {
    mockSession = true;
    mockGateOn = true;

    preloadLabosAgentPanelForMember();
    const panel = await loadLabosAgentPanel();

    expect(panelLoads()).toBe(1);
    expect(getLoadedLabosAgentPanel()).toBe(panel);
  });
});
