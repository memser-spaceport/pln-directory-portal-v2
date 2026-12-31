import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';

import { TeamDetails } from '@/components/page/team-details/TeamDetails';
import { EditTeamInvestorDetailsForm } from '@/components/page/team-details/TeamInvestorDetails/components/EditTeamInvestorDetailsForm';
import { TeamMembers } from '@/components/page/team-details/TeamMembers';
import { TeamCommunitiesSection, TeamMembershipSource } from '@/components/page/team-details/TeamsTagsListSection';
import type { IMember } from '@/types/members.types';
import type { IUserInfo } from '@/types/shared.types';
import type { ITeam } from '@/types/teams.types';

// LAB-3830: the member list and the option lists of the edit forms load only for a viewer who may edit the team, and a
// form opened before its list landed says so. The real query client and the real fetchers run here.

jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));
const { QueryClient, QueryClientProvider } = jest.requireActual('@tanstack/react-query');

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), refresh: jest.fn() }),
  usePathname: () => '/teams/t1',
  useSearchParams: () => new URLSearchParams(),
}));

let mockCurrentUser: IUserInfo | null = null;
jest.mock('@/services/auth/store', () => ({
  useCurrentUserStore: () => ({ currentUser: mockCurrentUser, isHydrated: true, isEnrichedByApi: true }),
}));
jest.mock('@/analytics/teams.analytics', () => ({
  useTeamAnalytics: () => new Proxy({}, { get: () => () => undefined }),
}));
// The real module pulls in `next/server`, which needs a global `Request`.
jest.mock('@/utils/team.utils', () => ({
  getTeamPriority: () => undefined,
  getPriorityLabel: () => '',
  getTechnologyImage: () => '',
}));
jest.mock('@/services/teams.service', () => ({ updateTeam: jest.fn(), deleteTeam: jest.fn() }));
jest.mock('@/app/actions/teams.actions', () => ({ revalidateTeamDetail: jest.fn() }));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('@/components/page/team-details/TeamFollowBlock/TeamFollowBlock', () => ({ TeamFollowBlock: () => null }));
jest.mock('@/components/page/team-details/TeamFollowButton', () => ({ TeamFollowButton: () => null }));
jest.mock('@/services/follow/hooks/useTeamFollowToggle', () => ({
  useTeamFollowToggle: () => ({ isFollowing: false, isPending: false, handleToggle: jest.fn() }),
}));
jest.mock('@/components/page/intro-request/RequestIntroEntry', () => ({ RequestIntroEntry: () => null }));
jest.mock('@/components/common/ExpandableDescription', () => ({
  ExpandableDescription: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
jest.mock('@/components/page/member-details/BioDetails/components/BioInput', () => ({ BioInput: () => null }));
jest.mock('@/components/page/member-details/ProfileDetails/components/ProfileImageInput', () => ({
  ProfileImageInput: () => null,
}));

const ADMIN = { effectivePermissions: [{ code: 'directory.admin.full' }] };
const VIEWERS = {
  'signed-out visitor': null,
  'plain member': { uid: 'u1', leadingTeams: [] },
  'lead of another team': { uid: 'u2', leadingTeams: ['t2'] },
  'Team Admin of another team': { uid: 'u5', leadingTeams: [], adminTeams: ['t2'] },
  'Team Admin of this team': { uid: 'u6', leadingTeams: [], adminTeams: ['t1'] },
  'lead of this team': { uid: 'u3', leadingTeams: ['t1'] },
  'Directory Admin': { uid: 'u4', leadingTeams: [], rbac: ADMIN },
} as unknown as Record<string, IUserInfo | null>;

const team = {
  id: 't1',
  name: 'Northfield',
  fundingStage: { uid: 'fs-1', title: 'Seed' },
  industryTags: [{ uid: 'it-1', title: 'DeFi' }],
  communityAffiliations: [{ uid: 'ca-1', title: 'PL Portfolio' }],
  membershipSources: [{ uid: 'ms-1', title: 'Cohort' }],
} as unknown as ITeam;
const members = [{ id: 'm1', name: 'Sample One', teams: [] }] as unknown as IMember[];

const LISTS: Record<string, unknown> = {
  members: { members: [{ uid: 'm2', name: 'Sample Two', teamMemberRoles: [] }] },
  'membership-sources': [{ uid: 'ms-2', title: 'Portfolio' }],
  'community-affiliations': [{ uid: 'ca-2', title: 'IPFS' }],
  'funding-stages': [{ uid: 'fs-2', title: 'Series A' }],
  'industry-tags': [{ uid: 'it-2', title: 'Storage' }],
  technologies: [],
  'focus-areas': [],
};
const OPTION_LISTS = Object.keys(LISTS).filter((name) => name !== 'members');

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (media: string) => ({
      matches: mockIsPhone,
      media,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    }),
  });
});

let mockIsPhone = false;
let asked: string[] = [];
/** Held: every read waits until `land()`. */
let land = () => {};

beforeEach(() => {
  mockIsPhone = false;
  asked = [];
  const held = new Promise<void>((resolve) => (land = resolve));
  global.fetch = jest.fn(async (url: RequestInfo | URL) => {
    const name = /\/v1\/([a-z-]+)/.exec(String(url))?.[1] ?? String(url);
    asked.push(name);
    await held;
    return { ok: true, status: 200, json: async () => LISTS[name] } as Response;
  }) as typeof fetch;
});

const flush = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

const renderAs = (viewer: string, ui: ReactNode) => {
  mockCurrentUser = VIEWERS[viewer];
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
};

const page = (
  <>
    <TeamDetails team={team} />
    <TeamMembershipSource team={team} />
    <TeamCommunitiesSection team={team} />
    <TeamMembers isLoggedIn team={team} members={members} />
  </>
);

/** The selects' labels are not tied to their inputs; the input's id is the field's name. */
const openMenu = (field: string) =>
  fireEvent.keyDown(document.getElementById(field)!, { key: 'ArrowDown', keyCode: 40 });

describe('Lists of the team edit forms (LAB-3830)', () => {
  it.each(['signed-out visitor', 'plain member', 'lead of another team', 'Team Admin of another team'])(
    'a %s asks for no list',
    async (viewer) => {
      renderAs(viewer, page);
      await flush();

      expect(screen.getAllByText('Members (1)')[0]).toBeInTheDocument();
      expect(asked).toEqual([]);
    },
  );

  it.each(['lead of this team', 'Team Admin of this team', 'Directory Admin'])(
    'a %s gets every list once, before Edit',
    async (viewer) => {
      renderAs(viewer, page);
      await flush();

      expect([...asked].sort()).toEqual(['members', ...OPTION_LISTS].sort());
    },
  );

  it('Add New opened before the members landed says so, then offers them', async () => {
    renderAs('lead of this team', <TeamMembers isLoggedIn team={team} members={members} />);
    fireEvent.click(screen.getByRole('button', { name: /Add New/ }));
    fireEvent.click(screen.getByText('Search and select members'));

    expect(screen.getByRole('status')).toHaveTextContent('Loading members…');
    expect(screen.queryByText('No members found')).not.toBeInTheDocument();

    await act(async () => land());
    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
    // The rows are virtual and jsdom has no height, so a search with no match shows that the list is in.
    fireEvent.change(screen.getByPlaceholderText('Search Anything'), { target: { value: 'zzqx' } });
    expect(screen.getByTestId('member-select-invite')).toBeInTheDocument();
  });

  it.each([
    ['industryTags', 'Storage'],
    ['fundingStage', 'Series A'],
  ])('the profile form opened before its lists landed says so in %s, then offers them', async (field, option) => {
    renderAs('lead of this team', <TeamDetails team={team} openEditOnLoad />);
    openMenu(field);
    expect(screen.getByText('Loading options…')).toBeInTheDocument();
    expect(screen.queryByText('No options found')).not.toBeInTheDocument();

    await act(async () => land());
    expect(await screen.findByText(option)).toBeInTheDocument();
    expect(screen.queryByText('Loading options…')).not.toBeInTheDocument();
  });

  it('the full-screen stage list on a phone says so too, then offers the stages', async () => {
    mockIsPhone = true;
    renderAs('lead of this team', <TeamDetails team={team} openEditOnLoad />);
    openMenu('fundingStage');
    expect(within(screen.getByTestId('mobile-select-options')).getByText('Loading options…')).toBeInTheDocument();

    await act(async () => land());
    expect(await within(screen.getByTestId('mobile-select-options')).findByText('Series A')).toBeInTheDocument();
  });

  it('the fund form opened before its lists landed says so, not one lonely stage', async () => {
    renderAs('lead of this team', <EditTeamInvestorDetailsForm team={team} onClose={jest.fn()} />);
    openMenu('investInStartupStages');
    expect(screen.getByText('Loading options…')).toBeInTheDocument();
    expect(screen.queryByText('Series D and later')).not.toBeInTheDocument();

    await act(async () => land());
    expect(await screen.findByText('Series A')).toBeInTheDocument();
    expect(screen.getByText('Series D and later')).toBeInTheDocument();
  });

  it.each([
    ['Membership Source', 'Portfolio', <TeamMembershipSource key="m" team={team} />],
    ['Community Affiliations', 'IPFS', <TeamCommunitiesSection key="c" team={team} />],
  ])('%s opened before its list landed says so, then offers it', async (_title, option, section) => {
    renderAs('Directory Admin', section);
    fireEvent.click(screen.getByRole('button', { name: /edit/i }));
    openMenu('tags');
    expect(screen.getByText('Loading options…')).toBeInTheDocument();

    await act(async () => land());
    expect(await screen.findByText(option)).toBeInTheDocument();
  });
});
