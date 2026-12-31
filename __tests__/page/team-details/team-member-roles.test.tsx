/** LAB-3816: the role of a member in the edit and add forms of the team page, and what a save sends. */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const updateTeam = jest.fn();
jest.mock('js-cookie', () => ({ __esModule: true, default: { get: () => '"token"' }, get: () => '"token"' }));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: jest.fn(), push: jest.fn() }),
  usePathname: () => '/teams/t1',
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock('@/services/teams.service', () => ({ updateTeam: (...args: unknown[]) => updateTeam(...args) }));
jest.mock('@/app/actions/teams.actions', () => ({ revalidateTeamDetail: jest.fn() }));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('@/services/members/hooks/useAllMembers', () => ({
  useAllMembers: () => ({ data: { data: [{ uid: 'new-1', name: 'Nora New' }] } }),
}));
jest.mock('@/components/page/team-details/TeamMembers/components/TeamMembersAdd/components/MemberMultiSelect', () => ({
  MemberMultiSelect: ({ onChange }: { onChange?: (value: unknown) => void }) => (
    <button type="button" onClick={() => onChange?.([{ value: 'new-1', label: 'Nora New' }])}>
      pick Nora
    </button>
  ),
}));

import { TeamMembers } from '@/components/page/team-details/TeamMembers';
import { TeamMembersAdd } from '@/components/page/team-details/TeamMembers/components/TeamMembersAdd/TeamMembersAdd';
import { TeamMembersEditMember } from '@/components/page/team-details/TeamMembers/components/TeamMembersEditMember/TeamMembersEditMember';
import { useCurrentUserStore } from '@/services/auth/store';
import type { IMember } from '@/types/members.types';
import type { ITeam } from '@/types/teams.types';

const team = { id: 't1', name: 'Northfield' } as ITeam;
const member = (id: string, marks: object) =>
  ({ id, name: id, skills: [], teams: [{ id: 't1', role: 'Engineer', ...marks }] }) as unknown as IMember;
const LEAD_ROW = member('lena', { teamLead: true, teamAdmin: false });
const ADMIN_ROW = member('adam', { teamLead: false, teamAdmin: true });
const MEMBER_ROW = member('mia', { teamLead: false, teamAdmin: false });

const signedInAs = (teams: object) =>
  useCurrentUserStore.setState({ currentUser: { uid: 'viewer', leadingTeams: [], ...teams } });
const sentRow = (memberUid: string) =>
  updateTeam.mock.calls[0][0].newData.teamMemberRoles.find((row: { memberUid: string }) => row.memberUid === memberUid);

const openRoles = async () => {
  /* The form settles once after mount, and that render replaces the options. */
  await act(async () => undefined);
  fireEvent.keyDown(screen.getByRole('combobox', { name: /Team role/ }), { key: 'ArrowDown' });
};
const choose = async (label: string) => {
  await openRoles();
  await userEvent.click(screen.getByText(label, { selector: '[title]' }));
};
const save = async () => {
  await userEvent.click(screen.getAllByRole('button', { name: /save/i })[0]);
  await waitFor(() => expect(updateTeam).toHaveBeenCalledTimes(1));
};

const renderEdit = (edited: IMember, members = [LEAD_ROW, ADMIN_ROW, MEMBER_ROW]) =>
  render(<TeamMembersEditMember member={edited} members={members} team={team} onClose={jest.fn()} />);

beforeEach(() => {
  updateTeam.mockReset();
  updateTeam.mockResolvedValue({ data: {} });
  signedInAs({ leadingTeams: ['t1'] });
});

describe('edit member', () => {
  it('offers a lead the three roles with a description, and sends the chosen one on that row only', async () => {
    renderEdit(MEMBER_ROW);
    await openRoles();
    expect(screen.getByText("Is listed on the team. Can't edit it.")).toBeInTheDocument();
    expect(screen.getByText('Leads the team. Also sees applicants and candidates.')).toBeInTheDocument();
    await userEvent.click(
      screen.getByText('Edits the team page, members, events and jobs, and approves edit requests.'),
    );
    await save();

    expect(sentRow('mia')).toMatchObject({ teamLead: false, teamAdmin: true, status: 'Update' });
    expect(sentRow('adam')).not.toHaveProperty('teamAdmin');
    expect(sentRow('adam')).not.toHaveProperty('status');
  });

  it('clears the Team Admin mark when a Team Admin becomes a member', async () => {
    renderEdit(ADMIN_ROW);
    await choose('Member');
    await save();

    expect(sentRow('adam')).toMatchObject({ teamLead: false, teamAdmin: false });
  });

  it('with a backend that has no Team Admin, offers two roles and sends no teamAdmin', async () => {
    const old = member('mia', { teamLead: false });
    renderEdit(old, [old]);
    await openRoles();
    expect(screen.queryByText('Team Admin')).not.toBeInTheDocument();
    await userEvent.click(screen.getByText('Team Lead'));
    await save();

    expect(sentRow('mia')).toMatchObject({ teamLead: true });
    expect(sentRow('mia')).not.toHaveProperty('teamAdmin');
  });

  it('sends a removed member as Delete', async () => {
    renderEdit(MEMBER_ROW);
    await userEvent.click(screen.getByRole('button', { name: 'Remove Team Member' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(updateTeam).toHaveBeenCalledTimes(1));

    expect(sentRow('mia').status).toBe('Delete');
    expect(sentRow('adam').status).toBeUndefined();
  });

  it('keeps the default job title and the name of the lead flag, which only the page rows leave out', () => {
    renderEdit({ ...member('lena', { teamLead: true, role: 'Contributor' }), teamLead: true } as IMember);
    expect(screen.getByText('Contributor')).toBeInTheDocument();
    expect(screen.getByAltText('Is team lead')).toBeInTheDocument();
  });

  it('lets a Team Admin make a member a Team Admin, and offers no Team Lead', async () => {
    signedInAs({ adminTeams: ['t1'] });
    renderEdit(MEMBER_ROW);
    expect(screen.getByText('Only a team lead or a directory admin can make a Team Lead.')).toBeInTheDocument();
    await openRoles();
    expect(screen.queryByText('Team Lead')).not.toBeInTheDocument();
    await userEvent.click(screen.getByText('Team Admin', { selector: '[title]' }));
    await save();

    expect(sentRow('mia')).toMatchObject({ teamLead: false, teamAdmin: true, status: 'Update' });
    expect(sentRow('lena')).not.toHaveProperty('status');
    expect(sentRow('adam')).not.toHaveProperty('status');
  });

  it('is locked for a viewer who is not on this team', () => {
    signedInAs({ adminTeams: ['t2'] });
    const { container } = renderEdit(MEMBER_ROW);
    expect(container.querySelector('#team-role')).toBeDisabled();
  });

  it('locks and says who can change roles when the Team Admin role is taken away while the form is open', () => {
    signedInAs({ adminTeams: ['t1'] });
    const { container } = renderEdit(MEMBER_ROW);
    act(() => signedInAs({ adminTeams: [] }));

    expect(container.querySelector('#team-role')).toBeDisabled();
    expect(screen.getByText('Only a team lead or a directory admin can change roles.')).toBeInTheDocument();
    expect(screen.queryByText(/can make a Team Lead/)).not.toBeInTheDocument();
  });
});

describe('the edit form after the members loaded again (a 409 on save)', () => {
  const MIA_ADMIN = member('mia', { teamLead: false, teamAdmin: true });
  const reload = async (viewer: object, reloaded: IMember[]) => {
    signedInAs(viewer);
    const { rerender } = render(<TeamMembers isLoggedIn team={team} members={[LEAD_ROW, MEMBER_ROW]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Edit mia' }));
    expect(screen.getByText('Edit Team Member')).toBeInTheDocument();
    const show = (list: IMember[]) => rerender(<TeamMembers isLoggedIn team={team} members={list} />);
    show(reloaded);
    return show;
  };

  it.each([
    [
      'closes for a Team Admin when the member is a Team Admin now',
      { adminTeams: ['t1'] },
      [LEAD_ROW, MIA_ADMIN],
      false,
    ],
    ['stays for a lead, who may edit a Team Admin', { leadingTeams: ['t1'] }, [LEAD_ROW, MIA_ADMIN], true],
    ['closes when the member left', { leadingTeams: ['t1'] }, [LEAD_ROW], false],
  ])('%s', async (_title, viewer, reloaded, open) => {
    await reload(viewer, reloaded);
    expect(!!screen.queryByText('Edit Team Member')).toBe(open);
  });

  it('does not open again by itself when the viewer then loses the role', async () => {
    await reload({ adminTeams: ['t1'] }, [LEAD_ROW, MIA_ADMIN]);
    act(() => signedInAs({ adminTeams: [] }));
    expect(screen.queryByText('Edit Team Member')).not.toBeInTheDocument();
  });

  it('does not open again by itself when the member is back on the team', async () => {
    const show = await reload({ leadingTeams: ['t1'] }, [LEAD_ROW]);
    show([LEAD_ROW, MEMBER_ROW]);
    expect(screen.queryByText('Edit Team Member')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Edit mia' }));
    expect(screen.getByText('Edit Team Member')).toBeInTheDocument();
  });

  it('stays, locked, when the viewer lost the role', async () => {
    await reload({ adminTeams: ['t1'] }, [LEAD_ROW, MEMBER_ROW]);
    act(() => signedInAs({ adminTeams: [] }));
    expect(screen.getByText('Only a team lead or a directory admin can change roles.')).toBeInTheDocument();
  });
});

describe('add member', () => {
  const renderAdd = async () => {
    render(<TeamMembersAdd members={[LEAD_ROW, ADMIN_ROW]} team={team} toggleIsEditMode={jest.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'pick Nora' }));
  };

  it('adds a person with the role a lead chose', async () => {
    await renderAdd();
    await choose('Team Admin');
    await save();

    expect(sentRow('new-1')).toMatchObject({ teamLead: false, teamAdmin: true, status: 'Add' });
  });

  it('lets a Team Admin add a person as a Team Admin, and offers no Team Lead', async () => {
    signedInAs({ adminTeams: ['t1'] });
    await renderAdd();
    await openRoles();
    expect(screen.queryByText('Team Lead')).not.toBeInTheDocument();
    await userEvent.click(screen.getByText('Team Admin', { selector: '[title]' }));
    await save();

    expect(sentRow('new-1')).toMatchObject({ teamLead: false, teamAdmin: true, status: 'Add' });
  });

  it('adds a person as a member when a Team Admin chose nothing', async () => {
    signedInAs({ adminTeams: ['t1'] });
    await renderAdd();
    await save();

    expect(sentRow('new-1')).toMatchObject({ teamLead: false, status: 'Add' });
    expect(sentRow('new-1')).not.toHaveProperty('teamAdmin');
  });
});
