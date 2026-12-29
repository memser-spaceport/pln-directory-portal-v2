import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ReactNode } from 'react';

import FiltersPage from '@/app/projects/(projects-page)/@filters/page';
import ProjectFilter from '@/components/page/projects/project-filter';
import { getFocusAreas } from '@/services/common.service';
import { clearListUrlRequest } from '@/services/filters/listUrlRequest';
import { getProjectFilters } from '@/services/projects.service';
import { getProjectsFiltersFromQuery } from '@/utils/projects.utils';

const mockPush = jest.fn();
const mockFilterApplied = jest.fn();

jest.mock('@/components/common/filters/FiltersSidePanel', () => ({
  FiltersSidePanel: ({
    children,
    clearParams,
    appliedFiltersCount,
  }: {
    children: ReactNode;
    clearParams: () => void;
    appliedFiltersCount: number;
  }) => (
    <div>
      <span data-testid="count">{appliedFiltersCount}</span>
      <button type="button" onClick={clearParams}>
        Clear All
      </button>
      {children}
    </div>
  ),
}));
jest.mock('@/components/page/projects/FiltersSearch', () => ({ FiltersSearch: () => null }));
jest.mock('@/analytics/project.analytics', () => ({
  useProjectAnalytics: () =>
    new Proxy({}, { get: (_, name) => (name === 'onProjectFilterApplied' ? mockFilterApplied : jest.fn()) }),
}));
jest.mock('next/navigation', () => ({
  ...jest.requireActual('next/navigation'),
  useRouter: () => ({ push: mockPush, refresh: jest.fn(), replace: jest.fn() }),
}));
jest.mock('@/services/teams.service', () => ({
  searchTeamsByName: jest.fn().mockResolvedValue([]),
  getTeam: jest.fn(),
}));
jest.mock('@/services/common.service', () => ({ getFocusAreas: jest.fn().mockResolvedValue({ data: [] }) }));
jest.mock('@/services/projects.service', () => ({ getProjectFilters: jest.fn().mockResolvedValue({ data: {} }) }));
jest.mock('@/utils/next-helpers', () => ({
  getCookiesFromHeaders: jest.fn().mockResolvedValue({ isLoggedIn: false }),
}));

const LABEL = 'Inactive projects only';
const toggle = () =>
  screen.getByText(LABEL).parentElement?.parentElement?.querySelector('input[type="checkbox"]') as HTMLInputElement;
const renderFilter = (searchParams: Record<string, string>) =>
  render(<ProjectFilter searchParams={searchParams} userInfo={{}} filters={{}} />);
const pushed = () => new URL(mockPush.mock.calls[0][0], 'http://x').searchParams;

beforeEach(() => {
  jest.clearAllMocks();
  window.history.replaceState(null, '', '/projects');
  act(() => clearListUrlRequest());
});

describe('the status sent for the projects page', () => {
  it.each([
    [undefined, 'ACTIVE'],
    ['inactive', 'INACTIVE'],
    ['', 'ACTIVE'],
    ['INACTIVE', 'ACTIVE'],
    ['unclassified', 'ACTIVE'],
    [['inactive', 'active'], 'ACTIVE'],
  ])('status=%p asks for %s projects', (status, expected) => {
    expect(getProjectsFiltersFromQuery({ status, tags: 'AI' })).toMatchObject({ status: expected, tags: 'AI' });
  });

  it.each([
    [{}, 'ACTIVE'],
    [{ status: 'inactive' }, 'INACTIVE'],
    [{ status: 'archived' }, 'ACTIVE'],
  ])('the tag and focus-area counts for %p cover the same projects as the list', async (searchParams, status) => {
    await FiltersPage({ searchParams: Promise.resolve(searchParams) });
    expect(getFocusAreas).toHaveBeenCalledWith('Project', expect.objectContaining({ status }));
    expect(getProjectFilters).toHaveBeenCalledWith(expect.objectContaining({ status }));
  });
});

describe('the inactive projects toggle', () => {
  it('is off by default and turns the inactive view on, keeping the other filters', () => {
    renderFilter({ tags: 'AI' });
    expect(toggle()).not.toBeChecked();

    fireEvent.click(toggle());

    expect(pushed().get('status')).toBe('inactive');
    expect(pushed().get('tags')).toBe('AI');
    expect(mockFilterApplied).toHaveBeenCalledWith(null, { isInactive: true });
    // The pick shows before the server renders it.
    expect(toggle()).toBeChecked();
  });

  it('turns the inactive view off', () => {
    renderFilter({ status: 'inactive', tags: 'AI' });
    expect(toggle()).toBeChecked();

    fireEvent.click(toggle());

    expect(pushed().has('status')).toBe(false);
    expect(pushed().get('tags')).toBe('AI');
    expect(mockFilterApplied).toHaveBeenCalledWith(null, { isInactive: false });
  });

  it('is off for a value it does not know', () => {
    renderFilter({ status: 'archived' });
    expect(toggle()).not.toBeChecked();
    expect(screen.getByTestId('count')).toHaveTextContent('0');
  });

  it('is cleared with the other filters, also when it is the only one', () => {
    renderFilter({ status: 'inactive', sort: 'Name' });
    fireEvent.click(screen.getByRole('button', { name: 'Clear All' }));
    expect(pushed().has('status')).toBe(false);
    expect(pushed().get('sort')).toBe('Name');
  });

  it('shows in the phone filter sheet', () => {
    render(<ProjectFilter searchParams={{ status: 'inactive' }} userInfo={{}} filters={{}} inSheet />);
    expect(toggle()).toBeChecked();
  });
});

describe('the applied filter count', () => {
  it('counts each value, the inactive view and the collections only a link sets', () => {
    renderFilter({ status: 'inactive', tags: 'AI,DeFi', teamCollection: 'startups', sort: 'Name,desc' });
    expect(screen.getByTestId('count')).toHaveTextContent('4');
  });
});

describe('a toggle written as false in a link', () => {
  it('is off in the list request and in the panel', () => {
    const sent = getProjectsFiltersFromQuery({ isRecent: 'false', funding: 'false' });
    expect(sent).not.toHaveProperty('isRecent');
    expect(sent).not.toHaveProperty('lookingForFunding');
    expect(getProjectsFiltersFromQuery({ isRecent: 'true', funding: 'true' })).toMatchObject({
      isRecent: true,
      lookingForFunding: 'true',
    });
    // The API reads only 'true' as on.
    expect(getProjectsFiltersFromQuery({ isRecent: '1', funding: '1' })).toMatchObject({
      isRecent: true,
      lookingForFunding: 'true',
    });

    renderFilter({ isRecent: 'false', funding: 'false' });
    screen.getAllByRole('checkbox').forEach((box) => expect(box).not.toBeChecked());
    expect(screen.getByTestId('count')).toHaveTextContent('0');
  });
});
