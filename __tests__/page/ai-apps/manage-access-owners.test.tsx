import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { ManageAccessModal } from '@/components/page/ai-apps/AiAppsPage/components/ManageAccessModal';
import { AiApp, AiAppAccessSettings } from '@/services/ai-apps/ai-apps.service';

let mockSettings: AiAppAccessSettings | null = null;
jest.mock('@/services/ai-apps/hooks/useAiAppAccess', () => ({
  useAiAppAccess: () => ({ settings: mockSettings, error: null, isLoading: false }),
}));

jest.mock('@/services/ai-apps/hooks/useSaveAiAppAccess', () => ({
  useSaveAiAppAccess: () => ({ mutateAsync: jest.fn(), isPending: false }),
}));

jest.mock('@/services/ai-apps/hooks/useAiAppAccessCandidates', () => ({
  useAiAppAccessCandidates: () => ({ results: [], isSearching: false, isIdle: true }),
}));

jest.mock('@/analytics/ai-apps.analytics', () => ({
  useAiAppsAnalytics: () => ({
    onManageAccessOpened: jest.fn(),
    onAccessSaved: jest.fn(),
    onAccessSaveFailed: jest.fn(),
    onEnvironmentSelected: jest.fn(),
    onAccessRedeployPrompted: jest.fn(),
    onAccessRedeployClicked: jest.fn(),
    onAccessRedeployDismissed: jest.fn(),
  }),
}));

jest.mock('@/services/auth/store', () => ({
  useCurrentUserStore: () => ({ currentUser: { uid: 'owner-1' } }),
}));

const mockAddOwner = jest.fn();
const mockRemoveOwner = jest.fn();
jest.mock('@/services/ai-apps/ai-apps.service', () => ({
  ...jest.requireActual('@/services/ai-apps/ai-apps.service'),
  addAiAppOwner: (...args: unknown[]) => mockAddOwner(...args),
  removeAiAppOwner: (...args: unknown[]) => mockRemoveOwner(...args),
  fetchAiAppAdmins: jest.fn(async () => ({ data: { admins: [] }, error: null })),
}));

function buildApp(overrides: Partial<AiApp> = {}): AiApp {
  return {
    uid: 'app-1',
    memberUid: 'owner-1',
    appId: 'news-summarizer',
    name: 'News Summarizer',
    description: 'Summarize recent news.',
    status: 'READY',
    notes: null,
    url: null,
    httpUrl: null,
    host: null,
    port: null,
    deploymentId: 'deploy-1',
    requiredEnvVars: [],
    providedEnvVars: [],
    createdAt: '2026-07-01T00:00:00.000Z',
    updatedAt: '2026-07-01T00:00:00.000Z',
    access: 'PRIVATE',
    canDelete: true,
    member: { uid: 'owner-1', name: 'Ada', image: null },
    owners: [
      { uid: 'owner-1', name: 'Ada', image: null },
      { uid: 'owner-2', name: 'Remi', image: null },
    ],
    ...overrides,
  };
}

function renderModal(app: AiApp, onClose = jest.fn()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return {
    onClose,
    ...render(
      <QueryClientProvider client={client}>
        <ManageAccessModal app={app} onClose={onClose} />
      </QueryClientProvider>,
    ),
  };
}

describe('ManageAccessModal owners', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSettings = { access: 'PRIVATE', directLinkGateReady: true, members: [] };
  });

  it('shows the owners section and both owners in the private list', () => {
    renderModal(buildApp());
    expect(screen.getByRole('region', { name: 'Owners' })).toBeInTheDocument();
    expect(screen.getAllByText('Ada').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Remi').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Owner').length).toBeGreaterThan(1);
  });

  it('hides remove when only one owner remains', () => {
    renderModal(buildApp({ owners: [{ uid: 'owner-1', name: 'Ada', image: null }] }));
    expect(screen.queryByRole('button', { name: /remove ada/i })).not.toBeInTheDocument();
  });

  it('asks for confirmation before an owner removes themselves, then closes', async () => {
    mockRemoveOwner.mockResolvedValue({
      data: { owners: [{ uid: 'owner-2', name: 'Remi', image: null }] },
      error: null,
    });
    const confirm = jest.spyOn(window, 'confirm').mockReturnValue(true);
    const { onClose } = renderModal(buildApp());

    fireEvent.click(screen.getByRole('button', { name: /remove ada/i }));

    await waitFor(() => expect(mockRemoveOwner).toHaveBeenCalledWith('app-1', 'owner-1'));
    expect(confirm).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
    confirm.mockRestore();
  });
});
