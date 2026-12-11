import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

import { ITeam, ITeamsSearchParams } from '@/types/teams.types';
import { TeamList } from '@/components/page/teams/TeamList';

let mockCanSeeCollections = true;

jest.mock('@/analytics/teams.analytics', () => ({ useTeamAnalytics: () => ({}) }));
jest.mock('@/components/page/DirectoryCollections/hooks/useCanSeeDirectoryCollections', () => ({
  useCanSeeDirectoryCollections: () => mockCanSeeCollections,
}));
jest.mock('@/components/page/teams/TeamsQuickFilters', () => ({
  TeamsQuickFilters: ({ totalTeams }: { totalTeams: number }) => <div>Quick filters for {totalTeams}</div>,
}));
jest.mock('@/components/page/teams/TeamList/components/TeamsMobileFilters', () => ({ TeamsMobileFilters: () => null }));
jest.mock('@/components/page/teams/TeamList/components/TeamGridView', () => ({
  TeamGridView: ({ team }: { team: ITeam }) => <div>{team.name}</div>,
}));

const TEAMS = [{ id: 't1', name: 'Spark' }] as ITeam[];

const renderList = (input: { teams: ITeam[]; searchParams?: Partial<ITeamsSearchParams> }) =>
  render(
    <TeamList
      teams={input.teams}
      totalTeams={input.teams.length}
      hasNextPage={false}
      fetchNextPage={jest.fn()}
      isFetchingNextPage={false}
      searchParams={(input.searchParams ?? {}) as ITeamsSearchParams}
      emptyState={<p>Nothing found</p>}
    />,
  );

describe('TeamList collections', () => {
  beforeEach(() => {
    mockCanSeeCollections = true;
  });

  it('shows the quick filters above the grid', () => {
    renderList({ teams: TEAMS });

    expect(screen.getByText('Quick filters for 1')).toBeInTheDocument();
    expect(screen.getByText('Spark')).toBeInTheDocument();
    expect(screen.queryByText('Nothing found')).not.toBeInTheDocument();
  });

  it('keeps the quick filters over the empty state, so a pill or search that matches nothing can be undone', () => {
    renderList({ teams: [], searchParams: { isFund: 'true' } as never });

    expect(screen.getByText('Quick filters for 0')).toBeInTheDocument();
    expect(screen.getByText('Nothing found')).toBeInTheDocument();
  });

  it('has no quick filters for a viewer without directory admin access', () => {
    mockCanSeeCollections = false;
    renderList({ teams: TEAMS });

    expect(screen.queryByText(/Quick filters/)).not.toBeInTheDocument();
    expect(screen.getByText('Spark')).toBeInTheDocument();
  });

  it('has no quick filters on the Following tab', () => {
    renderList({ teams: TEAMS, searchParams: { followingOnly: 'true' } as never });

    expect(screen.queryByText(/Quick filters/)).not.toBeInTheDocument();
    expect(screen.getByText('Spark')).toBeInTheDocument();
  });
});
