import '@testing-library/jest-dom';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';

import { serializeAnnotations } from '@/components/page/ai-apps/components/screenshot-feedback/types';

import { AiAppFeedbackPage, FeedbackPage } from '@/components/page/ai-apps/AiAppFeedbackPage';

jest.mock('@/components/core/mcp-hints/McpHint', () => ({
  McpHint: (props: Record<string, unknown>) => <div data-testid="mcp-hint" data-props={JSON.stringify(props)} />,
}));

const mockUseAiAppFeedbackList = jest.fn();
const mockUseAiAppFeedbackReviewAccess = jest.fn();
const mockUseUpdateAiAppFeedbackStatus = jest.fn();
const mockExportAiAppFeedbackCsv = jest.fn();
const mockOnFeedbackReviewViewed = jest.fn();
const mockOnFeedbackTabFiltered = jest.fn();
const mockOnFeedbackExported = jest.fn();
const mockOnFeedbackStatusFiltered = jest.fn();
const mockOnFeedbackStatusChanged = jest.fn();
const mockMutate = jest.fn();

jest.mock('@/services/ai-app-feedback/hooks/useAiAppFeedbackList', () => ({
  useAiAppFeedbackList: () => mockUseAiAppFeedbackList(),
}));

jest.mock('@/services/ai-app-feedback/hooks/useAiAppFeedbackReviewAccess', () => ({
  useAiAppFeedbackReviewAccess: () => mockUseAiAppFeedbackReviewAccess(),
}));

jest.mock('@/services/ai-app-feedback/hooks/useUpdateAiAppFeedbackStatus', () => ({
  useUpdateAiAppFeedbackStatus: () => mockUseUpdateAiAppFeedbackStatus(),
}));

const mockUseMyAiAppFeedbackList = jest.fn(() => ({ feedback: [] as unknown[], isLoading: false, isError: false }));
const mockUseAiApps = jest.fn(() => ({ apps: [] as unknown[], isLoading: false, isError: false }));

jest.mock('@/services/ai-app-feedback/hooks/useMyAiAppFeedbackList', () => ({
  useMyAiAppFeedbackList: () => mockUseMyAiAppFeedbackList(),
}));

jest.mock('@/services/ai-apps/hooks/useAiApps', () => ({
  useAiApps: () => mockUseAiApps(),
}));

jest.mock('@/services/auth/store', () => ({
  useCurrentUserStore: () => ({ currentUser: { uid: 'me', name: 'Me' } }),
}));

jest.mock('@/components/page/ai-apps/AiAppFeedbackPage/utils/exportAiAppFeedbackCsv', () => ({
  exportAiAppFeedbackCsv: (...args: unknown[]) => mockExportAiAppFeedbackCsv(...args),
}));

jest.mock('@/analytics/ai-apps.analytics', () => ({
  useAiAppsAnalytics: () => ({
    onFeedbackReviewViewed: mockOnFeedbackReviewViewed,
    onFeedbackTabFiltered: mockOnFeedbackTabFiltered,
    onFeedbackExported: mockOnFeedbackExported,
    onFeedbackStatusFiltered: mockOnFeedbackStatusFiltered,
    onFeedbackStatusChanged: mockOnFeedbackStatusChanged,
  }),
}));

const FEEDBACK = [
  {
    uid: 'fb-1',
    appUid: 'app-1',
    appName: 'Alpha',
    text: 'Loved it',
    status: 'NEW' as const,
    member: { uid: 'm-1', name: 'Ada Lovelace' },
    createdAt: '2026-07-01T00:00:00.000Z',
  },
  {
    uid: 'fb-2',
    appUid: 'app-2',
    appName: 'Beta',
    text: 'Needs work',
    status: 'VIEWED' as const,
    member: { uid: 'm-2', name: 'Alan Turing' },
    createdAt: '2026-07-02T00:00:00.000Z',
  },
  {
    uid: 'fb-3',
    appUid: 'app-1',
    appName: 'Alpha',
    text: 'Already shipped',
    status: 'IMPLEMENTED' as const,
    member: { uid: 'm-3', name: 'Grace Hopper' },
    createdAt: '2026-07-03T00:00:00.000Z',
  },
];

const filterTrigger = (filterLabel: string) => within(screen.getByText(filterLabel).parentElement!).getByRole('button');

const selectFilter = (filterLabel: string, option: string) => {
  fireEvent.click(filterTrigger(filterLabel));
  fireEvent.click(screen.getByRole('menuitem', { name: option }));
};

const selectStatusFilter = (label: string) => selectFilter('Status:', label);

/* The App filter's options carry their counts: "Alpha · 2". */
const appOption = (name: string) => screen.getByRole('menuitem', { name: new RegExp(`^${name} · `) });
const selectApp = (name: string) => {
  fireEvent.click(filterTrigger('App:'));
  fireEvent.click(appOption(name));
};
const appOptionLabels = () => {
  fireEvent.click(filterTrigger('App:'));
  const labels = screen.getAllByRole('menuitem').map((item) => item.textContent);
  fireEvent.click(screen.getAllByRole('menuitem')[0]);
  return labels;
};

describe('AiAppFeedbackPage', () => {
  beforeEach(() => {
    mockUseAiAppFeedbackReviewAccess.mockReturnValue({ isDirectoryAdmin: false });
    mockUseAiApps.mockReturnValue({ apps: [], isLoading: false, isError: false });
    mockUseMyAiAppFeedbackList.mockReturnValue({ feedback: [], isLoading: false, isError: false });
    mockUseUpdateAiAppFeedbackStatus.mockReturnValue({
      mutate: mockMutate,
      isPending: false,
      variables: undefined,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('always shows a link back to the AI Apps dashboard', () => {
    mockUseAiAppFeedbackList.mockReturnValue({ feedback: [], isLoading: false, isError: false });

    render(<AiAppFeedbackPage />);

    expect(screen.getByRole('link', { name: /Back to all/ })).toHaveAttribute('href', '/pl-infra/ai-apps');
  });

  /* LAB-2767: one Feedback page with Received and Given tabs, in place of "Feedback on your apps" and "Your feedback". */
  it('is titled Feedback, with Received and Given tabs and their counts', () => {
    mockUseAiAppFeedbackReviewAccess.mockReturnValue({ isDirectoryAdmin: false, canReview: true });
    mockUseAiAppFeedbackList.mockReturnValue({ feedback: FEEDBACK, isLoading: false, isError: false });
    mockUseMyAiAppFeedbackList.mockReturnValue({ feedback: [FEEDBACK[0]], isLoading: false, isError: false });

    render(<AiAppFeedbackPage />);

    expect(screen.getByRole('heading', { name: 'Feedback' })).toBeInTheDocument();
    expect(screen.getByText(/Feedback others gave on the apps you build/)).toBeInTheDocument();
    expect(screen.getByRole('tablist', { name: 'Feedback' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Received 3' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Given 1' })).toHaveAttribute('aria-selected', 'false');
  });

  it('the Given tab opens the feedback the viewer gave', () => {
    const push = jest.fn();
    jest.spyOn(require('next/navigation'), 'useRouter').mockReturnValue({ push });
    mockUseAiAppFeedbackList.mockReturnValue({ feedback: FEEDBACK, isLoading: false, isError: false });

    render(<AiAppFeedbackPage />);
    fireEvent.click(screen.getByRole('tab', { name: /^Given/ }));

    expect(push).toHaveBeenCalledWith('/pl-infra/ai-apps/feedback/mine');
  });

  it('says it covers every app for a directory admin', () => {
    mockUseAiAppFeedbackReviewAccess.mockReturnValue({ isDirectoryAdmin: true, canReview: true });
    mockUseAiAppFeedbackList.mockReturnValue({ feedback: FEEDBACK, isLoading: false, isError: false });

    render(<AiAppFeedbackPage />);

    expect(screen.getByRole('heading', { name: 'Feedback' })).toBeInTheDocument();
    expect(screen.getByText(/Feedback on every app across the directory/)).toBeInTheDocument();
    expect(appOptionLabels()[0]).toBe('All apps · 3');
  });

  it('shows a loading state', () => {
    mockUseAiAppFeedbackList.mockReturnValue({ feedback: [], isLoading: true, isError: false });

    render(<AiAppFeedbackPage />);

    expect(screen.getByText('Loading feedback…')).toBeInTheDocument();
  });

  it('shows an error state', () => {
    mockUseAiAppFeedbackList.mockReturnValue({ feedback: [], isLoading: false, isError: true });

    render(<AiAppFeedbackPage />);

    expect(screen.getByText('Unable to load feedback. Please try again later.')).toBeInTheDocument();
  });

  it('shows an empty state with no filters and no Export button when there is no feedback at all', () => {
    mockUseAiAppFeedbackList.mockReturnValue({ feedback: [], isLoading: false, isError: false });

    render(<AiAppFeedbackPage />);

    expect(screen.getByText('No feedback on your apps yet.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Export CSV/ })).not.toBeInTheDocument();
    expect(screen.queryByText('App:')).not.toBeInTheDocument();
    expect(screen.queryByText('Status:')).not.toBeInTheDocument();
  });

  it('lists feedback in a table, filters by app, and exports only the visible rows', () => {
    mockUseAiAppFeedbackList.mockReturnValue({ feedback: FEEDBACK, isLoading: false, isError: false });

    render(<AiAppFeedbackPage />);

    expect(mockOnFeedbackReviewViewed).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Loved it')).toBeInTheDocument();
    expect(screen.getByText('Needs work')).toBeInTheDocument();
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();

    selectApp('Alpha');

    expect(mockOnFeedbackTabFiltered).toHaveBeenCalledWith('Alpha');
    expect(screen.getByText('Loved it')).toBeInTheDocument();
    expect(screen.queryByText('Needs work')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Export CSV/ }));

    expect(mockExportAiAppFeedbackCsv).toHaveBeenCalledWith([FEEDBACK[0], FEEDBACK[2]], 'ai-app-feedback-alpha.csv');
    expect(mockOnFeedbackExported).toHaveBeenCalledWith(2, 'ALL');
  });

  describe('status filter', () => {
    beforeEach(() => {
      mockUseAiAppFeedbackList.mockReturnValue({ feedback: FEEDBACK, isLoading: false, isError: false });
    });

    it('shows every status on load', () => {
      render(<AiAppFeedbackPage />);

      expect(filterTrigger('Status:')).toHaveTextContent('All');
      expect(screen.getByText('Loved it')).toBeInTheDocument();
      expect(screen.getByText('Needs work')).toBeInTheDocument();
      expect(screen.getByText('Already shipped')).toBeInTheDocument();
    });

    it('narrows the table to the chosen status', () => {
      render(<AiAppFeedbackPage />);

      selectStatusFilter('Reviewed');

      expect(mockOnFeedbackStatusFiltered).toHaveBeenCalledWith('VIEWED');
      expect(screen.getByText('Needs work')).toBeInTheDocument();
      expect(screen.queryByText('Loved it')).not.toBeInTheDocument();
      expect(screen.queryByText('Already shipped')).not.toBeInTheDocument();
    });

    it('is single-select \u2014 picking another status replaces the previous one', () => {
      render(<AiAppFeedbackPage />);

      selectStatusFilter('Reviewed');
      selectStatusFilter('Shipped');

      expect(screen.getByText('Already shipped')).toBeInTheDocument();
      expect(screen.queryByText('Needs work')).not.toBeInTheDocument();
    });

    it('returns to every status when All is chosen again', () => {
      render(<AiAppFeedbackPage />);

      selectStatusFilter('Shipped');
      selectStatusFilter('All');

      expect(screen.getByText('Loved it')).toBeInTheDocument();
      expect(screen.getByText('Needs work')).toBeInTheDocument();
      expect(screen.getByText('Already shipped')).toBeInTheDocument();
    });

    it('combines with the App filter, narrowing rows within the selected app', () => {
      render(<AiAppFeedbackPage />);

      selectApp('Alpha');
      selectStatusFilter('New');

      expect(screen.getByText('Loved it')).toBeInTheDocument();
      expect(screen.queryByText('Already shipped')).not.toBeInTheDocument();
      expect(screen.queryByText('Needs work')).not.toBeInTheDocument();
    });

    /* An app counting rows the status filter hides would send reviewers to an empty table. */
    it('counts each app against the active status filter without dropping the app', () => {
      render(<AiAppFeedbackPage />);

      selectStatusFilter('New');

      expect(appOptionLabels()).toEqual(['All my apps · 1', 'Alpha · 1', 'Beta · 0']);
    });

    it('explains an empty table caused by the filters', () => {
      render(<AiAppFeedbackPage />);

      selectApp('Beta');
      selectStatusFilter('Shipped');

      expect(screen.getByText('No feedback matches the selected filters.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Export CSV/ })).toBeDisabled();
    });

    it('exports only the rows left by both filters, naming the file after them', () => {
      render(<AiAppFeedbackPage />);

      selectApp('Alpha');
      selectStatusFilter('Shipped');
      fireEvent.click(screen.getByRole('button', { name: /Export CSV/ }));

      expect(mockExportAiAppFeedbackCsv).toHaveBeenCalledWith([FEEDBACK[2]], 'ai-app-feedback-alpha-shipped.csv');
      expect(mockOnFeedbackExported).toHaveBeenCalledWith(1, 'IMPLEMENTED');
    });
  });

  describe('kind and priority filters', () => {
    // fb-3 predates kind and priority, so both are empty.
    const TRIAGED = [
      { ...FEEDBACK[0], reportKind: 'bug' as const, priority: 'P0' as const },
      { ...FEEDBACK[1], reportKind: 'request' as const, priority: 'P2' as const },
      FEEDBACK[2],
    ];

    beforeEach(() => {
      mockUseAiAppFeedbackList.mockReturnValue({ feedback: TRIAGED, isLoading: false, isError: false });
    });

    it('offers every kind and the form’s priority lines', () => {
      render(<AiAppFeedbackPage />);

      fireEvent.click(filterTrigger('Kind:'));
      expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
        'All',
        'bug',
        'request',
        'question',
        'chore',
      ]);
      fireEvent.click(screen.getByRole('menuitem', { name: 'All' }));

      fireEvent.click(filterTrigger('Priority:'));
      expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
        'All',
        'P0 — Blocking — nobody can work around this',
        'P1 — Serious — there is a workaround and it hurts',
        'P2 — Normal — worth doing, not urgent',
        'P3 — Someday — a good idea with no clock on it',
      ]);
    });

    it('shows reports with no kind or priority under All, and hides them once one is chosen', () => {
      render(<AiAppFeedbackPage />);

      expect(screen.getByText('Already shipped')).toBeInTheDocument();

      selectFilter('Kind:', 'request');
      expect(screen.getByText('Needs work')).toBeInTheDocument();
      expect(screen.queryByText('Loved it')).not.toBeInTheDocument();
      expect(screen.queryByText('Already shipped')).not.toBeInTheDocument();

      selectFilter('Kind:', 'All');
      selectFilter('Priority:', 'P2 — Normal — worth doing, not urgent');
      expect(screen.getByText('Needs work')).toBeInTheDocument();
      expect(screen.queryByText('Already shipped')).not.toBeInTheDocument();
    });

    it('combines with status and the App filter, keeping the app chosen and recounting it', () => {
      render(<AiAppFeedbackPage />);

      selectApp('Alpha');
      selectFilter('Kind:', 'bug');
      selectStatusFilter('New');

      expect(screen.getByText('Loved it')).toBeInTheDocument();
      expect(appOptionLabels()).toEqual(['All my apps · 1', 'Alpha · 1', 'Beta · 0']);

      selectApp('Alpha');
      selectFilter('Priority:', 'P3 — Someday — a good idea with no clock on it');

      expect(filterTrigger('App:')).toHaveTextContent(/^Alpha$/);
      expect(screen.getByText('No feedback matches the selected filters.')).toBeInTheDocument();
    });

    it('exports only the rows the filters leave, and still lets a reviewer change status', () => {
      render(<AiAppFeedbackPage />);

      selectFilter('Priority:', 'P0 — Blocking — nobody can work around this');
      expect(filterTrigger('Priority:')).toHaveTextContent(/^P0$/);
      fireEvent.click(screen.getByRole('button', { name: /Export CSV/ }));

      expect(mockExportAiAppFeedbackCsv).toHaveBeenCalledWith([TRIAGED[0]], 'ai-app-feedback-all-apps.csv');
      expect(screen.getByRole('button', { name: 'Change status (currently New)' })).toBeInTheDocument();
    });
  });

  it('shows each row’s current status without marking it viewed', () => {
    mockUseAiAppFeedbackList.mockReturnValue({ feedback: FEEDBACK, isLoading: false, isError: false });

    render(<AiAppFeedbackPage />);

    expect(screen.getByRole('button', { name: 'Change status (currently New)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Change status (currently Reviewed)' })).toBeInTheDocument();
    expect(mockMutate).not.toHaveBeenCalled();
  });

  it('changes a row’s status when a different option is chosen', () => {
    mockUseAiAppFeedbackList.mockReturnValue({ feedback: FEEDBACK, isLoading: false, isError: false });

    render(<AiAppFeedbackPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Change status (currently New)' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Shipped' }));

    expect(mockMutate).toHaveBeenCalledWith(
      { appUid: 'app-1', feedbackUid: 'fb-1', status: 'IMPLEMENTED' },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    );
  });

  it('offers every app the viewer manages under App, quiet ones included, with All my apps first', () => {
    mockUseAiApps.mockReturnValue({
      apps: [
        { uid: 'app-1', name: 'Alpha', canManage: true, member: { uid: 'me' } },
        { uid: 'app-9', name: 'Quiet', canManage: true, member: { uid: 'me' } },
        { uid: 'app-7', name: 'Someone else', canManage: false, member: { uid: 'm-7' } },
      ],
      isLoading: false,
      isError: false,
    });
    mockUseAiAppFeedbackList.mockReturnValue({ feedback: FEEDBACK, isLoading: false, isError: false });

    render(<AiAppFeedbackPage />);

    expect(appOptionLabels()).toEqual(['All my apps · 3', 'Alpha · 2', 'Beta · 1', 'Quiet · 0']);
    selectApp('Quiet');
    expect(screen.getByText('No feedback matches the selected filters.')).toBeInTheDocument();
  });

  it('renders HTML headings, links, and images', () => {
    mockUseAiAppFeedbackList.mockReturnValue({
      feedback: [
        {
          uid: 'fb-html',
          appUid: 'app-1',
          appName: 'Alpha',
          text: '<h2>Broken screenshot</h2><p><a href="https://example.com/docs">docs</a></p><p><img src="https://cdn.test/shot.png" alt="shot"></p>',
          status: 'NEW' as const,
          member: { uid: 'm-1', name: 'Ada Lovelace' },
          createdAt: '2026-07-01T00:00:00.000Z',
        },
      ],
      isLoading: false,
      isError: false,
    });

    render(<AiAppFeedbackPage />);

    expect(screen.getByRole('heading', { name: 'Broken screenshot' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'docs' })).toHaveAttribute('href', 'https://example.com/docs');
    expect(screen.getByAltText('shot')).toHaveAttribute('src', 'https://cdn.test/shot.png');
    expect(screen.queryByText('View annotations')).not.toBeInTheDocument();
  });

  describe('rendered markup is sanitizer output', () => {
    const renderFeedbackText = (text: string) => {
      mockUseAiAppFeedbackList.mockReturnValue({
        feedback: [{ ...FEEDBACK[0], uid: 'fb-xss', text }],
        isLoading: false,
        isError: false,
      });
      return render(<AiAppFeedbackPage />);
    };

    const eventHandlerAttributes = (root: HTMLElement) =>
      Array.from(root.querySelectorAll('*')).flatMap((el) =>
        Array.from(el.attributes)
          .filter((attr) => attr.name.toLowerCase().startsWith('on'))
          .map((attr) => `${el.tagName.toLowerCase()}[${attr.name}]`),
      );

    it('does not let the image split turn a data-* value into an event handler', () => {
      const { container } = renderFeedbackText(
        '<p data-x="<img a=">x&quot; onmouseover=&quot;alert(1)&quot; y=&quot;</p>',
      );
      expect(eventHandlerAttributes(container)).toEqual([]);
    });

    it('does not let linkify turn a data-* value into an event handler', () => {
      const { container } = renderFeedbackText('<p data-x="a>https://x.test/onmouseover=alert(1)//">text</p>');
      expect(eventHandlerAttributes(container)).toEqual([]);
    });

    it('still renders linkified bare URLs as new-tab links', () => {
      renderFeedbackText('<p>See https://example.com/page for details</p>');
      const link = screen.getByRole('link', { name: 'https://example.com/page' });
      expect(link).toHaveAttribute('href', 'https://example.com/page');
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    });
  });

  it('opens a feedback image fullscreen and closes on Escape or overlay click', async () => {
    mockUseAiAppFeedbackList.mockReturnValue({
      feedback: [
        {
          uid: 'fb-html',
          appUid: 'app-1',
          appName: 'Alpha',
          text: '<p><img src="https://cdn.test/shot.png" alt="shot"></p>',
          status: 'NEW' as const,
          member: { uid: 'm-1', name: 'Ada Lovelace' },
          createdAt: '2026-07-01T00:00:00.000Z',
        },
      ],
      isLoading: false,
      isError: false,
    });

    render(<AiAppFeedbackPage />);

    fireEvent.click(screen.getByAltText('shot'));
    expect(screen.getByRole('dialog', { name: 'Full size image' })).toBeInTheDocument();
    expect(screen.getAllByAltText('shot')).toHaveLength(2);

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Full size image' })).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByAltText('shot'));
    fireEvent.click(screen.getByRole('dialog', { name: 'Full size image' }).parentElement!);
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Full size image' })).not.toBeInTheDocument();
    });
  });

  it('replays drawings and bubble comments in the lightbox', async () => {
    const encoded = serializeAnnotations({
      version: 1,
      shapes: [],
      strokes: [
        {
          color: '#1b4dff',
          width: 0.006,
          points: [
            { x: 0.1, y: 0.1 },
            { x: 0.4, y: 0.4 },
          ],
        },
      ],
      comments: [{ id: 'c1', x: 0.5, y: 0.5, text: 'Broken button' }],
    });
    mockUseAiAppFeedbackList.mockReturnValue({
      feedback: [
        {
          uid: 'fb-html',
          appUid: 'app-1',
          appName: 'Alpha',
          text: `<p><img src="https://cdn.test/shot.png" alt="shot" class="ai-app-annotated-screenshot" data-annotations="${encoded}"></p>`,
          status: 'NEW' as const,
          member: { uid: 'm-1', name: 'Ada Lovelace' },
          createdAt: '2026-07-01T00:00:00.000Z',
        },
      ],
      isLoading: false,
      isError: false,
    });

    render(<AiAppFeedbackPage />);

    expect(screen.getByText('View annotations')).toBeInTheDocument();
    expect(screen.getByAltText('shot').closest('[title="View annotations"]')).toBeTruthy();

    fireEvent.click(screen.getByText('View annotations'));
    expect(screen.getByRole('dialog', { name: 'Full size image' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Comment 1' }));
    expect(screen.getByText('Broken button')).toBeInTheDocument();
  });

  it('renders legacy plain-text feedback as text, not HTML', () => {
    mockUseAiAppFeedbackList.mockReturnValue({ feedback: FEEDBACK, isLoading: false, isError: false });

    render(<AiAppFeedbackPage />);

    expect(screen.getByText('Loved it')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Loved it' })).not.toBeInTheDocument();
  });

  /**
   * Screenshots are lifted out of the body and given identical tiles.
   *
   * Left inline they stack at whatever size each capture happens to be, so one
   * tall phone screenshot makes a table row hundreds of pixels deep.
   */
  describe('screenshot strip', () => {
    const withBody = (text: string) =>
      mockUseAiAppFeedbackList.mockReturnValue({
        feedback: [
          {
            uid: 'fb-html',
            appUid: 'app-1',
            appName: 'Alpha',
            text,
            status: 'NEW' as const,
            member: { uid: 'm-1', name: 'Ada Lovelace' },
            createdAt: '2026-07-01T00:00:00.000Z',
          },
        ],
        isLoading: false,
        isError: false,
      });

    it('moves every screenshot out of the message text and into one row', () => {
      withBody(
        '<p>Two problems</p><p><img src="https://cdn.test/a.png" alt="first"></p><p><img src="https://cdn.test/b.png" alt="second"></p>',
      );

      render(<AiAppFeedbackPage />);

      const strip = screen.getByRole('list');
      expect(screen.getByAltText('first').closest('ul')).toBe(strip);
      expect(screen.getByAltText('second').closest('ul')).toBe(strip);
      expect(screen.getByText('Two problems').querySelector('img')).toBeNull();
    });

    it('makes each tile a button, so the lightbox is reachable by keyboard', () => {
      withBody('<p><img src="https://cdn.test/a.png" alt="shot"></p>');

      render(<AiAppFeedbackPage />);

      const tile = screen.getByAltText('shot').closest('button');
      expect(tile).toBeInTheDocument();

      fireEvent.click(tile!);
      expect(screen.getByRole('dialog', { name: 'Full size image' })).toBeInTheDocument();
    });

    it('names an unlabelled screenshot by its position', () => {
      withBody('<p><img src="https://cdn.test/a.png"><img src="https://cdn.test/b.png"></p>');

      render(<AiAppFeedbackPage />);

      expect(screen.getByAltText('Screenshot 1')).toBeInTheDocument();
      expect(screen.getByAltText('Screenshot 2')).toBeInTheDocument();
    });

    /* Image-only feedback is a supported submission; an empty editor block for
       it would leave padding under nothing. */
    it('renders no message block when the feedback is only a screenshot', () => {
      withBody('<p><img src="https://cdn.test/a.png" alt="shot"></p>');

      const { container } = render(<AiAppFeedbackPage />);

      expect(screen.getByAltText('shot')).toBeInTheDocument();
      expect(container.querySelector('.ql-editor')).toBeNull();
    });

    it('badges only the screenshots that carry annotations', () => {
      const encoded = serializeAnnotations({
        version: 1,
        strokes: [],
        shapes: [],
        comments: [{ id: 'c1', x: 0.5, y: 0.5, text: 'Here' }],
      });
      withBody(
        `<p><img src="https://cdn.test/plain.png" alt="plain"><img src="https://cdn.test/marked.png" alt="marked" data-annotations="${encoded}"></p>`,
      );

      render(<AiAppFeedbackPage />);

      expect(screen.getAllByText('View annotations')).toHaveLength(1);
      expect(screen.getByAltText('marked').closest('[title="View annotations"]')).toBeTruthy();
      expect(screen.getByAltText('plain').closest('[title="View annotations"]')).toBeNull();
    });

    /* A shape-only annotation is what a `strokes || comments` check misses: no
       error, the screenshot just quietly stops looking annotated. */
    it('badges a screenshot annotated with only a shape', () => {
      const encoded = serializeAnnotations({
        version: 1,
        strokes: [],
        shapes: [{ kind: 'rect', color: '#dc2626', width: 0.006, x: 0.1, y: 0.1, w: 0.3, h: 0.2 }],
        comments: [],
      });
      withBody(`<p><img src="https://cdn.test/a.png" alt="shot" data-annotations="${encoded}"></p>`);

      render(<AiAppFeedbackPage />);

      expect(screen.getByText('View annotations')).toBeInTheDocument();
    });
  });
});

/* LAB-3033: the comments hint sits under the tabs, above the table, and counts every NEW item received. */
describe('AiAppFeedbackPage: MCP hint', () => {
  const MORE_NEW = [
    { ...FEEDBACK[0], uid: 'fb-4', text: 'Second new one' },
    { ...FEEDBACK[0], uid: 'fb-5', appUid: 'app-2', appName: 'Beta', text: 'Third new one' },
  ];
  const hintProps = () => JSON.parse(screen.getByTestId('mcp-hint').getAttribute('data-props')!);

  beforeEach(() => {
    mockUseAiAppFeedbackReviewAccess.mockReturnValue({ isDirectoryAdmin: false, canReview: true });
    mockUseAiApps.mockReturnValue({ apps: [], isLoading: false, isError: false });
    mockUseMyAiAppFeedbackList.mockReturnValue({ feedback: [], isLoading: false, isError: false });
    mockUseUpdateAiAppFeedbackStatus.mockReturnValue({ mutate: mockMutate, isPending: false, variables: undefined });
  });

  afterEach(() => jest.clearAllMocks());

  it('passes the number of NEW items received, whatever the filters show', () => {
    mockUseAiAppFeedbackList.mockReturnValue({
      feedback: [...FEEDBACK, ...MORE_NEW],
      isLoading: false,
      isError: false,
    });
    render(<AiAppFeedbackPage />);
    expect(hintProps()).toEqual({ context: 'comments', newCount: 3 });

    selectStatusFilter('Shipped');
    expect(hintProps()).toEqual({ context: 'comments', newCount: 3 });
  });

  it('sits under the tabs row and above the table', () => {
    mockUseAiAppFeedbackList.mockReturnValue({ feedback: FEEDBACK, isLoading: false, isError: false });
    render(<AiAppFeedbackPage />);
    expect(hintProps()).toEqual({ context: 'comments', newCount: 1 });
    const tab = screen.getByText('Received');
    const hint = screen.getByTestId('mcp-hint');
    const row = screen.getByText('Loved it');
    expect(tab.compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(hint.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('is not on the Given tab', () => {
    mockUseAiAppFeedbackList.mockReturnValue({
      feedback: [...FEEDBACK, ...MORE_NEW],
      isLoading: false,
      isError: false,
    });
    mockUseMyAiAppFeedbackList.mockReturnValue({ feedback: FEEDBACK, isLoading: false, isError: false });
    render(<FeedbackPage view="mine" />);
    expect(screen.queryByTestId('mcp-hint')).not.toBeInTheDocument();
  });
});
