/**
 * LAB-3504: `/teams/{uid}?edit=profile` (the F1 email's "Keep your team profile up to date") opens the team's main
 * edit form for a viewer who may edit it, and leaves the address once handled.
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { TeamDetails } from '@/components/page/team-details/TeamDetails';

const mockStore = jest.fn();
jest.mock('@/services/auth/store', () => ({ useCurrentUserStore: () => mockStore() }));

jest.mock('next/navigation', () => ({
  useParams: jest.fn(() => ({ id: 'team-1' })),
  useRouter: jest.fn(() => ({ push: jest.fn(), replace: jest.fn(), prefetch: jest.fn(), refresh: jest.fn() })),
}));

const mockAnalytics = { onEditTeamByAdmin: jest.fn(), onEditTeamByLead: jest.fn() };
jest.mock('@/analytics/teams.analytics', () => ({ useTeamAnalytics: jest.fn(() => mockAnalytics) }));
jest.mock('@/utils/team.utils', () => ({
  getTeamPriority: jest.fn(() => undefined),
  getPriorityLabel: jest.fn(() => 'Priority'),
  getTechnologyImage: jest.fn(() => '/icons/tech-default.svg'),
}));
jest.mock('@/components/common/ExpandableDescription', () => ({
  ExpandableDescription: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
jest.mock('@/services/teams/hooks/useTeamsFormOptions', () => ({
  useTeamsFormOptions: jest.fn(() => ({ data: { fundingStage: [], industryTags: [] } })),
}));
jest.mock('@/components/page/member-details/ProfileDetails/components/ProfileImageInput', () => ({
  ProfileImageInput: () => <div>Profile Image Input</div>,
}));
jest.mock('@/components/page/member-details/BioDetails/components/BioInput', () => ({
  BioInput: () => <div>About Editor</div>,
}));
jest.mock('@/services/follow/hooks/useTeamFollowers', () => ({
  useTeamFollowers: jest.fn(() => ({ data: { items: [], total: 0 } })),
}));

const TEAM = {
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
} as any;

const lead = { uid: 'lead-1', leadingTeams: ['team-1'], roles: [], rbac: { effectivePermissions: [] } };
const admin = {
  uid: 'admin-1',
  leadingTeams: [],
  roles: [],
  rbac: { effectivePermissions: [{ code: 'directory.admin.full' }] },
};
/* What the cookie copy of an admin looks like before the API copy arrives: no permissions at all. */
const adminFromCookie = { uid: 'admin-1', leadingTeams: [], roles: [] };
const member = { uid: 'member-1', leadingTeams: [], roles: [], rbac: { effectivePermissions: [] } };

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const wrap = (ui: ReactElement) => <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>;
const details = (openEditOnLoad: boolean) =>
  wrap(<TeamDetails team={TEAM} isCurrentUserTeamMember={false} openEditOnLoad={openEditOnLoad} />);

const isEditing = () => screen.queryByText('Edit Profile Details') !== null;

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

beforeEach(() => {
  window.history.replaceState(null, '', '/teams/team-1?edit=profile&utm_source=activation_email&utm_campaign=f1');
  mockAnalytics.onEditTeamByLead.mockClear();
  mockAnalytics.onEditTeamByAdmin.mockClear();
});

describe('Team profile ?edit=profile (LAB-3504)', () => {
  it('opens the edit form for the team’s lead and drops `edit` from the address, keeping the utm', () => {
    mockStore.mockReturnValue({ currentUser: lead, isEnrichedByApi: false });

    render(details(true));

    expect(isEditing()).toBe(true);
    expect(screen.getByLabelText(/team name/i)).toBeInTheDocument();
    expect(window.location.search).toBe('?utm_source=activation_email&utm_campaign=f1');
    expect(mockAnalytics.onEditTeamByLead).not.toHaveBeenCalled();
  });

  it('waits for an admin’s permissions from the API, then opens the edit form', () => {
    mockStore.mockReturnValue({ currentUser: adminFromCookie, isEnrichedByApi: false });
    const { rerender } = render(details(true));

    expect(isEditing()).toBe(false);
    expect(window.location.search).toContain('edit=profile');

    mockStore.mockReturnValue({ currentUser: admin, isEnrichedByApi: true });
    rerender(details(true));

    expect(isEditing()).toBe(true);
    expect(window.location.search).not.toContain('edit=');
  });

  it('shows the normal profile to a member who may not edit, once the API copy is in, and drops `edit`', () => {
    mockStore.mockReturnValue({ currentUser: member, isEnrichedByApi: true });

    render(details(true));

    expect(isEditing()).toBe(false);
    expect(screen.getByText('About team')).toBeInTheDocument();
    expect(window.location.search).toBe('?utm_source=activation_email&utm_campaign=f1');
  });

  it('does not open the form later for a member who was refused', () => {
    mockStore.mockReturnValue({ currentUser: member, isEnrichedByApi: true });
    const { rerender } = render(details(true));

    /* The same session gains rights later (e.g. made lead in another tab): the link was already handled. */
    mockStore.mockReturnValue({ currentUser: lead, isEnrichedByApi: true });
    rerender(details(true));

    expect(isEditing()).toBe(false);
  });

  it('stays closed after the lead closes the form', () => {
    mockStore.mockReturnValue({ currentUser: lead, isEnrichedByApi: true });
    const { rerender } = render(details(true));
    expect(isEditing()).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    rerender(details(true));

    expect(isEditing()).toBe(false);
  });

  it('leaves the profile and the address alone without the link', () => {
    mockStore.mockReturnValue({ currentUser: lead, isEnrichedByApi: true });

    render(details(false));

    expect(isEditing()).toBe(false);
    expect(window.location.search).toContain('edit=profile');
  });
});
