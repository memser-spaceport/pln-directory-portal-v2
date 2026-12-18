import '@testing-library/jest-dom';
import { render, screen, fireEvent, within } from '@testing-library/react';

import { DeploymentLogsModal } from '@/components/page/ai-apps/AiAppsPage/components/DeploymentLogsModal';
import { AiApp, AiAppFetchErrorKind, AiAppLogEvent } from '@/services/ai-apps/ai-apps.service';

const mockAnalytics = {
  onDeploymentLogsTabSwitched: jest.fn(),
  onDeploymentLogsExported: jest.fn(),
  onEnvironmentSelected: jest.fn(),
};
jest.mock('@/analytics/ai-apps.analytics', () => ({
  useAiAppsAnalytics: () => mockAnalytics,
}));

type HookReturn = {
  events: AiAppLogEvent[] | null;
  pageCount: number;
  errorKind: AiAppFetchErrorKind | null;
  loadMoreFailed: boolean;
  isLoading: boolean;
  hasMore: boolean;
  pagesNewestFirst: boolean;
  isLoadingMore: boolean;
  loadMore: jest.Mock;
  refresh: jest.Mock;
};

let mockStreams: Record<'build' | 'runtime', HookReturn>;
// Latest enabled flag per stream, so tests can assert the lazy-tab behavior.
let hookEnabled: Record<'build' | 'runtime', boolean | undefined>;
jest.mock('@/services/ai-apps/hooks/useAiAppLogs', () => ({
  ...jest.requireActual('@/services/ai-apps/hooks/useAiAppLogs'),
  useAiAppLogs: (_uid: string, stream: 'build' | 'runtime', options: { enabled: boolean }) => {
    hookEnabled[stream] = options.enabled;
    return mockStreams[stream];
  },
}));

const loaded = (events: AiAppLogEvent[] | null, extra: Partial<HookReturn> = {}): HookReturn => ({
  events,
  pageCount: events ? 1 : 0,
  errorKind: null,
  loadMoreFailed: false,
  isLoading: false,
  hasMore: false,
  pagesNewestFirst: true,
  isLoadingMore: false,
  loadMore: jest.fn(),
  refresh: jest.fn().mockResolvedValue(undefined),
  ...extra,
});

function buildApp(overrides: Partial<AiApp> = {}): AiApp {
  return {
    uid: 'app-1',
    memberUid: 'member-1',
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
    member: { uid: 'member-1', name: 'Ada', image: null },
    ...overrides,
  };
}

const line = (timestamp: number, message: string) => ({ timestamp, message });

describe('DeploymentLogsModal', () => {
  const onClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    hookEnabled = { build: undefined, runtime: undefined };
    mockStreams = {
      build: loaded([line(1, 'Step 1/5 : FROM node:20'), line(2, 'npm install completed')]),
      runtime: loaded([line(3, 'server listening on 3000')]),
    };
  });

  it('defaults to the Runtime tab for a healthy app and Build for a failed one', () => {
    const { unmount } = render(<DeploymentLogsModal app={buildApp()} onClose={onClose} />);
    expect(screen.getByRole('tab', { name: /runtime/i })).toHaveAttribute('aria-selected', 'true');
    unmount();

    render(<DeploymentLogsModal app={buildApp({ status: 'ERROR' })} onClose={onClose} />);
    expect(screen.getByRole('tab', { name: /build/i })).toHaveAttribute('aria-selected', 'true');
  });

  it('keeps Preview absent when unavailable', () => {
    render(<DeploymentLogsModal app={buildApp()} onClose={onClose} />);
    const environments = within(screen.getByRole('group', { name: 'Log environment' }));
    expect(environments.getByRole('button', { name: 'Production', pressed: true })).toBeInTheDocument();
    expect(environments.queryByRole('button', { name: 'Preview' })).not.toBeInTheDocument();
  });

  it('moves the pill to Preview and reports the environment change once', () => {
    render(<DeploymentLogsModal app={buildApp({ canViewPreview: true })} onClose={onClose} />);
    const environments = within(screen.getByRole('group', { name: 'Log environment' }));
    const preview = environments.getByRole('button', { name: 'Preview', pressed: false });
    fireEvent.click(preview);
    fireEvent.click(preview);
    expect(preview).toHaveAttribute('aria-pressed', 'true');
    expect(preview.querySelector('span[aria-hidden="true"]')).toBeInTheDocument();
    expect(mockAnalytics.onEnvironmentSelected).toHaveBeenCalledTimes(1);
    expect(mockAnalytics.onEnvironmentSelected).toHaveBeenCalledWith({ environment: 'preview', surface: 'logs' });
  });

  it('marks where the newest-first list crosses into an earlier deployment', () => {
    // Newest-first, as the hook delivers them (order=desc).
    mockStreams.runtime = loaded([
      { timestamp: 6, message: 'GET /health 200', deploymentId: 'deploy-new' },
      { timestamp: 5, message: 'server listening on 3000', deploymentId: 'deploy-new' },
      { timestamp: 4, message: 'cron: nightly digest sent', deploymentId: 'deploy-old' },
    ]);
    render(<DeploymentLogsModal app={buildApp()} onClose={onClose} />);

    const boundary = screen.getByText(/earlier deployment/i);
    expect(boundary).toHaveTextContent('deploy-old');
    // Exactly one boundary: same-deployment neighbours never get one.
    expect(screen.getAllByText(/earlier deployment/i)).toHaveLength(1);
    // The pre-redeploy line is still shown, below the marker.
    const rows = screen.getAllByRole('row');
    const boundaryIndex = rows.findIndex((row) => /earlier deployment/i.test(row.textContent ?? ''));
    const oldLineIndex = rows.findIndex((row) => /nightly digest/.test(row.textContent ?? ''));
    expect(oldLineIndex).toBeGreaterThan(boundaryIndex);
  });

  it('marks each earlier deployment once even when rollover lines interleave', () => {
    // Old and new pods log concurrently while the old one drains, so sorted
    // newest-first their lines alternate. One marker per deployment, not per flip.
    mockStreams.runtime = loaded([
      { timestamp: 9, message: 'new: ready', deploymentId: 'deploy-new' },
      { timestamp: 8, message: 'old: draining', deploymentId: 'deploy-old' },
      { timestamp: 7, message: 'new: starting', deploymentId: 'deploy-new' },
      { timestamp: 6, message: 'old: serving', deploymentId: 'deploy-old' },
      { timestamp: 5, message: 'older: cron ran', deploymentId: 'deploy-older' },
    ]);
    render(<DeploymentLogsModal app={buildApp()} onClose={onClose} />);

    const markers = screen.getAllByText(/earlier deployment/i);
    expect(markers).toHaveLength(2);
    expect(markers[0]).toHaveTextContent('deploy-old');
    expect(markers[1]).toHaveTextContent('deploy-older');
  });

  it('shows no deployment marker when lines carry no deploymentId (older backend)', () => {
    render(<DeploymentLogsModal app={buildApp()} onClose={onClose} />);
    expect(screen.queryByText(/earlier deployment/i)).not.toBeInTheDocument();
  });

  it('opens on the failing stream when a failed deploy carries failureStream', () => {
    render(
      <DeploymentLogsModal
        app={buildApp({ status: 'ERROR', deployment: { serving: 'previous', failureStream: 'runtime' } })}
        onClose={onClose}
      />,
    );
    expect(screen.getByRole('tab', { name: /runtime/i })).toHaveAttribute('aria-selected', 'true');
  });

  it('ignores a stale failureStream on a healthy app — READY still opens on Runtime', () => {
    render(
      <DeploymentLogsModal
        app={buildApp({ status: 'READY', deployment: { serving: 'latest', failureStream: 'build' } })}
        onClose={onClose}
      />,
    );
    expect(screen.getByRole('tab', { name: /runtime/i })).toHaveAttribute('aria-selected', 'true');
  });

  it('only fetches the visited tab — the other stream stays disabled until opened', () => {
    render(<DeploymentLogsModal app={buildApp()} onClose={onClose} />);
    // Healthy app opens on Runtime; the build walk must not start yet.
    expect(hookEnabled).toEqual({ build: false, runtime: true });

    fireEvent.click(screen.getByRole('tab', { name: /build/i }));
    // Visiting enables it — and it stays enabled (going back must not drop the cache).
    expect(hookEnabled).toEqual({ build: true, runtime: true });
    fireEvent.click(screen.getByRole('tab', { name: /runtime/i }));
    expect(hookEnabled).toEqual({ build: true, runtime: true });
  });

  it('shows log lines with counts, and switching tabs fires analytics and resets search', () => {
    render(<DeploymentLogsModal app={buildApp()} onClose={onClose} />);

    expect(screen.getByText('server listening on 3000')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /build/i }));
    expect(screen.getByText('Step 1/5 : FROM node:20')).toBeInTheDocument();
    expect(mockAnalytics.onDeploymentLogsTabSwitched).toHaveBeenCalledWith('app-1', 'build', 'prod');
  });

  it('filters lines by search and offers a clear CTA when nothing matches', () => {
    render(<DeploymentLogsModal app={buildApp({ status: 'ERROR' })} onClose={onClose} />);

    const search = screen.getByRole('searchbox', { name: /search deployment logs/i });
    fireEvent.change(search, { target: { value: 'npm' } });
    expect(screen.queryByText('Step 1/5 : FROM node:20')).not.toBeInTheDocument();
    expect(screen.getByText('npm install completed')).toBeInTheDocument();
    // The count is split by a <strong>, so match on the whole span's text.
    expect(
      screen.getByText((_, el) => el?.tagName === 'SPAN' && /Showing 1 of 2 loaded events/.test(el.textContent ?? '')),
    ).toBeInTheDocument();

    fireEvent.change(search, { target: { value: 'zzz' } });
    fireEvent.click(screen.getByRole('button', { name: /clear search/i }));
    expect(screen.getByText('Step 1/5 : FROM node:20')).toBeInTheDocument();
  });

  it('renders a dedicated forbidden state without a retry button', () => {
    mockStreams.runtime = loaded(null, { errorKind: 'forbidden' });
    render(<DeploymentLogsModal app={buildApp()} onClose={onClose} />);

    expect(screen.getByText(/don’t have access to logs/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /retry/i })).not.toBeInTheDocument();
  });

  it('renders a retryable error state on network failure', () => {
    mockStreams.runtime = loaded(null, { errorKind: 'network' });
    render(<DeploymentLogsModal app={buildApp()} onClose={onClose} />);

    expect(screen.getByText(/unable to load logs/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(mockStreams.runtime.refresh).toHaveBeenCalled();
  });

  it('shows the neutral windowed empty state for runtime — never a "never ran" claim', () => {
    mockStreams.runtime = loaded([]);
    render(<DeploymentLogsModal app={buildApp({ status: 'ERROR' })} onClose={onClose} />);

    fireEvent.click(screen.getByRole('tab', { name: /runtime/i }));
    expect(screen.getByText(/no runtime logs in this window/i)).toBeInTheDocument();
    expect(screen.queryByText(/never ran/i)).not.toBeInTheDocument();
  });

  it('marks continuation with a +count, a footer hint, and a Load earlier row', () => {
    mockStreams.runtime = loaded([line(3, 'x')], { hasMore: true });
    render(<DeploymentLogsModal app={buildApp()} onClose={onClose} />);

    expect(screen.getByRole('tab', { name: /runtime/i })).toHaveTextContent('1+');
    expect(screen.getByText(/newest first — scroll for earlier logs/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /load earlier logs/i }));
    expect(mockStreams.runtime.loadMore).toHaveBeenCalledTimes(1);
  });

  it('degrades to a neutral manual button when the backend ignored order=desc', () => {
    mockStreams.runtime = loaded([line(3, 'x')], { hasMore: true, pagesNewestFirst: false });
    render(<DeploymentLogsModal app={buildApp()} onClose={onClose} />);

    // No "earlier" claim (forward pages actually bring newer lines) and no
    // scroll hint — auto-load is disarmed against legacy backends.
    expect(screen.getByRole('button', { name: /load more logs/i })).toBeInTheDocument();
    expect(screen.queryByText(/scroll for earlier logs/)).not.toBeInTheDocument();
    expect(screen.getByText(/more lines available/)).toBeInTheDocument();
  });

  it('offers an inline retry when loading an earlier page failed', () => {
    mockStreams.runtime = loaded([line(3, 'x')], { hasMore: true, loadMoreFailed: true });
    render(<DeploymentLogsModal app={buildApp()} onClose={onClose} />);

    expect(screen.getByText(/couldn’t load more lines/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(mockStreams.runtime.loadMore).toHaveBeenCalled();
  });

  it('Refresh restarts both streams from page 1', () => {
    render(<DeploymentLogsModal app={buildApp()} onClose={onClose} />);

    fireEvent.click(screen.getByRole('button', { name: /refresh/i }));
    expect(mockStreams.build.refresh).toHaveBeenCalled();
    expect(mockStreams.runtime.refresh).toHaveBeenCalled();
  });

  it('Export copies the filtered lines and reports only the row count to analytics', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<DeploymentLogsModal app={buildApp({ status: 'ERROR' })} onClose={onClose} />);

    fireEvent.change(screen.getByRole('searchbox', { name: /search deployment logs/i }), {
      target: { value: 'npm' },
    });
    fireEvent.click(screen.getByRole('button', { name: /export/i }));

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toContain('npm install completed');
    expect(writeText.mock.calls[0][0]).not.toContain('Step 1/5');
    await screen.findByRole('button', { name: /copied/i });
    expect(mockAnalytics.onDeploymentLogsExported).toHaveBeenCalledWith('app-1', 'build', 1, 'prod');
    // Counts only — never message or query text.
    expect(JSON.stringify(mockAnalytics.onDeploymentLogsExported.mock.calls)).not.toContain('npm');
  });

  it('marks the log pane and search as ph-no-capture so session replay never sees log text', () => {
    const { container } = render(<DeploymentLogsModal app={buildApp()} onClose={onClose} />);

    expect(container.ownerDocument.querySelector('[role="region"][aria-label="Deployment logs"]')?.className).toContain(
      'ph-no-capture',
    );
    expect(screen.getByRole('searchbox', { name: /search deployment logs/i }).className).toContain('ph-no-capture');
  });

  it('hints that a deploy is in progress for DEPLOYING apps', () => {
    render(<DeploymentLogsModal app={buildApp({ status: 'DEPLOYING' })} onClose={onClose} />);
    expect(screen.getByText(/deploy in progress/i)).toBeInTheDocument();
    expect(screen.getByText('Deploying')).toBeInTheDocument();
  });
});
