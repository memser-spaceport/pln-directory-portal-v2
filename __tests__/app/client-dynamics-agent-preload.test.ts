// LAB-3589: the agent root's loader in app/ClientDynamics.tsx starts the panel fetch at the same time as the root's own
// chunk, so on a slow network the panel is not queued behind the root. next/dynamic is replaced by a stub that hands
// back each loader, so the test can run the agent root's loader on its own.
jest.mock('next/dynamic', () => ({
  __esModule: true,
  default: (loader: () => Promise<unknown>) => ({ loader }),
}));

const mockPreload = jest.fn();
jest.mock('@/components/core/labos-agent/LabosAgentRoot/labosAgentPanelLoader', () => ({
  preloadLabosAgentPanelForMember: () => mockPreload(),
}));
jest.mock('@/components/core/labos-agent/LabosAgentRoot/LabosAgentRoot', () => ({ LabosAgentRoot: 'root' }));

import * as dynamics from '@/app/ClientDynamics';

describe('ClientDynamics LabosAgentRoot loader (LAB-3589)', () => {
  it('starts the panel preload when the root chunk is requested, before the root resolves', async () => {
    const { loader } = dynamics.LabosAgentRoot as unknown as { loader: () => Promise<unknown> };

    const root = loader();
    expect(mockPreload).toHaveBeenCalledTimes(1);

    await expect(root).resolves.toBe('root');
  });

  it('does not start the preload just by loading the module', () => {
    jest.isolateModules(() => {
      mockPreload.mockClear();
      require('@/app/ClientDynamics');
      expect(mockPreload).not.toHaveBeenCalled();
    });
  });
});
