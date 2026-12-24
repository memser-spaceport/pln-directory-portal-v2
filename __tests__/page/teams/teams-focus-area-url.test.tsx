/**
 * LAB-3671: a focus area picked on /teams is written to the address as `focusAreas`, read back from it, and taken off
 * it by an untick, Back or Clear All. The parent/child rule (a pick drops its parents and children) stays.
 */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { useTeamFilterStore } from '@/services/teams';
import { FilterStoreUrlSync } from '@/components/common/filters/FilterStoreUrlSync';
import { TeamsFocusAreaFilter } from '@/components/page/teams/TeamsFilter/components/TeamsFocusAreaFilter';
import { countTeamsFilters } from '@/components/page/teams/TeamsQuickFilters/utils/countTeamsFilters';
import type { IFocusArea } from '@/types/shared.types';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), refresh: jest.fn() }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

const mockAnalytics = { onFocusAreaFilterClicked: jest.fn() };
jest.mock('@/analytics/teams.analytics', () => ({ useTeamAnalytics: () => mockAnalytics }));

const area = (uid: string, title: string, parentUid = '', children: IFocusArea[] = []) =>
  ({
    uid,
    title,
    parentUid,
    children,
    description: '',
    teamAncestorFocusAreas: [{ uid: `team-${uid}` }],
  }) as unknown as IFocusArea;

// Made-up areas; the "&" titles are the case LAB-3778 broke on Home.
const child = area('fa-child', 'Privacy & Identity', 'fa-parent');
const parent = area('fa-parent', 'Rights & Freedoms', '', [child]);
const other = area('fa-other', 'Neurotech');
const rawData = [parent, child, other];

const setLocation = (search: string) => window.history.replaceState(null, '', search ? `/teams?${search}` : '/teams');
const urlFocusAreas = () => new URLSearchParams(window.location.search).get('focusAreas');

const renderFilter = () =>
  render(
    <FilterStoreUrlSync store={useTeamFilterStore} strategy="history">
      <TeamsFocusAreaFilter focusAreas={{ rawData, selectedFocusAreas: [] }} searchParams={{} as never} />
    </FilterStoreUrlSync>,
  );

const box = (name: string) => screen.getByRole('checkbox', { name });
const tick = (name: string) => {
  fireEvent.click(screen.getByText(name));
  act(() => jest.advanceTimersByTime(0));
};

describe('Teams focus area filter and the address (LAB-3671)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setLocation('');
    act(() => useTeamFilterStore.getState().setAllParams(new URLSearchParams()));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('writes a pick to the address, "&" titles included, and joins two picks with |', () => {
    renderFilter();

    tick('Rights & Freedoms');
    expect(urlFocusAreas()).toBe('Rights & Freedoms');
    expect(window.location.search).toBe('?focusAreas=Rights+%26+Freedoms');

    tick('Neurotech');
    expect(urlFocusAreas()).toBe('Rights & Freedoms|Neurotech');
  });

  it('opens a link with the pick ticked and takes it off the address on untick', () => {
    setLocation('focusAreas=Rights+%26+Freedoms&searchBy=lab');
    renderFilter();

    expect(box('Rights & Freedoms')).toBeChecked();

    tick('Rights & Freedoms');

    expect(urlFocusAreas()).toBeNull();
    expect(new URLSearchParams(window.location.search).get('searchBy')).toBe('lab');
  });

  it('returns to the address without the pick on Back', () => {
    renderFilter();
    tick('Neurotech');
    expect(urlFocusAreas()).toBe('Neurotech');

    // jsdom's history.back() is async; the sync listens to popstate, so replay what Back does.
    act(() => {
      window.history.replaceState(null, '', '/teams');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(box('Neurotech')).not.toBeChecked();
    expect(urlFocusAreas()).toBeNull();
  });

  it('takes the pick off the address on Clear All', () => {
    setLocation('focusAreas=Neurotech');
    renderFilter();

    act(() => useTeamFilterStore.getState().clearParams());
    act(() => jest.advanceTimersByTime(0));

    expect(urlFocusAreas()).toBeNull();
  });

  it('keeps the parent/child rule: a pick drops its parent or its children', () => {
    setLocation('focusAreas=Privacy+%26+Identity');
    renderFilter();

    tick('Rights & Freedoms');
    expect(urlFocusAreas()).toBe('Rights & Freedoms');

    tick('Privacy & Identity');
    expect(urlFocusAreas()).toBe('Privacy & Identity');
  });

  it('counts a focus area pick as an applied filter', () => {
    expect(countTeamsFilters(new URLSearchParams('focusAreas=Neurotech'))).toBe(1);
  });
});
