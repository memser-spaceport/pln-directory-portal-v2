/**
 * LAB-3504: the team profile page reads `?edit=profile`. Signed out, it sends the visitor to sign-in and back to the
 * same link; signed in, it asks `TeamDetails` to open the edit form. The page is an async server component, so its
 * element tree is inspected rather than rendered.
 */
import { isValidElement, type ReactElement, type ReactNode } from 'react';

const mockRedirect = jest.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT ${url}`);
});
jest.mock('next/navigation', () => ({
  redirect: (url: string) => mockRedirect(url),
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
  RedirectType: { replace: 'replace', push: 'push' },
}));

// The real component pulls in `next/server` (no `Request` in jsdom); only its props matter here.
jest.mock('@/components/page/team-details/TeamDetails', () => ({
  TeamDetails: function TeamDetails() {
    return null;
  },
}));
jest.mock('@/components/page/events/EventDrawer', () => ({ EventDrawer: () => null, eventGoingToastText: () => '' }));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn() } }));

const mockCookies = jest.fn();
jest.mock('@/utils/next-helpers', () => ({ getCookiesFromHeaders: async () => mockCookies() }));

jest.mock('@/services/teams.service', () => ({
  getTeam: jest.fn(async () => ({
    data: { formatedData: { id: 'team-1', name: 'Acme', maintainingProjects: [], contributingProjects: [] } },
  })),
  getAllTeams: jest.fn().mockResolvedValue({ data: { formattedData: [] } }),
  getTeamUIDByAirtableId: jest.fn(),
}));
jest.mock('@/services/members.service', () => ({
  getMembers: jest.fn().mockResolvedValue({ data: { formattedData: [] } }),
}));
jest.mock('@/services/common.service', () => ({ getFocusAreas: jest.fn().mockResolvedValue({ data: [] }) }));
jest.mock('@/services/team-news/team-news.service', () => ({ fetchTeamNewsByTeam: jest.fn().mockResolvedValue(null) }));
jest.mock('@/services/follow/follow.service', () => ({ getTeamFollowers: jest.fn().mockResolvedValue(null) }));
jest.mock('@/app/actions/jobs.actions', () => ({ getJobsList: jest.fn().mockResolvedValue({ isError: true }) }));
jest.mock('@/services/events/profile-events.service', () => ({
  getTeamEventsPublic: jest.fn().mockResolvedValue(null),
}));

import TeamPage from '@/app/teams/[id]/page';
import { TeamDetails } from '@/components/page/team-details/TeamDetails';
import { EditAccessRequests } from '@/components/page/team-details/TeamEditAccess';
import { TeamNewsRail } from '@/components/page/team-details/TeamNews/TeamNewsRail';

const SIGNED_OUT = { userInfo: {}, isLoggedIn: '', authToken: '' };
const SIGNED_IN = { userInfo: { uid: 'lead-1', leadingTeams: ['team-1'] }, isLoggedIn: true, authToken: 'token-1' };

function findAll(node: ReactNode, type: unknown, found: ReactElement[] = []): ReactElement[] {
  if (Array.isArray(node)) {
    node.forEach((child) => findAll(child, type, found));
  } else if (isValidElement(node)) {
    if (node.type === type) found.push(node);
    findAll((node.props as { children?: ReactNode }).children, type, found);
  }
  return found;
}

const open = async (searchParams: Record<string, string>) =>
  (await (TeamPage as (p: unknown) => Promise<ReactNode>)({
    params: Promise.resolve({ id: 'team-1' }),
    searchParams: Promise.resolve(searchParams),
  })) as ReactNode;

beforeEach(() => {
  mockRedirect.mockClear();
});

describe('Team profile ?edit=profile on the server (LAB-3504)', () => {
  it('sends a signed-out visitor to sign-in, back to the edit link with its utm and nothing else', async () => {
    mockCookies.mockReturnValue(SIGNED_OUT);

    await expect(
      open({ edit: 'profile', utm_source: 'activation_email', utm_campaign: 'f1', backTo: '/x' }),
    ).rejects.toThrow('NEXT_REDIRECT');

    expect(mockRedirect).toHaveBeenCalledWith(
      `/members?backlink=${encodeURIComponent('/teams/team-1?edit=profile&utm_source=activation_email&utm_campaign=f1')}#login`,
    );
  });

  it('asks TeamDetails to open the edit form for a signed-in visitor', async () => {
    mockCookies.mockReturnValue(SIGNED_IN);

    const [details] = findAll(await open({ edit: 'profile' }), TeamDetails);

    expect(mockRedirect).not.toHaveBeenCalled();
    expect(details.props).toMatchObject({ openEditOnLoad: true });
  });

  it('leaves a signed-out visitor on the profile without the link', async () => {
    mockCookies.mockReturnValue(SIGNED_OUT);

    const [details] = findAll(await open({}), TeamDetails);

    expect(mockRedirect).not.toHaveBeenCalled();
    expect(details.props).toMatchObject({ openEditOnLoad: false });
  });

  it('ignores another `edit` value', async () => {
    mockCookies.mockReturnValue(SIGNED_OUT);

    const [details] = findAll(await open({ edit: 'criteria' }), TeamDetails);

    expect(mockRedirect).not.toHaveBeenCalled();
    expect(details.props).toMatchObject({ openEditOnLoad: false });
  });
});

describe('Team profile ?post=news on the server (LAB-3534)', () => {
  it('sends a signed-out visitor to sign-in, back to the post link with its utm and nothing else', async () => {
    mockCookies.mockReturnValue(SIGNED_OUT);

    await expect(
      open({ post: 'news', utm_source: 'activation_email', utm_campaign: 'f1', backTo: '/x' }),
    ).rejects.toThrow('NEXT_REDIRECT');

    expect(mockRedirect).toHaveBeenCalledWith(
      `/members?backlink=${encodeURIComponent('/teams/team-1?post=news&utm_source=activation_email&utm_campaign=f1')}#login`,
    );
  });

  it('asks the news rail to open the post form for a signed-in visitor', async () => {
    mockCookies.mockReturnValue(SIGNED_IN);

    const [rail] = findAll(await open({ post: 'news' }), TeamNewsRail);

    expect(mockRedirect).not.toHaveBeenCalled();
    expect(rail.props).toMatchObject({ openPostOnLoad: true });
  });

  it('ignores another `post` value, and a visit without one', async () => {
    mockCookies.mockReturnValue(SIGNED_IN);

    const [other] = findAll(await open({ post: 'deal' }), TeamNewsRail);
    const [plain] = findAll(await open({}), TeamNewsRail);

    expect(other.props).toMatchObject({ openPostOnLoad: false });
    expect(plain.props).toMatchObject({ openPostOnLoad: false });
  });
});

describe('Team profile ?accessRequest=<uid> on the server (LAB-3817)', () => {
  it('sends a signed-out visitor to sign-in, back to the same request', async () => {
    mockCookies.mockReturnValue(SIGNED_OUT);

    await expect(open({ accessRequest: 'req-1', backTo: '/x' })).rejects.toThrow('NEXT_REDIRECT');

    expect(mockRedirect).toHaveBeenCalledWith(
      `/members?backlink=${encodeURIComponent('/teams/team-1?accessRequest=req-1')}#login`,
    );
  });

  it('hands the request to the block above Members for a signed-in visitor', async () => {
    mockCookies.mockReturnValue(SIGNED_IN);

    const [requests] = findAll(await open({ accessRequest: 'req-1' }), EditAccessRequests);

    expect(mockRedirect).not.toHaveBeenCalled();
    expect(requests.props).toMatchObject({ teamUid: 'team-1', linkedRequestUid: 'req-1' });
  });

  it('has no block for a signed-out visitor', async () => {
    mockCookies.mockReturnValue(SIGNED_OUT);

    expect(findAll(await open({}), EditAccessRequests)).toHaveLength(0);
  });
});
