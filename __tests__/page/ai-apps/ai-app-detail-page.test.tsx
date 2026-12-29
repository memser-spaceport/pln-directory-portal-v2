import '@testing-library/jest-dom';
import { act, render, screen, fireEvent, waitFor, within } from '@testing-library/react';

import { AiAppDetailPage } from '@/components/page/ai-apps/AiAppDetailPage';
import { AiApp, recordAiAppView } from '@/services/ai-apps/ai-apps.service';

const mockAnalytics = {
  onDetailPageViewed: jest.fn(),
  onDraftSetupViewed: jest.fn(),
  onIframeLoadFailed: jest.fn(),
  onIframeLoaded: jest.fn(),
  onDeploymentLogsOpened: jest.fn(),
  onEnvironmentSelected: jest.fn(),
  onPrivateBlocked: jest.fn(),
};

let mockUseAiAppReturn: {
  app: AiApp | null;
  isLoading: boolean;
  isError: boolean;
  errorKind?: 'forbidden' | 'not-found' | 'network' | null;
};

jest.mock('@/services/ai-apps/hooks/useAiApp', () => ({
  useAiApp: () => mockUseAiAppReturn,
}));

jest.mock('@/services/auth/store', () => ({
  useCurrentUserStore: () => ({ currentUser: { uid: 'member-1' } }),
}));

jest.mock('@/services/ai-apps/ai-apps.service', () => ({
  ...jest.requireActual('@/services/ai-apps/ai-apps.service'),
  checkAiAppLive: jest.fn().mockResolvedValue(true),
  recordAiAppView: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@/analytics/ai-apps.analytics', () => ({
  useAiAppsAnalytics: () => mockAnalytics,
}));

jest.mock('@/components/page/ai-apps/components/FloatingFeedbackButton', () => ({
  FloatingFeedbackButton: () => null,
}));

// AppSecretsPanel's own behavior is covered by the mandatory-setup-card path
// only, which this feature doesn't change — a bare stub is enough here.
jest.mock('@/components/page/ai-apps/AiAppDetailPage/components/AppSecretsPanel', () => ({
  AppSecretsPanel: () => <div>AppSecretsPanel</div>,
}));

/* Comments are public: every signed-in viewer reads the same pins (scope `all`); the API filters. */
jest.mock('@/services/ai-apps/constants', () => ({
  ...jest.requireActual('@/services/ai-apps/constants'),
  SHOW_AI_APPS_FEEDBACK_OVERLAY: true,
  SHOW_AI_APPS_COMMENTS: true,
}));
const mockUseAppFeedbackPins = jest.fn((_args: { scope: string | null; live?: boolean }) => ({
  pins: [],
  isLoading: false,
  isError: false,
  refetch: jest.fn(),
}));
jest.mock('@/services/ai-app-feedback/hooks/useAppFeedbackPins', () => ({
  useAppFeedbackPins: (args: { scope: string | null; live?: boolean }) => mockUseAppFeedbackPins(args),
}));

const mockCanLikelyManage = jest.fn();
jest.mock('@/services/ai-apps/hooks/useAiAppManageAccess', () => ({
  useAiAppManageAccess: () => ({ canLikelyManage: mockCanLikelyManage, isDirectoryAdmin: false }),
}));

jest.mock('@/components/page/ai-apps/AiAppsPage/components/AppActionsMenu', () => ({
  AppActionsMenu: ({
    onEdit,
    onAccess,
    onDeployment,
    onDelete,
  }: {
    onEdit: () => void;
    onAccess: () => void;
    onDeployment: () => void;
    onDelete: () => void;
  }) => (
    <div>
      <span>AppActionsMenu</span>
      <button onClick={onEdit}>Edit details</button>
      <button onClick={onAccess}>Manage access</button>
      <button onClick={onDeployment}>Deployment settings</button>
      <button onClick={onDelete}>Delete app</button>
    </div>
  ),
}));

jest.mock('@/components/page/ai-apps/dynamicActionModals', () => ({
  EditAiAppModal: ({ onClose }: { onClose: () => void }) => (
    <div>
      <span>EditAiAppModal</span>
      <button onClick={onClose}>Close edit</button>
    </div>
  ),
  ManageAccessModal: ({ onClose, onRedeploy }: { onClose: () => void; onRedeploy?: () => void }) => (
    <div>
      <span>ManageAccessModal</span>
      <button onClick={onRedeploy}>Redeploy from access</button>
      <button onClick={onClose}>Close access</button>
    </div>
  ),
  DeploymentSettingsModal: ({
    onClose,
    onDeployingChange,
  }: {
    onClose: () => void;
    onDeployingChange?: (deploying: boolean) => void;
  }) => (
    <div>
      <span>DeploymentSettingsModal</span>
      <button onClick={() => onDeployingChange?.(true)}>Start redeploy</button>
      <button onClick={() => onDeployingChange?.(false)}>Finish redeploy</button>
      <button onClick={onClose}>Close deployment</button>
    </div>
  ),
  DeleteAiAppDialog: ({ onClose, onDeleteSucceeded }: { onClose: () => void; onDeleteSucceeded?: () => void }) => (
    <div>
      <span>DeleteAiAppDialog</span>
      <button
        onClick={() => {
          onDeleteSucceeded?.();
          onClose();
        }}
      >
        Confirm delete
      </button>
      <button onClick={onClose}>Cancel delete</button>
    </div>
  ),
  AiAppDetailsModal: ({ onClose }: { onClose: () => void }) => (
    <div>
      <span>AiAppDetailsModal</span>
      <button onClick={onClose}>Close details</button>
    </div>
  ),
  DeploymentLogsModal: ({ onClose }: { onClose: () => void }) => (
    <div>
      <span>DeploymentLogsModal</span>
      <button onClick={onClose}>Close logs</button>
    </div>
  ),
}));

const BASE_PATH = '/pl-infra/ai-apps/app-1';
const mockPush = jest.fn();
let mockPathname = BASE_PATH;
let mockSearchParams = new URLSearchParams();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn(), prefetch: jest.fn() }),
  usePathname: () => mockPathname,
  useSearchParams: () => mockSearchParams,
}));

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ children, href, ...props }: { children: React.ReactNode; href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

function buildApp(overrides: Partial<AiApp> = {}): AiApp {
  return {
    uid: 'app-1',
    memberUid: 'member-1',
    appId: 'news-summarizer',
    name: 'News Summarizer',
    description: 'Summarize recent news.',
    status: 'READY',
    notes: null,
    url: 'https://sandbox.example.com/app-1',
    httpUrl: 'https://sandbox.example.com/app-1',
    host: 'sandbox.example.com',
    port: 443,
    deploymentId: 'deploy-1',
    requiredEnvVars: ['PERPLEXITY_API_KEY'],
    providedEnvVars: ['PERPLEXITY_API_KEY'],
    canManage: true,
    createdAt: '2026-07-01T00:00:00.000Z',
    updatedAt: '2026-07-01T00:00:00.000Z',
    member: { uid: 'member-1', name: 'Ada', image: null },
    ...overrides,
  };
}

describe('AiAppDetailPage', () => {
  beforeEach(() => {
    mockCanLikelyManage.mockReturnValue(true);
    mockPathname = BASE_PATH;
    mockSearchParams = new URLSearchParams();
    document.title = 'AI Apps | Protocol Labs Directory';
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('document title', () => {
    it('sets the tab title to the app name after load and restores it on unmount', () => {
      mockUseAiAppReturn = { app: buildApp(), isLoading: false, isError: false };
      const { unmount } = render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      expect(document.title).toBe('News Summarizer');
      unmount();
      expect(document.title).toBe('AI Apps | Protocol Labs Directory');
    });

    it('does not overwrite the tab title while the app is still loading', () => {
      mockUseAiAppReturn = { app: null, isLoading: true, isError: false };
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      expect(document.title).toBe('AI Apps | Protocol Labs Directory');
    });

    it('does not overwrite the tab title when the app name is blank', () => {
      mockUseAiAppReturn = { app: buildApp({ name: '   ' }), isLoading: false, isError: false };
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      expect(document.title).toBe('AI Apps | Protocol Labs Directory');
    });
  });

  it('renders the centered setup card for a DRAFT app, with no top bar', () => {
    mockUseAiAppReturn = { app: buildApp({ status: 'DRAFT', providedEnvVars: [] }), isLoading: false, isError: false };

    render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

    expect(screen.getByText(/Prod Draft/)).toBeInTheDocument();
    expect(screen.queryByText(/Preview/)).not.toBeInTheDocument();
    expect(screen.getByText('AppSecretsPanel')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^back$/i })).not.toBeInTheDocument();
  });

  it('keeps the same header, including settings, after switching to preview', () => {
    mockUseAiAppReturn = {
      app: buildApp({
        status: 'DRAFT',
        providedEnvVars: [],
        canViewPreview: true,
        deployments: {
          prod: {
            environment: 'prod',
            status: 'DRAFT',
            url: null,
            httpUrl: null,
            host: null,
            lastDeployedAt: null,
            serving: 'none',
            requiredEnvVars: ['PERPLEXITY_API_KEY'],
            providedEnvVars: [],
            hasBuild: false,
          },
          preview: {
            environment: 'preview',
            status: 'READY',
            url: 'https://preview.example.com',
            httpUrl: 'https://preview.example.com',
            host: 'preview.example.com',
            lastDeployedAt: '2026-07-02T00:00:00.000Z',
            serving: 'latest',
            requiredEnvVars: [],
            providedEnvVars: [],
            hasBuild: true,
          },
        },
      }),
      isLoading: false,
      isError: false,
    };

    render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

    expect(screen.getByRole('link', { name: /^back$/i })).toBeInTheDocument();
    const environments = screen.getByRole('tablist', { name: 'App environment' });
    const preview = within(environments).getByRole('tab', { name: 'Preview', selected: false });
    fireEvent.click(preview);

    expect(mockAnalytics.onEnvironmentSelected).toHaveBeenCalledWith({ environment: 'preview', surface: 'detail' });
    expect(screen.getByRole('tablist', { name: 'App environment' })).toBe(environments);
    expect(preview).toHaveAttribute('aria-selected', 'true');
    expect(preview.querySelector('[aria-hidden="true"]')).toBeInTheDocument();
    fireEvent.click(preview);
    expect(mockAnalytics.onEnvironmentSelected).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link', { name: /^back$/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Production' })).toBeInTheDocument();
    expect(screen.getByText('AppActionsMenu')).toBeInTheDocument();
    expect(screen.queryByText('AppSecretsPanel')).not.toBeInTheDocument();
  });

  describe('healthy app top bar', () => {
    it('renders "Back" pointing at the list route', () => {
      mockUseAiAppReturn = { app: buildApp(), isLoading: false, isError: false };
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      expect(screen.getByRole('link', { name: /^back$/i })).toHaveAttribute('href', '/pl-infra/ai-apps');
    });

    it('shows "App Details" only when the app has a one-pager, and opens the details modal', () => {
      mockUseAiAppReturn = {
        app: buildApp({ prd: 'https://bucket.s3.amazonaws.com/ai-app-prds/app-1.md' }),
        isLoading: false,
        isError: false,
      };
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      const detailsButton = screen.getByRole('button', { name: /app details for news summarizer/i });
      fireEvent.click(detailsButton);
      expect(screen.getByText('AiAppDetailsModal')).toBeInTheDocument();

      fireEvent.click(screen.getByText('Close details'));
      expect(screen.queryByText('AiAppDetailsModal')).not.toBeInTheDocument();
    });

    it('hides "App Details" when the app has no one-pager', () => {
      mockUseAiAppReturn = { app: buildApp({ prd: null }), isLoading: false, isError: false };
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      expect(screen.queryByRole('button', { name: /app details/i })).not.toBeInTheDocument();
    });

    it('hides the manage menu when neither canManage nor canLikelyManage is true', () => {
      mockUseAiAppReturn = { app: buildApp({ canManage: false }), isLoading: false, isError: false };
      mockCanLikelyManage.mockReturnValue(false);
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      expect(screen.queryByText('AppActionsMenu')).not.toBeInTheDocument();
    });

    it('opens EditAiAppModal / DeploymentSettingsModal / DeleteAiAppDialog from the manage menu', () => {
      mockUseAiAppReturn = { app: buildApp(), isLoading: false, isError: false };
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      fireEvent.click(screen.getByText('Edit details'));
      expect(screen.getByText('EditAiAppModal')).toBeInTheDocument();
      fireEvent.click(screen.getByText('Close edit'));
      expect(screen.queryByText('EditAiAppModal')).not.toBeInTheDocument();

      fireEvent.click(screen.getByText('Deployment settings'));
      expect(screen.getByText('DeploymentSettingsModal')).toBeInTheDocument();
      fireEvent.click(screen.getByText('Close deployment'));
      expect(screen.queryByText('DeploymentSettingsModal')).not.toBeInTheDocument();

      fireEvent.click(screen.getByText('Delete app'));
      expect(screen.getByText('DeleteAiAppDialog')).toBeInTheDocument();
    });

    it('navigates to the AI Apps list once delete succeeds, not on cancel', () => {
      mockUseAiAppReturn = { app: buildApp(), isLoading: false, isError: false };
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      fireEvent.click(screen.getByText('Delete app'));
      fireEvent.click(screen.getByText('Cancel delete'));
      expect(mockPush).not.toHaveBeenCalled();

      fireEvent.click(screen.getByText('Delete app'));
      fireEvent.click(screen.getByText('Confirm delete'));
      expect(mockPush).toHaveBeenCalledWith('/pl-infra/ai-apps');
    });

    it('starting a redeploy from the menu does not swap the page into the mandatory "Deploying" card', () => {
      mockUseAiAppReturn = { app: buildApp(), isLoading: false, isError: false };
      const { rerender } = render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      fireEvent.click(screen.getByText('Deployment settings'));
      fireEvent.click(screen.getByText('Start redeploy'));

      // Simulate the page's own poll observing the backend flip to DEPLOYING —
      // without the onDeployingChange fix, this would unmount the modal below.
      mockUseAiAppReturn = { app: buildApp({ status: 'DEPLOYING' }), isLoading: false, isError: false };
      rerender(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      expect(screen.getByText('DeploymentSettingsModal')).toBeInTheDocument();
      expect(screen.queryByText(/this page updates automatically/)).not.toBeInTheDocument();
      expect(screen.getByText('Redeploying the app')).toBeInTheDocument();
    });
  });

  describe('comments on the live app', () => {
    it('a visitor reads every comment, as the creator does (the API decides what each may see)', () => {
      mockCanLikelyManage.mockReturnValue(false);
      mockUseAiAppReturn = {
        app: buildApp({ canManage: false, member: { uid: 'member-2', name: 'Grace', image: null } }),
        isLoading: false,
        isError: false,
      };
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      expect(mockUseAppFeedbackPins).toHaveBeenLastCalledWith(
        expect.objectContaining({ scope: 'all', includeResolved: true, enabled: true, live: false }),
      );
    });
  });

  describe('deploy-failure states', () => {
    const WARNING_APP = () => buildApp({ status: 'ERROR', deployment: { serving: 'previous' }, notes: 'boom' });
    const DANGER_APP = () => buildApp({ status: 'ERROR', deployment: { serving: 'none' }, notes: 'boom' });
    const VISITOR = { canManage: false, member: { uid: 'member-2', name: 'Grace', image: null } } as const;

    it('warning (previous still serving), creator: normal layout with banner; See logs opens the modal', () => {
      mockUseAiAppReturn = { app: WARNING_APP(), isLoading: false, isError: false };
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      // Normal layout, not the setup card.
      expect(screen.getByRole('link', { name: /^back$/i })).toBeInTheDocument();
      expect(screen.queryByText('AppSecretsPanel')).not.toBeInTheDocument();
      expect(screen.getByText("Latest deploy didn't ship")).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /see logs/i }));
      expect(screen.getByText('DeploymentLogsModal')).toBeInTheDocument();
      expect(mockAnalytics.onDeploymentLogsOpened).toHaveBeenCalledWith({
        appUid: 'app-1',
        appName: 'News Summarizer',
        environment: 'prod',
        source: 'detail-banner',
        variant: 'warning',
      });
    });

    it('warning, visitor: normal layout with no banner and no See logs', () => {
      mockCanLikelyManage.mockReturnValue(false);
      mockUseAiAppReturn = {
        app: buildApp({ status: 'ERROR', deployment: { serving: 'previous' }, ...VISITOR }),
        isLoading: false,
        isError: false,
      };
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      expect(screen.getByRole('link', { name: /^back$/i })).toBeInTheDocument();
      expect(screen.queryByText("Latest deploy didn't ship")).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /see logs/i })).not.toBeInTheDocument();
    });

    it('danger (nothing serving), creator: setup card keeps notes + retry and gains See logs', () => {
      mockUseAiAppReturn = { app: DANGER_APP(), isLoading: false, isError: false };
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      expect(screen.getByText(/Prod Failed/)).toBeInTheDocument();
      expect(screen.queryByText(/Preview/)).not.toBeInTheDocument();
      expect(screen.getByText(/Last deploy failed: boom/)).toBeInTheDocument();
      expect(screen.getByText('AppSecretsPanel')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /see logs/i }));
      expect(screen.getByText('DeploymentLogsModal')).toBeInTheDocument();
      expect(mockAnalytics.onDeploymentLogsOpened).toHaveBeenCalledWith({
        appUid: 'app-1',
        appName: 'News Summarizer',
        environment: 'prod',
        source: 'detail-error-card',
        variant: 'danger',
      });
    });

    it('danger, non-manager: "Not deployed" placeholder with no failure details', () => {
      mockCanLikelyManage.mockReturnValue(false);
      mockUseAiAppReturn = {
        app: buildApp({ status: 'ERROR', deployment: { serving: 'none' }, notes: 'boom', ...VISITOR }),
        isLoading: false,
        isError: false,
      };
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      expect(screen.getByText('Not deployed')).toBeInTheDocument();
      expect(screen.getByText(/never been built successfully/)).toBeInTheDocument();
      expect(screen.queryByText(/Last deploy failed/)).not.toBeInTheDocument();
      expect(screen.queryByText('boom')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /see logs/i })).not.toBeInTheDocument();
    });

    it('legacy ERROR (no deployment info) still routes to the setup card; notes stay creator-only', () => {
      mockUseAiAppReturn = { app: buildApp({ status: 'ERROR', notes: 'boom' }), isLoading: false, isError: false };
      const { unmount } = render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      expect(screen.getByText(/Prod Failed/)).toBeInTheDocument();
      expect(screen.queryByText(/Preview/)).not.toBeInTheDocument();
      expect(screen.getByText(/Last deploy failed: boom/)).toBeInTheDocument();
      unmount();

      mockCanLikelyManage.mockReturnValue(false);
      mockUseAiAppReturn = {
        app: buildApp({ status: 'ERROR', notes: 'boom', ...VISITOR }),
        isLoading: false,
        isError: false,
      };
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      expect(screen.getByText(/The last deploy of this app failed/)).toBeInTheDocument();
      expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
    });

    it('the warning banner hides during the creator’s own redeploy, and a warning→danger settle keeps the settings modal mounted', () => {
      mockUseAiAppReturn = { app: WARNING_APP(), isLoading: false, isError: false };
      const { rerender } = render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      fireEvent.click(screen.getByText('Deployment settings'));
      fireEvent.click(screen.getByText('Start redeploy'));
      expect(screen.queryByText("Latest deploy didn't ship")).not.toBeInTheDocument();

      // The redeploy settles ERROR with nothing serving: the page branch flips
      // to the setup card — the open modal must survive the flip (hoisted
      // modals regression guard).
      mockUseAiAppReturn = { app: DANGER_APP(), isLoading: false, isError: false };
      rerender(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      expect(screen.getByText('DeploymentSettingsModal')).toBeInTheDocument();
    });

    it('ignores the ?settings=deployment deep link for non-managers', () => {
      mockSearchParams = new URLSearchParams('settings=deployment');
      mockCanLikelyManage.mockReturnValue(false);
      mockUseAiAppReturn = { app: buildApp(VISITOR), isLoading: false, isError: false };
      const { unmount } = render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      expect(screen.queryByText('DeploymentSettingsModal')).not.toBeInTheDocument();
      unmount();

      mockUseAiAppReturn = { app: buildApp(), isLoading: false, isError: false };
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);
      expect(screen.getByText('DeploymentSettingsModal')).toBeInTheDocument();
    });

    it('closing the deep-linked deployment modal drops ?settings without navigating away from the subpage', () => {
      mockSearchParams = new URLSearchParams('tab=weekly&settings=deployment');
      window.history.replaceState(null, '', `${BASE_PATH}/reports/42?tab=weekly&settings=deployment`);
      mockUseAiAppReturn = { app: buildApp(), isLoading: false, isError: false };
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      fireEvent.click(screen.getByText('Close deployment'));

      expect(screen.queryByText('DeploymentSettingsModal')).not.toBeInTheDocument();
      expect(window.location.pathname).toBe(`${BASE_PATH}/reports/42`);
      expect(window.location.search).toBe('?tab=weekly');
    });
  });

  describe('private apps', () => {
    it('shows a private state instead of "App not found" when the API answers 403', () => {
      mockUseAiAppReturn = { app: null, isLoading: false, isError: false, errorKind: 'forbidden' };
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      expect(screen.getByRole('heading', { name: 'This app is private' })).toBeInTheDocument();
      expect(mockAnalytics.onPrivateBlocked).toHaveBeenCalledWith('app-1');
      expect(screen.getByRole('link', { name: 'Back to AI Apps' })).toHaveAttribute('href', '/pl-infra/ai-apps');
      expect(screen.queryByText('App not found.')).not.toBeInTheDocument();
      expect(document.querySelector('iframe')).toBeNull();
    });

    it('badges a private app and hides the badge for an open one', () => {
      mockUseAiAppReturn = { app: buildApp({ access: 'PRIVATE' }), isLoading: false, isError: false };
      const { unmount } = render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);
      expect(screen.getByText('Private')).toBeInTheDocument();
      unmount();

      mockUseAiAppReturn = { app: buildApp({ access: 'OPEN' }), isLoading: false, isError: false };
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);
      expect(screen.queryByText('Private')).not.toBeInTheDocument();
    });

    it('opens Manage access from the menu and hands a redeploy to Deployment settings', () => {
      mockUseAiAppReturn = { app: buildApp(), isLoading: false, isError: false };
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      fireEvent.click(screen.getByText('Manage access'));
      expect(screen.getByText('ManageAccessModal')).toBeInTheDocument();

      fireEvent.click(screen.getByText('Redeploy from access'));
      expect(screen.queryByText('ManageAccessModal')).not.toBeInTheDocument();
      expect(screen.getByText('DeploymentSettingsModal')).toBeInTheDocument();
    });
  });

  describe('iframe view recording', () => {
    it('posts a view once when the iframe loads', async () => {
      mockUseAiAppReturn = { app: buildApp(), isLoading: false, isError: false };
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      const iframe = await waitFor(() => {
        const el = document.querySelector('iframe');
        if (!el) throw new Error('iframe not mounted');
        return el;
      });

      fireEvent.load(iframe);
      fireEvent.load(iframe);

      expect(recordAiAppView).toHaveBeenCalledTimes(1);
      expect(recordAiAppView).toHaveBeenCalledWith('app-1');
      expect(mockAnalytics.onIframeLoaded).toHaveBeenCalledTimes(1);
    });
  });

  describe('app subpage deep link', () => {
    const APP_ORIGIN = 'https://sandbox.example.com';

    async function mountIframe() {
      return waitFor(() => {
        const el = document.querySelector('iframe');
        if (!el) throw new Error('iframe not mounted');
        return el;
      });
    }

    function postRoute(iframe: HTMLIFrameElement, data: unknown, init: Partial<MessageEventInit> = {}) {
      act(() => {
        window.dispatchEvent(
          new MessageEvent('message', { data, origin: APP_ORIGIN, source: iframe.contentWindow, ...init }),
        );
      });
    }

    beforeEach(() => {
      window.history.replaceState(null, '', BASE_PATH);
      mockUseAiAppReturn = { app: buildApp(), isLoading: false, isError: false };
    });

    it('opens the app at the subpage named by the URL segments', async () => {
      mockPathname = `${BASE_PATH}/reports/42`;
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      const iframe = await mountIframe();
      expect(iframe.getAttribute('src')).toBe(`${APP_ORIGIN}/reports/42`);
      expect(mockAnalytics.onDetailPageViewed).toHaveBeenCalledWith('app-1', 'News Summarizer', '/reports/42');
    });

    it('passes an encoded segment through to the app verbatim', async () => {
      mockPathname = `${BASE_PATH}/a%20b`;
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      const iframe = await mountIframe();
      expect(iframe.getAttribute('src')).toBe(`${APP_ORIGIN}/a%20b`);
    });

    it('falls back to the app root when the segments do not form a path on the app origin', async () => {
      mockPathname = `${BASE_PATH}//evil.com/x`;
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      const iframe = await mountIframe();
      expect(iframe.getAttribute('src')).toBe('https://sandbox.example.com/app-1');
      expect(mockAnalytics.onDetailPageViewed).toHaveBeenCalledWith('app-1', 'News Summarizer', null);
    });

    it('mirrors the reported route and title into the URL and tab title without reloading the frame', async () => {
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);
      const iframe = await mountIframe();
      const initialSrc = iframe.getAttribute('src');

      postRoute(iframe, { type: 'pln-ai-app:route', path: '/reports/42', title: 'Reports' });

      expect(window.location.pathname).toBe(`${BASE_PATH}/reports/42`);
      expect(window.location.search).toBe('');
      expect(document.title).toBe('Reports · News Summarizer');
      expect(iframe.getAttribute('src')).toBe(initialSrc);

      postRoute(iframe, { type: 'pln-ai-app:route', path: '/', title: '' });

      expect(window.location.pathname).toBe(BASE_PATH);
      expect(document.title).toBe('News Summarizer');
      expect(document.querySelector('iframe')?.getAttribute('src')).toBe(initialSrc);
    });

    it('keeps the portal query string when mirroring the route', async () => {
      window.history.replaceState(null, '', `${BASE_PATH}?settings=deployment`);
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);
      const iframe = await mountIframe();

      postRoute(iframe, { type: 'pln-ai-app:route', path: '/reports/42', title: 'Reports' });

      expect(window.location.pathname).toBe(`${BASE_PATH}/reports/42`);
      expect(window.location.search).toBe('?settings=deployment');
    });

    it('mirrors a safe query param and drops an OAuth code and hash', async () => {
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);
      const iframe = await mountIframe();
      const initialSrc = iframe.getAttribute('src');

      // Kits 1.10–1.11 report pathname + search + hash; `code` is where a live
      // authorization code lands and must not reach this URL.
      postRoute(iframe, {
        type: 'pln-ai-app:route',
        path: '/oauth/gdrive/callback?code=live-auth-code&tab=done#frag',
        title: 'Connecting…',
      });

      expect(window.location.pathname).toBe(`${BASE_PATH}/oauth/gdrive/callback`);
      expect(window.location.search).toBe('?tab=done');
      expect(window.location.href).not.toContain('live-auth-code');
      expect(window.location.hash).toBe('');
      expect(document.title).toBe('Connecting… · News Summarizer');
      expect(iframe.getAttribute('src')).toBe(initialSrc);
    });

    it('forwards app query params on a deep link and keeps portal params off the iframe', async () => {
      mockPathname = `${BASE_PATH}/reports/42`;
      window.history.replaceState(
        null,
        '',
        `${BASE_PATH}/reports/42?tab=weekly&settings=deployment&code=live-auth-code`,
      );
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      const iframe = await mountIframe();
      expect(iframe.getAttribute('src')).toBe(`${APP_ORIGIN}/reports/42?tab=weekly`);
      expect(iframe.getAttribute('src')).not.toContain('settings');
      expect(iframe.getAttribute('src')).not.toContain('live-auth-code');
      expect(window.location.search).toBe('?tab=weekly&settings=deployment');
    });

    it('drops app query params when the app reports none, and keeps reserved portal params', async () => {
      window.history.replaceState(null, '', `${BASE_PATH}?settings=deployment`);
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);
      const iframe = await mountIframe();

      postRoute(iframe, { type: 'pln-ai-app:route', path: '/reports?tab=a', title: 'Reports' });

      expect(window.location.pathname).toBe(`${BASE_PATH}/reports`);
      expect(window.location.search).toBe('?tab=a&settings=deployment');

      postRoute(iframe, { type: 'pln-ai-app:route', path: '/reports', title: 'Reports' });

      expect(window.location.pathname).toBe(`${BASE_PATH}/reports`);
      expect(window.location.search).toBe('?settings=deployment');
    });

    it('does not let an app overwrite reserved portal params', async () => {
      window.history.replaceState(null, '', `${BASE_PATH}?settings=deployment`);
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);
      const iframe = await mountIframe();

      postRoute(iframe, {
        type: 'pln-ai-app:route',
        path: '/reports?settings=from-app&tab=a',
        title: 'Reports',
      });

      expect(window.location.pathname).toBe(`${BASE_PATH}/reports`);
      expect(window.location.search).toBe('?tab=a&settings=deployment');
      expect(iframe.getAttribute('src')).not.toContain('from-app');
    });

    it('reopens the last reported subpage and query when the frame remounts after a deploy', async () => {
      const { rerender } = render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);
      const iframe = await mountIframe();

      postRoute(iframe, { type: 'pln-ai-app:route', path: '/reports/42?tab=weekly', title: 'Reports' });

      mockUseAiAppReturn = {
        app: buildApp({ lastDeployedAt: '2026-08-01T00:00:00.000Z' }),
        isLoading: false,
        isError: false,
      };
      rerender(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      const remounted = await mountIframe();
      expect(remounted).not.toBe(iframe);
      expect(remounted.getAttribute('src')).toBe(`${APP_ORIGIN}/reports/42?tab=weekly`);
    });

    it('ignores messages from another origin, another window, or of another type', async () => {
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);
      const iframe = await mountIframe();

      postRoute(iframe, { type: 'pln-ai-app:route', path: '/a', title: 'A' }, { origin: 'https://evil.com' });
      postRoute(iframe, { type: 'pln-ai-app:route', path: '/b', title: 'B' }, { source: window });
      postRoute(iframe, { type: 'other', path: '/c', title: 'C' });

      expect(window.location.pathname).toBe(BASE_PATH);
      expect(document.title).toBe('News Summarizer');
    });

    it('reopens the last reported subpage when the frame remounts after a deploy', async () => {
      const { rerender } = render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);
      const iframe = await mountIframe();

      postRoute(iframe, { type: 'pln-ai-app:route', path: '/reports/42', title: 'Reports' });

      mockUseAiAppReturn = {
        app: buildApp({ lastDeployedAt: '2026-08-01T00:00:00.000Z' }),
        isLoading: false,
        isError: false,
      };
      rerender(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      const remounted = await mountIframe();
      expect(remounted).not.toBe(iframe);
      expect(remounted.getAttribute('src')).toBe(`${APP_ORIGIN}/reports/42`);
    });
  });

  describe('apps without a deployment', () => {
    type Target = NonNullable<NonNullable<AiApp['deployments']>['prod']>;

    // The API shape of an environment nothing was ever deployed to: no address at all.
    const undeployedTarget = (environment: 'prod' | 'preview', overrides: Partial<Target> = {}): Target => ({
      environment,
      status: 'DRAFT',
      url: null,
      httpUrl: null,
      host: null,
      lastDeployedAt: null,
      serving: 'none',
      requiredEnvVars: ['PERPLEXITY_API_KEY'],
      providedEnvVars: [],
      hasBuild: true,
      ...overrides,
    });

    const deployedPreview = (): Target => ({
      environment: 'preview',
      status: 'READY',
      url: 'https://preview.example.com',
      httpUrl: 'https://preview.example.com',
      host: 'preview.example.com',
      lastDeployedAt: '2026-07-02T00:00:00.000Z',
      serving: 'latest',
      requiredEnvVars: [],
      providedEnvVars: [],
      hasBuild: true,
    });

    const buildUndeployedApp = (overrides: Partial<AiApp> = {}): AiApp =>
      buildApp({
        status: 'DRAFT',
        url: null,
        httpUrl: null,
        host: null,
        providedEnvVars: [],
        deployments: { prod: undeployedTarget('prod'), preview: null },
        ...overrides,
      } as Partial<AiApp>);

    const renderApp = (app: AiApp) => {
      mockUseAiAppReturn = { app, isLoading: false, isError: false };
      return render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);
    };

    it('shows the setup view to a manager of a never-deployed draft', () => {
      renderApp(buildUndeployedApp());

      expect(screen.queryByText('App not found.')).not.toBeInTheDocument();
      expect(screen.getByText('AppSecretsPanel')).toBeInTheDocument();
      expect(document.querySelector('iframe')).toBeNull();
    });

    it('shows "App not found." when the API answers 404', () => {
      mockUseAiAppReturn = { app: null, isLoading: false, isError: false, errorKind: 'not-found' };
      render(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);

      expect(screen.getByText('App not found.')).toBeInTheDocument();
    });

    it('shows "App not found." for a deleted app', () => {
      renderApp(buildUndeployedApp({ status: 'DELETED', deployments: undefined }));

      expect(screen.getByText('App not found.')).toBeInTheDocument();
      expect(screen.queryByText('AppSecretsPanel')).not.toBeInTheDocument();
    });

    it('shows the setup view for a never-deployed draft with no required values', () => {
      renderApp(
        buildUndeployedApp({
          requiredEnvVars: [],
          deployments: { prod: undeployedTarget('prod', { requiredEnvVars: [] }), preview: null },
        }),
      );

      expect(screen.getByText('AppSecretsPanel')).toBeInTheDocument();
      expect(mockAnalytics.onDraftSetupViewed).not.toHaveBeenCalled();
    });

    it('tells a non-manager the draft is not deployed yet, without the form', () => {
      renderApp(buildUndeployedApp({ canManage: false }));

      expect(screen.getByText(/This app is not deployed yet\. Only Ada can provide/)).toBeInTheDocument();
      expect(screen.queryByText('AppSecretsPanel')).not.toBeInTheDocument();
      expect(screen.queryByText('App not found.')).not.toBeInTheDocument();
    });

    it('names every owner when a non-manager cannot deploy', () => {
      renderApp(
        buildUndeployedApp({
          canManage: false,
          owners: [
            { uid: 'member-1', name: 'Ada', image: null },
            { uid: 'member-2', name: 'Remi', image: null },
          ],
        }),
      );

      expect(screen.getByText(/This app is not deployed yet\. Only Ada and Remi can provide/)).toBeInTheDocument();
    });

    it('shows both statuses when Production and Preview are never-deployed drafts', () => {
      renderApp(
        buildUndeployedApp({
          access: 'PRIVATE',
          canViewPreview: true,
          deployments: { prod: undeployedTarget('prod'), preview: undeployedTarget('preview') },
        }),
      );

      expect(screen.getByText(/Prod Draft · Preview Draft/)).toBeInTheDocument();
      expect(screen.getByText('AppSecretsPanel')).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: 'Production' })).toHaveAttribute('aria-selected', 'true');
    });

    it('keeps mounting the app for a draft with no required values that was deployed before', () => {
      renderApp(buildApp({ status: 'DRAFT', requiredEnvVars: [], providedEnvVars: [] }));

      expect(screen.queryByText('AppSecretsPanel')).not.toBeInTheDocument();
      expect(screen.queryByText('App not found.')).not.toBeInTheDocument();
      expect(screen.getByRole('link', { name: /^back$/i })).toBeInTheDocument();
    });

    it('shows "Production is not deployed yet" when nothing is deployed and Preview is not available', () => {
      renderApp(
        buildUndeployedApp({
          status: 'IN_DEVELOPMENT',
          requiredEnvVars: [],
          deployments: {
            prod: undeployedTarget('prod', { status: 'IN_DEVELOPMENT', requiredEnvVars: [], hasBuild: false }),
            preview: null,
          },
        }),
      );

      expect(screen.getByText('Production is not deployed yet')).toBeInTheDocument();
      expect(screen.queryByText(/Switch to Preview/)).not.toBeInTheDocument();
      expect(screen.queryByText('App not found.')).not.toBeInTheDocument();
      expect(screen.queryByText('AppSecretsPanel')).not.toBeInTheDocument();
      expect(screen.getByRole('link', { name: /^back$/i })).toBeInTheDocument();
    });

    describe('starting environment', () => {
      const previewOnlyApp = () =>
        buildUndeployedApp({
          status: 'IN_DEVELOPMENT',
          requiredEnvVars: [],
          canViewPreview: true,
          deployments: {
            prod: undeployedTarget('prod', { status: 'IN_DEVELOPMENT', requiredEnvVars: [], hasBuild: false }),
            preview: deployedPreview(),
          },
        });

      it('opens on Preview when only Preview has an address', () => {
        renderApp(previewOnlyApp());

        expect(screen.getByRole('tab', { name: 'Preview' })).toHaveAttribute('aria-selected', 'true');
        expect(screen.queryByText('Production is not deployed yet')).not.toBeInTheDocument();
      });

      it('keeps Production once the viewer picks it, and offers the way back to Preview', () => {
        const app = previewOnlyApp();
        const { rerender } = renderApp(app);

        fireEvent.click(screen.getByRole('tab', { name: 'Production' }));

        expect(mockAnalytics.onEnvironmentSelected).toHaveBeenCalledWith({ environment: 'prod', surface: 'detail' });
        expect(screen.getByRole('tab', { name: 'Production' })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByText('Production is not deployed yet')).toBeInTheDocument();
        expect(screen.getByText(/Switch to Preview/)).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Preview' })).toBeInTheDocument();

        mockUseAiAppReturn = { app: { ...app }, isLoading: false, isError: false };
        rerender(<AiAppDetailPage uid="app-1" basePath={BASE_PATH} />);
        expect(screen.getByRole('tab', { name: 'Production' })).toHaveAttribute('aria-selected', 'true');
      });

      it('opens on Production when both environments have an address', () => {
        renderApp(buildApp({ canViewPreview: true, deployments: { prod: null as never, preview: deployedPreview() } }));

        expect(screen.getByRole('tab', { name: 'Production' })).toHaveAttribute('aria-selected', 'true');
      });
    });
  });
});
