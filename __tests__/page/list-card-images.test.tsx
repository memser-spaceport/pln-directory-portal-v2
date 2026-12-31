import '@testing-library/jest-dom';
import type { ReactElement } from 'react';
import { render } from '@testing-library/react';

import MemberInfiniteList from '@/components/page/members/MemberInfiniteList';
import ProjectlistWrapper from '@/components/page/projects/projectlist-wrapper';
import { TeamList } from '@/components/page/teams/TeamList';
import { VIEW_TYPE_OPTIONS } from '@/utils/constants';

/* LAB-3835: the Members, Teams and Projects lists asked for the picture of every card at once, before anything else.
   Only the first cards' pictures are; the browser fetches the rest as the visitor scrolls near them. */

const mockCards = Array.from({ length: 20 }, (_, index) => ({
  id: `card-${index}`,
  name: `Card ${index}`,
  teams: [],
  tags: [],
  profile: `https://images.test/${index}.webp`,
  logo: `https://images.test/${index}.webp`,
  maintainingTeam: { name: 'Team', logo: { url: `https://images.test/m-${index}.webp` } },
}));

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), refresh: jest.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));
// `utils/team.utils` imports it, and jsdom has no `Request`.
jest.mock('next/server', () => ({}));
// The mark of a preloaded picture: a DOM img has no such attribute.
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ priority, src, alt, loading }: Record<string, string>) => (
    <img src={src} alt={alt} loading={loading as 'lazy'} data-preloaded={String(!!priority)} />
  ),
}));
jest.mock('@/services/members/hooks/useInfiniteMembersList', () => ({
  useInfiniteMembersList: () => ({ data: mockCards, hasNextPage: false, fetchNextPage: jest.fn() }),
}));
jest.mock('@/services/projects/hooks/useInfiniteProjectsList', () => ({
  useInfiniteProjectsList: () => ({ data: mockCards, hasNextPage: false, fetchNextPage: jest.fn() }),
}));
jest.mock('@/hooks/useDefaultAvatar', () => ({ useDefaultAvatar: () => '/default.svg' }));
jest.mock('@/analytics/members.analytics', () => ({ useMemberAnalytics: () => ({}) }));
jest.mock('@/analytics/teams.analytics', () => ({ useTeamAnalytics: () => ({}) }));
jest.mock('@/analytics/project.analytics', () => ({ useProjectAnalytics: () => ({}) }));
jest.mock('@/services/follow/hooks/useToggleTeamFollowInList', () => ({
  useToggleTeamFollowInList: () => ({ toggleFollow: jest.fn(), isPending: false }),
}));
jest.mock('@/components/page/members/MembersFilter/MembersMobileFilters', () => ({ MembersMobileFilters: () => null }));
jest.mock('@/components/page/members/MembersQuickFilters', () => ({ MembersQuickFilters: () => null }));
jest.mock('@/components/page/teams/TeamsQuickFilters', () => ({ TeamsQuickFilters: () => null }));
jest.mock('@/components/page/teams/TeamList/components/TeamsMobileFilters', () => ({ TeamsMobileFilters: () => null }));

const list = {
  members: (viewType: string) => (
    <MemberInfiniteList searchParams={{ viewType }} members={mockCards} totalItems={mockCards.length} />
  ),
  teams: () => (
    <TeamList
      teams={mockCards as never}
      totalTeams={mockCards.length}
      hasNextPage={false}
      fetchNextPage={jest.fn()}
      isFetchingNextPage={false}
      searchParams={{} as never}
      emptyState={null}
    />
  ),
  projects: (viewType: string) => (
    <ProjectlistWrapper
      searchParams={{ viewType }}
      projects={mockCards}
      totalProjects={mockCards.length}
      userInfo={undefined}
      isLoggedIn={false}
    />
  ),
};

const pictures = (ui: ReactElement) =>
  Array.from(render(ui).container.querySelectorAll<HTMLImageElement>('img[src^="https://images.test/"]')).map(
    (img) => ({
      card: Number(img.src.match(/(\d+)\.webp$/)![1]),
      preloaded: img.dataset.preloaded === 'true',
      loading: img.getAttribute('loading'),
    }),
  );

describe('pictures of the list cards (LAB-3835)', () => {
  it.each([
    ['members, grid', list.members(VIEW_TYPE_OPTIONS.GRID)],
    ['members, list', list.members(VIEW_TYPE_OPTIONS.LIST)],
    ['teams', list.teams()],
    ['projects, grid', list.projects(VIEW_TYPE_OPTIONS.GRID)],
    ['projects, list', list.projects(VIEW_TYPE_OPTIONS.LIST)],
  ])('%s: only the first cards ask for their pictures at once', (_, ui) => {
    const all = pictures(ui);
    const first = all.filter(({ card }) => card < 8);
    const rest = all.filter(({ card }) => card >= 8);

    expect(new Set(all.map(({ card }) => card)).size).toBe(20);
    expect(first.every(({ preloaded, loading }) => preloaded && loading === 'eager')).toBe(true);
    expect(rest.every(({ preloaded, loading }) => !preloaded && loading === 'lazy')).toBe(true);
  });
});
