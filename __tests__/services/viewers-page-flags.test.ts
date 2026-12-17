/**
 * The viewers pages are on unless the build-time flag is "false" (LAB-3545). The flags are read once when the module
 * loads, so each case loads it fresh.
 */
const load = (name: string, value: string | undefined) => {
  const saved = process.env[name];
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
  let mod: Record<string, boolean> = {};
  jest.isolateModules(() => {
    mod = name.includes('MEMBER') ? require('@/services/members/constants') : require('@/services/teams/constants');
  });
  if (saved === undefined) delete process.env[name];
  else process.env[name] = saved;
  return mod;
};

describe('viewers page flags', () => {
  it.each([undefined, '', 'true'])('member viewers page is on when NEXT_PUBLIC_SHOW_MEMBER_VIEWERS is %p', (value) => {
    expect(load('NEXT_PUBLIC_SHOW_MEMBER_VIEWERS', value).SHOW_MEMBER_VIEWERS).toBe(true);
  });

  it('member viewers page is off when NEXT_PUBLIC_SHOW_MEMBER_VIEWERS is "false"', () => {
    expect(load('NEXT_PUBLIC_SHOW_MEMBER_VIEWERS', 'false').SHOW_MEMBER_VIEWERS).toBe(false);
  });

  it.each([undefined, '', 'true'])('team viewers page is on when NEXT_PUBLIC_SHOW_TEAM_VIEWERS is %p', (value) => {
    expect(load('NEXT_PUBLIC_SHOW_TEAM_VIEWERS', value).SHOW_TEAM_VIEWERS).toBe(true);
  });

  it('team viewers page is off when NEXT_PUBLIC_SHOW_TEAM_VIEWERS is "false"', () => {
    expect(load('NEXT_PUBLIC_SHOW_TEAM_VIEWERS', 'false').SHOW_TEAM_VIEWERS).toBe(false);
  });
});
