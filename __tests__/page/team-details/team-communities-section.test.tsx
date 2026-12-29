import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Cookies from 'js-cookie';

import { TeamCommunitiesSection } from '@/components/page/team-details/TeamsTagsListSection';
import { updateTeam } from '@/services/teams.service';
import type { IUserInfo } from '@/types/shared.types';
import type { ITeam } from '@/types/teams.types';

// LAB-3766: everyone sees a team's community affiliations; only a Directory Admin gets Edit.

const mockRefresh = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mockRefresh }) }));

let mockCurrentUser: IUserInfo | null = null;
jest.mock('@/services/auth/store', () => ({
  useCurrentUserStore: () => ({ currentUser: mockCurrentUser }),
}));
jest.mock('@/analytics/teams.analytics', () => ({
  useTeamAnalytics: () => ({ onTeamDetailEditInputChanged: jest.fn(), onTeamDetailEditFormSaved: jest.fn() }),
}));
jest.mock('@/services/teams/hooks/useTeamsFormOptions', () => ({
  useTeamsFormOptions: () => ({
    data: {
      communityAffiliations: [
        { id: 'ca-1', name: 'PL Portfolio' },
        { id: 'ca-2', name: 'IPFS' },
      ],
    },
  }),
}));
jest.mock('@/services/teams.service', () => ({ updateTeam: jest.fn() }));
jest.mock('@/app/actions/teams.actions', () => ({ revalidateTeamDetail: jest.fn() }));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const VIEWERS = {
  'signed-out visitor': null,
  'plain member': { uid: 'u3', leadingTeams: [] } as IUserInfo,
  'team lead': { uid: 'u1', leadingTeams: ['t1'] } as IUserInfo,
  'Directory Admin': {
    uid: 'u2',
    leadingTeams: [],
    rbac: { effectivePermissions: [{ code: 'directory.admin.full' }] },
  } as unknown as IUserInfo,
};
type Viewer = keyof typeof VIEWERS;

const AFFILIATIONS = [
  { uid: 'ca-1', title: 'PL Portfolio' },
  { uid: 'ca-2', title: 'IPFS' },
];

const renderAs = (viewer: Viewer, team: Partial<ITeam>) => {
  mockCurrentUser = VIEWERS[viewer];
  return render(<TeamCommunitiesSection team={{ id: 't1', name: 'Northfield', ...team } as ITeam} />);
};

const editButton = () => screen.queryByRole('button', { name: /edit/i });

describe('TeamCommunitiesSection (LAB-3766)', () => {
  beforeEach(() => {
    jest.mocked(updateTeam).mockReset();
  });

  afterEach(() => {
    Cookies.remove('authToken');
  });

  it.each<Viewer>(['signed-out visitor', 'plain member', 'team lead'])(
    'shows a %s the affiliations, with no Edit, when the team has no membership sources',
    (viewer) => {
      renderAs(viewer, { communityAffiliations: AFFILIATIONS, membershipSources: [] });

      expect(screen.getByText('Community Affiliations')).toBeInTheDocument();
      expect(screen.getByText('PL Portfolio')).toBeInTheDocument();
      expect(screen.getByText('IPFS')).toBeInTheDocument();
      expect(editButton()).not.toBeInTheDocument();
    },
  );

  it.each<Viewer>(['signed-out visitor', 'plain member', 'team lead'])(
    'shows a %s nothing when the team has no affiliations',
    (viewer) => {
      const { container } = renderAs(viewer, {
        communityAffiliations: [],
        membershipSources: [{ uid: 'ms-1', title: 'Venture Investment' }] as ITeam['membershipSources'],
      });

      expect(container).toBeEmptyDOMElement();
    },
  );

  it('shows a Directory Admin the empty message and Edit when the team has no affiliations', () => {
    renderAs('Directory Admin', { communityAffiliations: [], membershipSources: [] });

    expect(screen.getByText('No community affiliations.')).toBeInTheDocument();
    expect(editButton()).toBeInTheDocument();
  });

  it('lets a Directory Admin edit and save the affiliations', async () => {
    Cookies.set('authToken', JSON.stringify('token'));
    jest.mocked(updateTeam).mockResolvedValue({ data: {} });
    renderAs('Directory Admin', { communityAffiliations: AFFILIATIONS, membershipSources: [] });

    fireEvent.click(editButton()!);
    // The select names both remove buttons "Remove [object Object]", so take the second one: IPFS.
    fireEvent.click(screen.getAllByRole('button', { name: /^Remove/ })[1]);
    // The form has a desktop and a phone Save; both submit it.
    fireEvent.click(screen.getAllByRole('button', { name: 'Save' })[0]);

    await waitFor(() => expect(updateTeam).toHaveBeenCalledTimes(1));
    const [payload, token, teamUid] = jest.mocked(updateTeam).mock.calls[0];
    expect(payload.newData.communityAffiliations).toEqual([{ uid: 'ca-1', title: 'PL Portfolio' }]);
    expect(token).toBe('token');
    expect(teamUid).toBe('t1');
    await waitFor(() => expect(screen.queryByText('Edit Community Affiliations')).not.toBeInTheDocument());
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });
});
