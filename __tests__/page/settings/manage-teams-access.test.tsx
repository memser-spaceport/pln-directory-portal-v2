/** LAB-3816: Manage Teams stays for leads and directory admins. A Team Admin gets what a member gets. */
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

const mockRedirect = jest.fn((url: string) => {
  throw new Error(`redirect:${url}`);
});
jest.mock('next/navigation', () => ({
  redirect: (url: string) => mockRedirect(url),
  useRouter: () => ({ push: jest.fn() }),
  usePathname: () => '/settings/profile',
}));
const mockCookies = jest.fn();
jest.mock('@/utils/next-helpers', () => ({ getCookiesFromHeaders: async () => mockCookies() }));
const mockTeams = jest.fn();
jest.mock('@/services/teams.service', () => ({ getTeamsInfoForDp: () => mockTeams(), getTeamInfo: jest.fn() }));
jest.mock('@/services/members.service', () => ({}));
jest.mock('@/components/page/settings/manage-teams', () => ({ __esModule: true, default: () => null }));
jest.mock('@/components/page/settings/settings-mobile-handler', () => ({ __esModule: true, default: () => null }));
jest.mock('@/components/page/settings/settings-back-btn', () => ({ __esModule: true, default: () => null }));
jest.mock('@/components/page/settings/SettingsMenu/hooks/useGetMenuItems', () => ({
  useGetMenuItems: () => ({
    account: [],
    preferences: [],
    appAdminSettings: [],
    teamAdminSettings: [{ name: 'manage teams', url: '/settings/teams', icon: '/a.svg', activeIcon: '/b.svg' }],
  }),
}));

import ManageTeams from '@/app/settings/teams/page';
import Settings from '@/app/settings/page';

const TEAM_ADMIN = { uid: 'u1', roles: [], leadingTeams: [], adminTeams: ['t1'] };
const LEAD_AND_ADMIN = { uid: 'u2', roles: [], leadingTeams: ['t2'], adminTeams: ['t1'] };

const open = (userInfo: object, id?: string) => {
  mockCookies.mockReturnValue({ userInfo, isLoggedIn: true, authToken: 'token' });
  return ManageTeams({ searchParams: Promise.resolve(id ? { id } : {}) });
};

beforeEach(() => {
  mockRedirect.mockClear();
  mockTeams.mockReset();
  mockTeams.mockResolvedValue({ error: true });
});

describe('Manage Teams access', () => {
  it('sends a Team Admin who leads no team home, like a member, before any read', async () => {
    await expect(open(TEAM_ADMIN)).rejects.toThrow('redirect:/');
    await expect(open(TEAM_ADMIN, 't1')).rejects.toThrow('redirect:/');
    await expect(open({ uid: 'u3', roles: [], leadingTeams: [] }, 't1')).rejects.toThrow('redirect:/');
    expect(mockTeams).not.toHaveBeenCalled();
  });

  it('opens for a lead, but not on a team they only administer', async () => {
    await expect(open(LEAD_AND_ADMIN, 't2')).resolves.toBe('Error');
    expect(mockTeams).toHaveBeenCalledTimes(1);
    await expect(open(LEAD_AND_ADMIN, 't1')).rejects.toThrow('redirect:/');
  });

  it('has no menu item for a Team Admin who leads no team', async () => {
    const menuItem = async (userInfo: object) => {
      mockCookies.mockReturnValue({ userInfo, isLoggedIn: true });
      const { unmount } = render(await Settings());
      const shown = screen.queryByText(/manage teams/i) !== null;
      unmount();
      return shown;
    };

    expect(await menuItem(TEAM_ADMIN)).toBe(false);
    expect(await menuItem(LEAD_AND_ADMIN)).toBe(true);
  });
});
