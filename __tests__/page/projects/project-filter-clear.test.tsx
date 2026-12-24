import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

import ProjectFilter from '@/components/page/projects/project-filter';
import { clearListUrlRequest, useListUrlRequest } from '@/services/filters/listUrlRequest';

jest.mock('@/components/common/filters/FiltersSidePanel', () => ({
  FiltersSidePanel: ({ clearParams }: { clearParams: () => void }) => (
    <button type="button" onClick={clearParams}>
      Clear All
    </button>
  ),
}));
jest.mock('@/analytics/project.analytics', () => ({
  useProjectAnalytics: () => new Proxy({}, { get: () => jest.fn() }),
}));
const mockPush = jest.fn();
const mockRefresh = jest.fn();
jest.mock('next/navigation', () => ({
  ...jest.requireActual('next/navigation'),
  useRouter: () => ({ push: mockPush, refresh: mockRefresh, replace: jest.fn() }),
}));
jest.mock('@/services/teams.service', () => ({ searchTeamsByName: jest.fn().mockResolvedValue([]) }));

describe('Projects Clear All (LAB-3653)', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/projects?tags=AI&funding=true&sort=Name');
    act(() => clearListUrlRequest());
    mockPush.mockClear();
    mockRefresh.mockClear();
  });

  it('records the cleared URL as the list request, so the old projects dim until it renders', () => {
    render(<ProjectFilter searchParams={{ tags: 'AI', funding: 'true', sort: 'Name' }} userInfo={{}} filters={{}} />);

    fireEvent.click(screen.getByRole('button', { name: 'Clear All' }));

    expect(useListUrlRequest.getState().request).toEqual({ pathname: '/projects', search: 'sort=Name' });
  });

  // LAB-3672: one list request, like any other filter change; the push alone renders the list again.
  it('pushes the cleared URL once and does not refresh', () => {
    render(<ProjectFilter searchParams={{ tags: 'AI', funding: 'true', sort: 'Name' }} userInfo={{}} filters={{}} />);

    fireEvent.click(screen.getByRole('button', { name: 'Clear All' }));

    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith('/projects/?sort=Name');
    expect(mockRefresh).not.toHaveBeenCalled();
  });
});
