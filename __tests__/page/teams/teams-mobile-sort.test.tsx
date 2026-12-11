import '@testing-library/jest-dom';
import { act, render } from '@testing-library/react';

import { useTeamFilterStore } from '@/services/teams';
import { TeamsMobileFilters } from '@/components/page/teams/TeamList/components/TeamsMobileFilters';

const wrapperProps = jest.fn();

jest.mock('@/analytics/teams.analytics', () => ({ useTeamAnalytics: () => ({ onTeamFilterCloseClicked: jest.fn() }) }));
jest.mock('@/components/page/teams/TeamsFilter', () => ({ TeamsFilter: () => null }));
jest.mock('@/components/common/filters/MobileFilterWrapper', () => ({
  MobileFilterWrapper: (props: unknown) => {
    wrapperProps(props);
    return null;
  },
}));

const lastProps = () => wrapperProps.mock.calls.at(-1)[0];

describe('TeamsMobileFilters sort', () => {
  beforeEach(() => {
    wrapperProps.mockClear();
  });

  it('offers Default, A-Z and Z-A and selects Default when the URL has no sort', () => {
    act(() => useTeamFilterStore.getState().setAllParams(new URLSearchParams()));
    render(<TeamsMobileFilters searchParams={{} as never} />);

    expect(lastProps().sortOptions.map((o: { label: string }) => o.label)).toEqual([
      'Default',
      'A-Z (Ascending)',
      'Z-A (Descending)',
    ]);
    expect(lastProps().currentSort).toBe('Name,default');
  });

  it('selects the sort the URL carries', () => {
    act(() => useTeamFilterStore.getState().setAllParams(new URLSearchParams('sort=Name,desc')));
    render(<TeamsMobileFilters searchParams={{} as never} />);

    expect(lastProps().currentSort).toBe('Name,desc');
  });
});
