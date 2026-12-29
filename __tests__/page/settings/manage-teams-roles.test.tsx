/** LAB-3816: the role of a member in Settings > Manage Teams: what a save sends, and a save the API refuses. */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const mockParams = new URLSearchParams('tab=members');
const mockRouter = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
const mockUpdateTeam = jest.fn();
const mockReadMembers = jest.fn();
// `team.utils` imports it, and jsdom has no `Request`.
jest.mock('next/server', () => ({ NextResponse: {} }));
jest.mock('js-cookie', () => ({ __esModule: true, default: { get: () => '"token"' } }));
jest.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
  usePathname: () => '/settings/teams',
  useSearchParams: () => mockParams,
}));
jest.mock('@/services/teams.service', () => ({ updateTeam: (...args: unknown[]) => mockUpdateTeam(...args) }));
jest.mock('@/services/members.service', () => ({
  getMemberRolesForTeam: (...args: unknown[]) => mockReadMembers(...args),
  manageTeamMembersQuery: () => ({}),
}));
jest.mock('@/services/registration.service', () => ({
  getTeamsFormOptions: async () => ({ isError: true }),
  saveRegistrationImage: jest.fn(),
}));
jest.mock('@/services/participants-request.service', () => ({ validatePariticipantsEmail: jest.fn() }));
jest.mock('@/schema/team-forms', () => {
  const schema = { safeParse: () => ({ success: true }) };
  return { basicInfoSchema: schema, projectDetailsSchema: schema, socialSchema: schema };
});
jest.mock('@/components/core/ToastContainer', () => ({
  toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() },
}));
jest.mock('@/components/page/team-form-info/team-basic-info', () => ({
  __esModule: true,
  default: () => (
    <>
      <input name="name" defaultValue="Northfield" />
      <input name="teamProfile" type="file" />
    </>
  ),
}));
jest.mock('@/components/page/team-form-info/team-projects-info', () => ({ __esModule: true, default: () => null }));
jest.mock('@/components/page/team-form-info/team-social-info', () => ({ __esModule: true, default: () => null }));

import ManageTeamsSettings from '@/components/page/settings/manage-teams';
import { toast } from '@/components/core/ToastContainer';

// jsdom has no structuredClone. The members here are plain data.
// Nor the dialog methods.
HTMLDialogElement.prototype.showModal = function showModal() {
  this.open = true;
};
HTMLDialogElement.prototype.close = function close() {
  this.open = false;
};
global.structuredClone = global.structuredClone ?? (<T,>(value: T): T => JSON.parse(JSON.stringify(value)));

const member = (id: string, marks: object) => ({
  id,
  name: id,
  isVerified: true,
  teams: { teamUid: 't1', memberUid: id, teamTitle: 'Northfield', role: 'Engineer', mainTeam: false, ...marks },
});
const MEMBERS = [
  member('lena', { teamLead: true, teamAdmin: false }),
  member('adam', { teamLead: false, teamAdmin: true }),
  member('mia', { teamLead: false, teamAdmin: false }),
];

const renderPage = () =>
  render(
    <ManageTeamsSettings
      teams={[{ id: 't1', name: 'Northfield' }]}
      selectedTeam={{ uid: 't1', name: 'Northfield' }}
      membersDetail={MEMBERS}
      allMembers={[{ uid: 'nora', name: 'nora', isVerified: true }]}
      userInfo={{ uid: 'lena' }}
    />,
  );
const roleOf = (name: string) => screen.getByRole('combobox', { name: `Team role of ${name}` });
const shownRole = (name: string) => document.querySelector(`#team-role-${name}`)!.closest('[class*="field"]')!;
const choose = async (name: string, label: string) => {
  await act(async () => undefined);
  fireEvent.keyDown(roleOf(name), { key: 'ArrowDown' });
  await userEvent.click(screen.getByText(label, { selector: '[title]' }));
};
const save = async () => {
  await userEvent.click(screen.getByRole('button', { name: /save changes/i }));
  await waitFor(() => expect(mockUpdateTeam).toHaveBeenCalledTimes(1));
};
const sentRow = (memberUid: string) =>
  mockUpdateTeam.mock.calls[0][0].newData.teamMemberRoles.find(
    (row: { memberUid: string }) => row.memberUid === memberUid,
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockUpdateTeam.mockResolvedValue({ isError: true, status: 500 });
});

describe('Manage Teams roles', () => {
  it('sends the chosen role on the changed row only', async () => {
    renderPage();
    await choose('mia', 'Team Admin');
    await save();

    expect(sentRow('mia')).toMatchObject({ teamLead: false, teamAdmin: true, status: 'Update' });
    expect(sentRow('adam').status).toBeUndefined();
  });

  describe('a person added in the dialog', () => {
    const addNora = async () => {
      renderPage();
      await userEvent.click(screen.getByRole('button', { name: 'Add Member' }));
      await userEvent.click(within(screen.getByText('Add Members').closest('dialog')!).getByRole('checkbox'));
      await userEvent.click(screen.getByRole('button', { name: 'Next' }));
      await choose('nora', 'Team Admin');
      await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    };

    it('is sent as new, with the role chosen there', async () => {
      await addNora();
      await save();

      expect(sentRow('nora')).toMatchObject({ teamLead: false, teamAdmin: true, status: 'Add' });
    });

    it('stays new when the role is changed in the list', async () => {
      await addNora();
      await choose('nora', 'Team Lead');
      await save();

      expect(sentRow('nora')).toMatchObject({ teamLead: true, status: 'Add' });
    });
  });

  it('after a 409 shows the reason and the members as they are now, and keeps the unsaved change', async () => {
    mockUpdateTeam.mockResolvedValue({ isError: true, status: 409, message: 'The members have changed' });
    mockReadMembers.mockResolvedValue({
      data: { formattedData: [MEMBERS[0], MEMBERS[2], member('noah', { teamLead: false, teamAdmin: true })] },
    });
    renderPage();
    await choose('mia', 'Team Lead');
    await save();

    expect(await screen.findByRole('combobox', { name: 'Team role of noah' })).toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledWith('The members have changed');
    expect(screen.queryByRole('combobox', { name: 'Team role of adam' })).not.toBeInTheDocument();
    expect(within(shownRole('mia') as HTMLElement).getByText('Team Lead')).toBeInTheDocument();

    /* Undo of a removal goes back to the role that was read again. */
    await choose('noah', 'Member');
    await userEvent.click(screen.getAllByRole('button', { name: /remove/i })[2]);
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(within(shownRole('noah') as HTMLElement).getByText('Team Admin')).toBeInTheDocument();
  });
});
