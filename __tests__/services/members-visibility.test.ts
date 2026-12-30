jest.mock('@/utils/feature-flags', () => ({
  USE_ACCESS_CONTROL_V2: true,
}));

jest.mock('@/utils/fetch-wrapper', () => ({
  customFetch: jest.fn(),
}));

jest.mock('@/utils/common.utils', () => ({
  ...jest.requireActual('@/utils/common.utils'),
  getHeader: jest.fn(() => ({})),
}));

import { customFetch } from '@/utils/fetch-wrapper';
import { getMember } from '@/services/members.service';

describe('getMember visibility compatibility', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.DIRECTORY_API_URL = 'https://api.example.test';
    global.fetch = jest.fn();
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it('treats a profile with isDirectoryVisible=true and stripped RBAC fields as visible', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({
        uid: 'member-2',
        name: 'Alice',
        isDirectoryVisible: true,
        teamMemberRoles: [],
        skills: [],
      }),
    });

    const res = await getMember('member-2', {}, false, null, false, false);

    expect(res.error).toBeUndefined();
    expect(res.data?.formattedData?.id).toBe('member-2');
    expect(res.data?.formattedData?.name).toBe('Alice');
  });

  it('returns 404 when neither isDirectoryVisible nor RBAC approval is present for a non-self viewer', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({
        uid: 'member-3',
        name: 'Pending User',
        memberState: 'PENDING',
        effectivePermissions: [],
        teamMemberRoles: [],
        skills: [],
      }),
    });

    const res = await getMember('member-3', {}, false, null, false, false);

    expect(res.error).toEqual({ status: 404, statusText: 'Member not found' });
    expect(customFetch).not.toHaveBeenCalled();
  });
});

describe('getMember closed teams', () => {
  const base = {
    uid: 'member-2',
    name: 'Alice',
    isDirectoryVisible: true,
    teamMemberRoles: [{ role: 'Dev', mainTeam: true, team: { uid: 't1', name: 'Open' } }],
    skills: [],
  };

  const load = async (extra: object) => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ ...base, ...extra }) });
    return (await getMember('member-2', {}, true, null, false, true)).data?.formattedData;
  };

  it('keeps closed teams apart from teams', async () => {
    const member = await load({
      inactiveTeamMemberRoles: [{ teamUid: 't2', role: null, team: { uid: 't2', name: 'Closed', logo: null } }],
    });

    expect(member?.teams.map((team: { id: string }) => team.id)).toEqual(['t1']);
    expect(member?.inactiveTeams).toEqual([{ id: 't2', name: 'Closed', role: '', logo: '' }]);
  });

  it('gives an empty list when the API sends no closed teams', async () => {
    expect((await load({}))?.inactiveTeams).toEqual([]);
  });
});
