import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

import { AiAppCard } from '@/components/page/ai-apps/AiAppsPage/components/AiAppsGrid/components/AiAppCard';
import { AiApp } from '@/services/ai-apps/ai-apps.service';

jest.mock('@/analytics/ai-apps.analytics', () => ({
  useAiAppsAnalytics: () => ({ onCardClicked: jest.fn(), onAuthorClicked: jest.fn() }),
}));

jest.mock(
  '@/components/core/UpdatesPanel/NotificationItem/components/AttendeesRow/components/AvatarGroup/AvatarGroup',
  () => ({
    AvatarGroup: ({ attendees }: { attendees: Array<{ uid: string }> }) => (
      <div data-testid="avatar-group">{attendees.map((attendee) => attendee.uid).join(',')}</div>
    ),
  }),
);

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

describe('AiAppCard owners', () => {
  it('shows one owner as before', () => {
    render(<AiAppCard app={buildApp()} />);
    expect(screen.getByRole('link', { name: 'Ada' })).toBeInTheDocument();
    expect(screen.queryByTestId('avatar-group')).not.toBeInTheDocument();
  });

  it('shows two owners with both names', () => {
    render(
      <AiAppCard
        app={buildApp({
          owners: [
            { uid: 'member-1', name: 'Diego', image: null },
            { uid: 'member-2', name: 'Remi', image: null },
          ],
        })}
      />,
    );
    expect(screen.getByTestId('avatar-group')).toHaveTextContent('member-1,member-2');
    expect(screen.getByRole('link', { name: 'Diego' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Remi' })).toBeInTheDocument();
    expect(screen.getByText(/and/)).toBeInTheDocument();
  });

  it('shows the first owner and a count when there are three or more', () => {
    render(
      <AiAppCard
        app={buildApp({
          owners: [
            { uid: 'member-1', name: 'Diego', image: null },
            { uid: 'member-2', name: 'Remi', image: null },
            { uid: 'member-3', name: 'Ada', image: null },
          ],
        })}
      />,
    );
    expect(screen.getByRole('link', { name: 'Diego' })).toBeInTheDocument();
    expect(screen.getByText(/\+2/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Remi' })).not.toBeInTheDocument();
  });
});
