import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';

import { TeamProjects } from '@/components/page/team-details/TeamProjects';
import { TeamMembersView } from '@/components/page/team-details/TeamMembers/components/TeamMembersView/TeamMembersView';
import { useCurrentUserStore } from '@/services/auth/store';
import type { IMember } from '@/types/members.types';
import type { IUserInfo } from '@/types/shared.types';
import type { IFormatedTeamProject, ITeam } from '@/types/teams.types';

/* LAB-3609: what a signed-out visitor, and so Googlebot, gets on a team page. No empty Projects section, and each
   member in the HTML once. jsdom renders a closed <dialog>'s children, as the server HTML does. */

jest.mock('@/analytics/teams.analytics', () => ({
  useTeamAnalytics: () => new Proxy({}, { get: () => jest.fn() }),
}));
jest.mock(
  '@/components/page/team-details/TeamMembers/components/TeamMembersView/components/TeamMembersViewCard',
  () => ({
    TeamMembersViewCard: ({ member }: { member: IMember }) => <a href={`/members/${member.id}`}>{member.name}</a>,
  }),
);
jest.mock('@/components/page/team-details/TeamProjects/components/TeamProjectsView/components/TeamProjectCard', () => ({
  TeamProjectCard: ({ project }: { project: IFormatedTeamProject }) => <div>{project.name}</div>,
}));

const team = { id: 't1', name: 'Northfield' } as ITeam;
const lead = { uid: 'u1', leadingTeams: ['t1'] } as IUserInfo;
const member = { uid: 'u2', leadingTeams: [] } as unknown as IUserInfo;
const projects = [{ uid: 'p1', name: 'Atlas' }] as IFormatedTeamProject[];

describe('TeamProjects for a signed-out visitor', () => {
  beforeEach(() => useCurrentUserStore.setState({ currentUser: null }));

  it('renders nothing when the team has no projects', () => {
    const { container } = render(
      <TeamProjects team={team} projects={[]} isLoggedIn={false} hasProjectsEditAccess={false} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('keeps the section when the team has projects', () => {
    render(<TeamProjects team={team} projects={projects} isLoggedIn={false} hasProjectsEditAccess={false} />);

    expect(screen.getAllByText(/^Projects \(1\)$/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Atlas').length).toBeGreaterThan(0);
  });
});

describe('TeamProjects for a signed-in viewer, as before', () => {
  it.each([
    ['member', member],
    ['lead', lead],
  ])('shows a %s the empty section with its prompt', (_, viewer) => {
    useCurrentUserStore.setState({ currentUser: viewer });

    render(<TeamProjects team={team} projects={[]} isLoggedIn hasProjectsEditAccess={false} />);

    expect(screen.getByText('Projects')).toBeInTheDocument();
    expect(screen.getByText('Add projects associated with this team.')).toBeInTheDocument();
  });

  it('gives a lead Add New on an empty section', () => {
    useCurrentUserStore.setState({ currentUser: lead });

    render(<TeamProjects team={team} projects={[]} isLoggedIn hasProjectsEditAccess />);

    expect(screen.getByRole('button', { name: /Add New/ })).toBeInTheDocument();
  });
});

describe('TeamMembersView member list', () => {
  const members = ['A', 'B', 'C', 'D', 'E'].map((name, i) => ({ id: `m${i + 1}`, name })) as IMember[];

  beforeAll(() => {
    HTMLDialogElement.prototype.showModal = jest.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    HTMLDialogElement.prototype.close = jest.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    });
  });

  const renderView = () =>
    render(
      <TeamMembersView
        team={team}
        members={members}
        userInfo={null}
        toggleIsEditMode={jest.fn()}
        onEditMember={jest.fn()}
      />,
    );

  const linkCount = (container: HTMLElement, uid: string) =>
    container.querySelectorAll(`a[href="/members/${uid}"]`).length;

  it('has each member once before the full list is opened', () => {
    const { container } = renderView();

    members.forEach((m) => expect(linkCount(container, m.id)).toBe(1));
    expect(screen.getAllByText(/^Members \(5\)$/)).toHaveLength(1);
    expect(screen.queryByPlaceholderText('Search')).not.toBeInTheDocument();
  });

  it('shows every member, the title and the search once the full list opens', () => {
    const { container } = renderView();

    fireEvent.click(screen.getByText('Show All Members'));

    const dialog = container.querySelector('dialog') as HTMLElement;
    expect(dialog).toHaveAttribute('open');
    members.forEach((m) => expect(within(dialog).getByText(m.name)).toBeInTheDocument());
    expect(within(dialog).getByRole('heading', { name: 'Members (5)' })).toBeInTheDocument();
    expect(within(dialog).getByPlaceholderText('Search')).toBeInTheDocument();
  });
});
