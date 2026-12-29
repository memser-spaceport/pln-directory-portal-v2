import { fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';

import { ContributionsList } from '@/components/page/member-details/ContributionsDetails/components/ContributionsList';
import { TeamsList } from '@/components/page/member-details/TeamsDetails/components/TeamsList';
import type { IMember } from '@/types/members.types';
import type { IUserInfo } from '@/types/shared.types';

const userInfo = {} as IUserInfo;
const row = (name: string) => within(screen.getByText(name).closest('li') as HTMLElement);

describe('TeamsList with inactive teams', () => {
  const inactiveTeams = [{ id: 't2', name: 'Closed Team', role: 'CTO', logo: '' }];
  const teams = [{ id: 't1', name: 'Open Team', role: 'Dev', mainTeam: true }];

  const renderTeams = (member: object, isEditable = false) =>
    render(<TeamsList member={member as IMember} userInfo={userInfo} isEditable={isEditable} onEdit={jest.fn()} />);

  it('shows an inactive team last, with a badge and nothing to open or edit', () => {
    renderTeams({ teams, inactiveTeams }, true);

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Open TeamDevPrimary Team',
      'Closed TeamCTOInactive',
    ]);
    expect(row('Open Team').getByRole('link')).toHaveAttribute('href', '/teams/t1');
    expect(row('Open Team').getByRole('button')).toBeInTheDocument();
    expect(row('Closed Team').queryByRole('link')).not.toBeInTheDocument();
    expect(row('Closed Team').queryByRole('button')).not.toBeInTheDocument();
  });

  it('is not empty for a member with only inactive teams', () => {
    renderTeams({ teams: [], inactiveTeams });
    expect(screen.getByText('Closed Team')).toBeInTheDocument();
    expect(screen.queryByText('Not provided')).not.toBeInTheDocument();
  });

  it('is empty for a member with no teams', () => {
    renderTeams({ teams: [] });
    expect(screen.getByText('Not provided')).toBeInTheDocument();
  });
});

describe('ContributionsList with inactive projects', () => {
  const contribution = (uid: string, name: string, project: object = {}) => ({
    uid,
    projectUid: `project-${uid}`,
    role: 'Dev',
    startDate: '2024-01-01',
    endDate: null,
    project: { name, isDeleted: false, ...project },
  });
  const member = {
    projectContributions: [
      contribution('c1', 'Open Project', { status: 'ACTIVE' }),
      contribution('c2', 'Closed Project', { status: 'INACTIVE' }),
      contribution('c3', 'Deleted Project', { status: 'INACTIVE', isDeleted: true }),
    ],
  } as unknown as IMember;

  it('shows an inactive project with a badge and no link, and hides a deleted one', () => {
    render(
      <ContributionsList member={member} userInfo={userInfo} isEditable={false} onAdd={jest.fn()} onEdit={jest.fn()} />,
    );

    expect(row('Open Project').getByRole('link')).toHaveAttribute('href', '/projects/project-c1');
    expect(row('Open Project').queryByText('Inactive')).not.toBeInTheDocument();
    expect(row('Closed Project').getByText('Inactive')).toBeInTheDocument();
    expect(row('Closed Project').queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByText('Deleted Project')).not.toBeInTheDocument();
  });

  it('keeps the edit button of an inactive project', () => {
    const onEdit = jest.fn();
    render(<ContributionsList member={member} userInfo={userInfo} isEditable onAdd={jest.fn()} onEdit={onEdit} />);

    fireEvent.click(row('Closed Project').getByRole('button'));
    expect(onEdit).toHaveBeenCalledWith(expect.objectContaining({ uid: 'c2' }));
  });
});
