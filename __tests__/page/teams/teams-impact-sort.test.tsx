import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { SORT_OPTIONS } from '@/utils/constants';
import { useTeamFilterStore } from '@/services/teams/store';
import { toTeamsApiSort } from '@/services/teams/utils/toTeamsApiSort';
import { buildTeamsListQuery } from '@/services/teams/teamsListQuery';
import { TeamsToolbar } from '@/components/page/teams/TeamsToolbar';
import { TeamsMobileFilters } from '@/components/page/teams/TeamList/components/TeamsMobileFilters';

jest.mock('@/analytics/teams.analytics', () => ({
  useTeamAnalytics: () => ({ onTeamSortByChanged: jest.fn(), onTeamFilterCloseClicked: jest.fn() }),
}));
jest.mock('@/components/page/teams/TeamsFilter', () => ({ TeamsFilter: () => null }));

const chooseSort = (label: string) => {
  fireEvent.click(screen.getByRole('button', { name: /Impact|A-Z|Z-A/ }));
  fireEvent.click(screen.getByRole('menuitem', { name: label }));
};

const setUrlParams = (query: string) =>
  act(() => useTeamFilterStore.getState().setAllParams(new URLSearchParams(query)));

describe('toTeamsApiSort', () => {
  it('sends impact:desc when the URL has no sort', () => {
    expect(toTeamsApiSort()).toBe('impact:desc');
    expect(toTeamsApiSort('')).toBe('impact:desc');
    expect(toTeamsApiSort(null)).toBe('impact:desc');
  });

  it('sends the old Default as Impact, so old links never reach the priority order', () => {
    expect(toTeamsApiSort(SORT_OPTIONS.DEFAULT)).toBe('impact:desc');
  });

  it('keeps Name links working', () => {
    expect(toTeamsApiSort('Name,asc')).toBe('name:asc');
    expect(toTeamsApiSort('Name,desc')).toBe('name:desc');
  });
});

describe('buildTeamsListQuery sort', () => {
  it('is the same Impact key for no sort and the old Default, on server and browser alike', () => {
    expect(new URLSearchParams(buildTeamsListQuery({ searchBy: 'lab' } as never)).get('sort')).toBe('impact:desc');
    expect(buildTeamsListQuery({ sort: SORT_OPTIONS.DEFAULT } as never)).toBe(buildTeamsListQuery({} as never));
  });
});

describe('Teams sort dropdown', () => {
  beforeEach(() => setUrlParams(''));

  it('shows Impact first and selected when the URL has no sort, and no Default', () => {
    render(<TeamsToolbar totalTeams={1} userInfo={undefined} />);

    fireEvent.click(screen.getByRole('button', { name: 'Impact' }));

    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Impact',
      'A-Z (Ascending)',
      'Z-A (Descending)',
    ]);
  });

  it('shows Impact for an old Default link', () => {
    setUrlParams(`sort=${SORT_OPTIONS.DEFAULT}`);
    render(<TeamsToolbar totalTeams={1} userInfo={undefined} />);

    expect(screen.getByRole('button', { name: 'Impact' })).toBeInTheDocument();
  });

  it('choosing Impact on an old Default link removes the legacy param', () => {
    setUrlParams(`sort=${SORT_OPTIONS.DEFAULT}`);
    render(<TeamsToolbar totalTeams={1} userInfo={undefined} />);

    chooseSort('Impact');

    expect(useTeamFilterStore.getState().params.has('sort')).toBe(false);
  });

  it('on mobile, choosing Impact on an old Default link removes the legacy param', () => {
    setUrlParams(`sort=${SORT_OPTIONS.DEFAULT}`);
    render(<TeamsMobileFilters searchParams={{} as never} />);

    chooseSort('Impact');

    expect(useTeamFilterStore.getState().params.has('sort')).toBe(false);
  });

  it('sets the sort param for A-Z and removes it for Impact', () => {
    render(<TeamsToolbar totalTeams={1} userInfo={undefined} />);

    chooseSort('A-Z (Ascending)');
    expect(useTeamFilterStore.getState().params.get('sort')).toBe(SORT_OPTIONS.ASCENDING);

    chooseSort('Impact');
    expect(useTeamFilterStore.getState().params.has('sort')).toBe(false);
  });

  it('on mobile, Impact is the default and choosing it drops sort from the params', () => {
    setUrlParams(`sort=${SORT_OPTIONS.DESCENDING}`);
    render(<TeamsMobileFilters searchParams={{} as never} />);
    expect(screen.getByRole('button', { name: 'Z-A (Descending)' })).toBeInTheDocument();

    chooseSort('Impact');

    expect(useTeamFilterStore.getState().params.has('sort')).toBe(false);
    expect(screen.getByRole('button', { name: 'Impact' })).toBeInTheDocument();
  });
});
