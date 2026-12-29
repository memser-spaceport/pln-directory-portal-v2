import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ReactNode } from 'react';

import FiltersPage from '@/app/projects/(projects-page)/@filters/page';
import ProjectFilter from '@/components/page/projects/project-filter';
import ProjectsToolbar from '@/components/page/projects/project-toolbar';
import { getFocusAreas } from '@/services/common.service';
import { clearListUrlRequest } from '@/services/filters/listUrlRequest';
import { getProjectFilters } from '@/services/projects.service';
import { getFilterCount, getQuery } from '@/utils/common.utils';
import { getProjectFilterCount, getProjectsFiltersFromQuery } from '@/utils/projects.utils';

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
jest.mock('@/components/ui/filter-count', () => ({
  __esModule: true,
  default: ({ count }: { count: number }) => <span data-testid="toolbar-count">{count}</span>,
}));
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
  it('counts the inactive view as one filter on the panel and on the toolbar', () => {
    renderFilter({ status: 'inactive', tags: 'AI' });
    expect(screen.getByTestId('count')).toHaveTextContent('2');
    render(<ProjectsToolbar searchParams={{ status: 'inactive', tags: 'AI' }} totalProjects={3} userInfo={{}} />);
    expect(screen.getAllByTestId('toolbar-count')[0]).toHaveTextContent('2');
  });

  it('leaves the count other pages use alone', () => {
    expect(getFilterCount(getQuery({ status: 'inactive', tags: 'AI' }))).toBe(1);
    expect(getProjectFilterCount({ status: 'inactive', tags: 'AI' })).toBe(2);
  });
});
