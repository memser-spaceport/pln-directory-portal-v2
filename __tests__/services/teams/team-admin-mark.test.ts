/** LAB-3816: the `teamAdmin` mark on its way from the API to the pages, and the reason of a refused save. */
jest.mock('next/server', () => ({ NextResponse: {} }));

import { getMemberInfo, getMemberRolesForTeam, getMembers, manageTeamMembersQuery } from '@/services/members.service';
import { updateTeam } from '@/services/teams.service';

const answer = (body: unknown, init: { ok?: boolean; status?: number } = {}) => {
  global.fetch = jest.fn(async () => ({ ok: true, status: 200, json: async () => body, ...init })) as never;
};
const row = (marks: object) => ({
  role: 'Engineer',
  teamLead: false,
  team: { uid: 't1', name: 'Northfield' },
  ...marks,
});
const apiMember = (marks: object) => ({
  uid: 'm1',
  name: 'Mia',
  teamMemberRoles: [row(marks)],
  projectContributions: [],
  skills: [],
});

describe('teamAdmin mark', () => {
  it.each([
    ['true', { teamAdmin: true }, true],
    ['false', { teamAdmin: false }, false],
    ['absent, from a backend without it', {}, undefined],
  ])('keeps %s apart in the three reads that carry it', async (_, marks, expected) => {
    answer({ members: [apiMember(marks)] });
    const list = await getMembers({} as never, 't1', 0, 10, true);
    expect(list.data?.formattedData[0].teams[0].teamAdmin).toBe(expected);

    const settings = await getMemberRolesForTeam(manageTeamMembersQuery('t1'), 't1');
    expect(settings.data?.formattedData[0].teams.teamAdmin).toBe(expected);

    answer(apiMember(marks));
    const info = (await getMemberInfo('m1', 'token')) as { data: { teamMemberRoles: { teamAdmin?: boolean }[] } };
    expect(info.data.teamMemberRoles[0].teamAdmin).toBe(expected);
  });

  it('asks the settings list for the mark', () => {
    expect(manageTeamMembersQuery('t1').select).toContain('teamMemberRoles.teamAdmin');
  });
});

describe('updateTeam', () => {
  it('returns the reason the API gave', async () => {
    answer({ message: 'The members have changed' }, { ok: false, status: 409 });

    expect(await updateTeam({}, 'token', 't1')).toMatchObject({
      isError: true,
      status: 409,
      message: 'The members have changed',
    });
  });
});
