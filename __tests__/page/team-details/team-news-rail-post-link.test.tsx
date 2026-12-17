/**
 * LAB-3534 (R6): the F1 email's "Post team updates" opens `/teams/{uid}?post=news`. The rail opens the news post form
 * on arrival for a viewer who may post, waits for the API copy of the user before turning anyone away (a directory
 * admin's permission may arrive only with it), and drops `post` from the address once handled. For anyone else the
 * param does nothing.
 */
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

import { TeamNewsRail } from '@/components/page/team-details/TeamNews/TeamNewsRail';
import type { ITeamNewsByTeamResponse } from '@/types/team-news.types';

type StoreState = { currentUser: Record<string, unknown> | null; isHydrated: boolean; isEnrichedByApi: boolean };
const mockStore = jest.fn<StoreState, []>();
jest.mock('@/services/auth/store', () => ({ useCurrentUserStore: () => mockStore() }));

const mockCreateClicked = jest.fn();
jest.mock('@/analytics/team-news.analytics', () => ({
  useTeamNewsAnalytics: () => ({
    onTeamNewsCardClicked: jest.fn(),
    onTeamNewsViewAllClicked: jest.fn(),
    onTeamNewsShowMoreClicked: jest.fn(),
    onTeamNewsCreateClicked: (...a: unknown[]) => mockCreateClicked(...a),
    onTeamNewsCreatePostSubmitted: jest.fn(),
  }),
}));

/* The form itself has its own suite; here only whether the rail opens it matters. */
jest.mock('@/components/page/team-details/TeamNews/PostNewsModal', () => ({
  PostNewsModal: (props: { open: boolean }) => (props.open ? <div role="dialog" aria-label="Post news" /> : null),
  PostNewsButton: () => <button type="button">Post news</button>,
  NewsEmptyCard: () => <div>No news yet</div>,
}));

jest.mock('@/services/feed/hooks/useFeedCommentCounts', () => ({
  useFeedCommentCount: () => undefined,
  useFeedCommentCounts: jest.fn(),
}));
jest.mock('@/services/team-news/hooks/useTeamNewsImpressions', () => ({
  useTeamNewsImpressions: () => ({ recordVisible: jest.fn() }),
}));
jest.mock('@/services/team-news/hooks/useCreateTeamNewsPost', () => ({
  useCreateTeamNewsPost: () => ({ mutateAsync: jest.fn(), isPending: false }),
}));
jest.mock('@/hooks/useIsMobile', () => ({ useIsMobile: () => false }));
jest.mock('@/components/page/team-details/TeamNews/TeamNewsModal', () => ({ TeamNewsModal: () => null }));

const EMPTY: ITeamNewsByTeamResponse = {
  teamUid: 'team-1',
  teamName: 'Acme',
  page: 1,
  limit: 3,
  total: 0,
  items: [],
};

const LINK = '/teams/team-1?post=news&utm_source=activation_email&utm_campaign=f1';
const COOKIE_COPY = { isHydrated: true, isEnrichedByApi: false };
const API_COPY = { isHydrated: true, isEnrichedByApi: true };
const ADMIN = { uid: 'admin-1', rbac: { effectivePermissions: [{ code: 'directory.admin.full' }] } };

const rail = (over: Partial<React.ComponentProps<typeof TeamNewsRail>> = {}) => (
  <TeamNewsRail teamUid="team-1" teamName="Acme" initialData={EMPTY} openPostOnLoad {...over} />
);
const postForm = () => screen.queryByRole('dialog', { name: 'Post news' });

beforeEach(() => {
  jest.clearAllMocks();
  window.history.replaceState(null, '', LINK);
});

afterEach(() => window.history.replaceState(null, '', '/'));

describe('TeamNewsRail ?post=news (LAB-3534)', () => {
  it('opens the post form on arrival for a lead of the team, and drops `post` from the address', () => {
    mockStore.mockReturnValue({ currentUser: { uid: 'lead-1', leadingTeams: ['team-1'] }, ...COOKIE_COPY });

    render(rail({ canPost: true, isCurrentUserTeamMember: true, memberUid: 'lead-1' }));

    expect(postForm()).toBeInTheDocument();
    expect(window.location.pathname + window.location.search).toBe(
      '/teams/team-1?utm_source=activation_email&utm_campaign=f1',
    );
    // Opened by the link, not a click on "Post news".
    expect(mockCreateClicked).not.toHaveBeenCalled();
  });

  it('does nothing for a member outside the team once the API copy says no, and still drops `post`', () => {
    mockStore.mockReturnValue({ currentUser: { uid: 'm-9' }, ...API_COPY });

    render(rail({ canPost: false, isCurrentUserTeamMember: false, memberUid: 'm-9' }));

    expect(postForm()).not.toBeInTheDocument();
    expect(window.location.search).toBe('?utm_source=activation_email&utm_campaign=f1');
  });

  it('waits for the API copy before deciding: a directory admin gets the form once their role arrives', () => {
    mockStore.mockReturnValue({ currentUser: { uid: 'admin-1' }, ...COOKIE_COPY });
    const { rerender } = render(rail({ canPost: false, memberUid: 'admin-1' }));

    expect(postForm()).not.toBeInTheDocument();
    expect(window.location.search).toContain('post=news');

    mockStore.mockReturnValue({ currentUser: ADMIN, ...API_COPY });
    rerender(rail({ canPost: false, memberUid: 'admin-1' }));

    expect(postForm()).toBeInTheDocument();
    expect(window.location.search).not.toContain('post=news');
  });

  it('does not open for an inactive team', () => {
    mockStore.mockReturnValue({ currentUser: { uid: 'lead-1' }, ...API_COPY });

    render(rail({ canPost: true, isCurrentUserTeamMember: true, teamStatus: 'INACTIVE', memberUid: 'lead-1' }));

    expect(postForm()).not.toBeInTheDocument();
  });

  it('leaves the form closed on an ordinary visit', () => {
    mockStore.mockReturnValue({ currentUser: { uid: 'lead-1' }, ...COOKIE_COPY });
    window.history.replaceState(null, '', '/teams/team-1');

    render(rail({ canPost: true, isCurrentUserTeamMember: true, memberUid: 'lead-1', openPostOnLoad: false }));

    expect(postForm()).not.toBeInTheDocument();
    expect(screen.getByText('No news yet')).toBeInTheDocument();
  });
});
