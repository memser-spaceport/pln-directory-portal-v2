import { PLAA_AVATAR_COLORS, avatarColorFor } from '@/components/page/aligement-assets/avatar-color';

describe('a member avatar color', () => {
  it('is the same every time for the same member', () => {
    expect(avatarColorFor('member-1')).toBe(avatarColorFor('member-1'));
  });

  it('comes from the shared PLAA palette', () => {
    expect(PLAA_AVATAR_COLORS).toContain(avatarColorFor('member-2'));
  });
});
