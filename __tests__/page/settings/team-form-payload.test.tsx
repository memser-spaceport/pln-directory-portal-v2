/** LAB-3818: what Settings > Manage Teams and the form that adds a team send, with the real fields of both forms. */
import '@testing-library/jest-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';

const mockUpdateTeam = jest.fn();
const mockCreateRequest = jest.fn();
// `team.utils` imports it, and jsdom has no `Request`.
jest.mock('next/server', () => ({ NextResponse: {} }));
jest.mock('js-cookie', () => ({ __esModule: true, default: { get: () => '"token"' } }));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: jest.fn(), push: jest.fn(), replace: jest.fn() }),
  usePathname: () => '/settings/teams',
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock('@/services/teams.service', () => ({ updateTeam: (...args: unknown[]) => mockUpdateTeam(...args) }));
jest.mock('@/services/members.service', () => ({
  getMemberRolesForTeam: jest.fn(),
  manageTeamMembersQuery: jest.fn(),
}));
jest.mock('@/services/registration.service', () => ({
  getTeamsFormOptions: async () => ({ isError: true }),
  saveRegistrationImage: jest.fn(),
}));
jest.mock('@/services/participants-request.service', () => ({
  createParticipantRequest: (...args: unknown[]) => mockCreateRequest(...args),
  validatePariticipantsEmail: async () => ({ isValid: true }),
}));
jest.mock('@/services/teams/hooks/useTeamsFormOptions', () => ({ useTeamsFormOptions: () => ({ data: undefined }) }));
jest.mock('@/hooks/createTeam/useGetTeamsFormOptions', () => ({ useGetTeamsFormOptions: () => undefined }));
jest.mock('@/hooks/useStepsIndicator', () => ({
  __esModule: true,
  default: ({ steps }: { steps: string[] }) => ({
    currentStep: steps[2],
    goToNextStep: jest.fn(),
    goToPreviousStep: jest.fn(),
    setCurrentStep: jest.fn(),
  }),
}));
jest.mock('@/schema/team-forms', () => {
  const schema = { safeParse: () => ({ success: true }) };
  return { basicInfoSchema: schema, projectDetailsSchema: schema, socialSchema: schema };
});
jest.mock('@/components/core/ToastContainer', () => ({
  toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() },
}));
jest.mock('@/components/ui/RichTextEditor/RichTextEditor', () => ({ __esModule: true, default: () => null }));
jest.mock('@/components/page/team-form-info/team-projects-info', () => ({ __esModule: true, default: () => null }));
jest.mock('@/components/page/settings/teams-member-info', () => ({ __esModule: true, default: () => null }));
jest.mock('@/components/core/register/register-actions', () => ({
  __esModule: true,
  default: (): ReactNode => <button type="submit">Submit</button>,
}));

import ManageTeamsSettings from '@/components/page/settings/manage-teams';
import TeamRegisterForm from '@/components/page/team-form-info/team-register-form';
import { useCurrentUserStore } from '@/services/auth/store';
import type { IUserInfo } from '@/types/shared.types';

HTMLDialogElement.prototype.showModal = jest.fn();
HTMLDialogElement.prototype.close = jest.fn();
global.structuredClone = global.structuredClone ?? (<T,>(value: T): T => JSON.parse(JSON.stringify(value)));

const LEAD = { uid: 'u1', leadingTeams: ['t1'] } as IUserInfo;
const ADMIN = {
  uid: 'u2',
  leadingTeams: [],
  rbac: { effectivePermissions: [{ code: 'directory.admin.full' }] },
} as unknown as IUserInfo;
const VIEWERS = { lead: LEAD, 'Directory Admin': ADMIN };

const FRIEND = 'Is your organization, company, or team friends of PL?';
const field = (name: string) => document.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
const type = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });

const openManageTeams = (viewer: IUserInfo) => {
  useCurrentUserStore.setState({ currentUser: viewer });
  render(
    <ManageTeamsSettings
      teams={[{ id: 't1', name: 'Northfield' }]}
      selectedTeam={{ uid: 't1', name: 'Northfield', plnFriend: true, jobReferEmail: 'jobs@northfield.test' }}
      membersDetail={[]}
      allMembers={[]}
      userInfo={viewer}
    />,
  );
};
const saveTeam = async () => {
  fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
  await waitFor(() => expect(mockUpdateTeam).toHaveBeenCalledTimes(1));
  return mockUpdateTeam.mock.calls[0][0].newData;
};

const openAddTeam = (viewer: IUserInfo) => {
  useCurrentUserStore.setState({ currentUser: viewer });
  render(<TeamRegisterForm onSuccess={jest.fn()} userInfo={viewer} />);
};
const addTeam = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
  await waitFor(() => expect(mockCreateRequest).toHaveBeenCalledTimes(1));
  return mockCreateRequest.mock.calls[0][0].newData;
};

beforeEach(() => {
  jest.clearAllMocks();
  mockUpdateTeam.mockResolvedValue({ isError: true, status: 500 });
  mockCreateRequest.mockResolvedValue({ ok: true, json: async () => ({}) });
});

describe('Settings > Manage Teams', () => {
  it('sends the job referral address only when it was changed', async () => {
    openManageTeams(LEAD);
    expect(field('jobReferEmail')).toHaveValue('jobs@northfield.test');
    type('website', 'northfield.test');
    const newData = await saveTeam();

    expect(newData.website).toBe('northfield.test');
    expect(newData).not.toHaveProperty('jobReferEmail');
    expect(newData).not.toHaveProperty('jobReferCcEmails');
  });

  it.each(['talent@northfield.test', ''])('sends the changed address "%s"', async (address) => {
    openManageTeams(LEAD);
    type('jobReferEmail', address);
    expect((await saveTeam()).jobReferEmail).toBe(address);
  });

  it('has no Friend of PL for a lead, in the form or in the save', async () => {
    openManageTeams(LEAD);
    expect(screen.queryByText(FRIEND)).not.toBeInTheDocument();
    type('website', 'northfield.test');
    expect(await saveTeam()).not.toHaveProperty('plnFriend');
  });

  it('keeps Friend of PL for a Directory Admin, unchanged and changed', async () => {
    openManageTeams(ADMIN);
    expect(screen.getByText(FRIEND)).toBeInTheDocument();
    type('website', 'northfield.test');
    expect((await saveTeam()).plnFriend).toBe(true);

    mockUpdateTeam.mockClear();
    fireEvent.click(document.getElementById('pl-friend')!);
    expect((await saveTeam()).plnFriend).toBe(false);
  });
});

describe('The form that adds a team', () => {
  it.each(Object.keys(VIEWERS) as (keyof typeof VIEWERS)[])('for a %s', async (viewer) => {
    openAddTeam(VIEWERS[viewer]);
    const isAdmin = viewer === 'Directory Admin';
    expect(!!screen.queryByText(FRIEND)).toBe(isAdmin);
    if (isAdmin) fireEvent.click(document.getElementById('pl-friend')!);
    type('website', 'northfield.test');
    const newData = await addTeam();

    expect(newData.website).toBe('northfield.test');
    expect(newData.plnFriend).toBe(isAdmin ? true : undefined);
    expect('plnFriend' in newData).toBe(isAdmin);
    expect(newData).not.toHaveProperty('jobReferEmail');
  });

  it('sends the address that was typed', async () => {
    openAddTeam(LEAD);
    type('jobReferEmail', 'jobs@northfield.test');
    expect((await addTeam()).jobReferEmail).toBe('jobs@northfield.test');
  });
});
