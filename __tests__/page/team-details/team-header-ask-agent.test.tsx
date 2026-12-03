import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/**
 * The team page header shows "Request an intro" but not "Ask the agent" next to it.
 * The member page header keeps "Ask the agent" (see request-intro-ask-agent.test.tsx).
 */
jest.mock('@/services/intro-requests/hooks/useIntroRequestEligibility', () => ({
  useIntroRequestEligibility: () => ({ canRequest: true, isResolved: true }),
}));

jest.mock('@/services/labos-agent/hooks/useLabosAgentAccess', () => ({
  useLabosAgentAccess: () => true,
}));

jest.mock('@/analytics/intro-requests.analytics', () => ({
  useIntroRequestAnalytics: () => ({
    onButtonShown: jest.fn(),
    onDialogOpened: jest.fn(),
    onAskSubmitted: jest.fn(),
    onSubmitFailed: jest.fn(),
    onDialogClosed: jest.fn(),
  }),
}));

jest.mock('@/services/auth/store', () => ({
  useCurrentUserStore: () => ({
    currentUser: { uid: 'viewer-1', leadingTeams: [], roles: [], rbac: { effectivePermissions: [] } },
  }),
}));

jest.mock('next/navigation', () => ({
  useParams: jest.fn(() => ({ id: 'team-1' })),
  useRouter: jest.fn(() => ({ push: jest.fn(), replace: jest.fn(), prefetch: jest.fn(), refresh: jest.fn() })),
}));

jest.mock('@/analytics/teams.analytics', () => ({
  useTeamAnalytics: jest.fn(() => ({ onEditTeamByAdmin: jest.fn(), onEditTeamByLead: jest.fn() })),
}));

jest.mock('@/utils/team.utils', () => ({
  getTeamPriority: jest.fn(() => undefined),
  getPriorityLabel: jest.fn(() => 'Priority'),
  getTechnologyImage: jest.fn(() => '/icons/tech-default.svg'),
}));

jest.mock('@/components/page/team-details/technologies', () => {
  const MockTechnologies = () => <div>Technologies Section</div>;
  MockTechnologies.displayName = 'MockTechnologies';
  return MockTechnologies;
});
jest.mock('@/components/common/ExpandableDescription', () => ({
  ExpandableDescription: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
jest.mock('@/services/teams/hooks/useTeamsFormOptions', () => ({
  useTeamsFormOptions: jest.fn(() => ({ data: { fundingStage: [], industryTags: [] } })),
}));
jest.mock('@/services/follow/hooks/useTeamFollowers', () => ({
  useTeamFollowers: jest.fn(() => ({ data: { items: [], total: 0 } })),
}));

import { TeamDetails } from '@/components/page/team-details/TeamDetails';

function renderWithQueryClient(ui: ReactElement) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

const team = {
  id: 'team-1',
  name: 'Team Alpha',
  logo: '/team.png',
  shortDescription: 'Short description',
  longDescription: '<p>About team</p>',
  fundingStage: { title: 'Seed' },
  industryTags: [{ title: 'AI' }],
  technologies: [],
  membershipSources: [],
  asks: [],
  maintainingProjects: [],
  contributingProjects: [],
  teamFocusAreas: [],
};

describe('Team page header: no "Ask the agent"', () => {
  beforeAll(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: jest.fn().mockImplementation((query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      })),
    });
  });

  it('shows "Request an intro" in the desktop and mobile copies, and no "Ask the agent"', () => {
    renderWithQueryClient(<TeamDetails team={team as any} isCurrentUserTeamMember={false} />);

    expect(screen.getAllByRole('button', { name: /Request an intro/ })).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Ask the agent' })).not.toBeInTheDocument();
  });
});
