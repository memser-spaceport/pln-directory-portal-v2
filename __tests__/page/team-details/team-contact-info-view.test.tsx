import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { TeamContactInfoView } from '@/components/page/team-details/TeamContactInfo/components/TeamContactInfoView';
import { TeamContactInfoEdit } from '@/components/page/team-details/TeamContactInfo/components/TeamContactInfoEdit';
import { useCurrentUserStore } from '@/services/auth/store';
import type { ITeam } from '@/types/teams.types';
import type { IUserInfo } from '@/types/shared.types';

jest.mock('@/analytics/teams.analytics', () => ({
  useTeamAnalytics: () => ({ onTeamDetailContactClicked: jest.fn() }),
}));
jest.mock('@/components/page/team-details/hooks/useOnSubmit', () => ({
  useOnSubmit: () => ({ onSubmit: jest.fn(), isPending: false }),
}));

const team = {
  id: 'team-1',
  asks: [],
  maintainingProjects: [],
  contributingProjects: [],
  teamFocusAreas: [],
  jobReferEmail: 'jobs@acme.com',
  contactMethod: 'hello@acme.com',
} as ITeam;

const lead: IUserInfo = { uid: 'u1', leadingTeams: ['team-1'] };
const visitor: IUserInfo = { uid: 'u2', leadingTeams: [] };

describe('TeamContactInfoView jobReferEmail', () => {
  it('shows the job referral email to a team lead', () => {
    render(<TeamContactInfoView team={team} userInfo={lead} toggleIsEditMode={jest.fn()} />);

    expect(screen.getByText('Job Referral/Application Contact')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'jobs@acme.com' })).toHaveAttribute('href', 'mailto:jobs@acme.com');
  });

  it('gives a Team Admin the Edit button but not the job referral email (LAB-3816)', () => {
    const teamAdmin: IUserInfo = { uid: 'u3', leadingTeams: [], adminTeams: ['team-1'] };
    render(<TeamContactInfoView team={team} userInfo={teamAdmin} toggleIsEditMode={jest.fn()} />);

    expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
    expect(screen.queryByText('jobs@acme.com')).not.toBeInTheDocument();
  });

  it('hides the job referral email from visitors who are not leads or admins', () => {
    render(<TeamContactInfoView team={team} userInfo={visitor} toggleIsEditMode={jest.fn()} />);

    expect(screen.queryByText('Job Referral/Application Contact')).not.toBeInTheDocument();
    expect(screen.queryByText('jobs@acme.com')).not.toBeInTheDocument();
  });
});

describe('TeamContactInfoEdit jobReferEmail (LAB-3816)', () => {
  it('gives the field to a lead, and not to a Team Admin', () => {
    useCurrentUserStore.setState({ currentUser: lead });
    const { unmount } = render(<TeamContactInfoEdit team={team} toggleIsEditMode={jest.fn()} />);
    expect(screen.getByDisplayValue('jobs@acme.com')).toBeInTheDocument();
    unmount();

    useCurrentUserStore.setState({ currentUser: { uid: 'u3', leadingTeams: [], adminTeams: ['team-1'] } });
    render(<TeamContactInfoEdit team={team} toggleIsEditMode={jest.fn()} />);
    expect(screen.getByDisplayValue('hello@acme.com')).toBeInTheDocument();
    expect(screen.queryByDisplayValue('jobs@acme.com')).not.toBeInTheDocument();
  });
});
