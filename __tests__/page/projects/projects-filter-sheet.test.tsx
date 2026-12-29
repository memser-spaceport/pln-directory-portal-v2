/**
 * Review of LAB-3653: the Projects phone filter sheet has one footer, the shared sheet's. Its Clear is the panel's
 * clear-all (URL push, analytics), its Apply sends the panel's show-results event; the panel's own footer is not
 * rendered in the sheet, and the desktop rail keeps the panel as it was.
 */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';

import FilterWrapper from '@/components/page/projects/filter-wrapper';
import { EVENTS } from '@/utils/constants';

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: jest.fn(), replace: jest.fn() }),
  usePathname: () => '/projects',
  useSearchParams: () => new URLSearchParams(),
}));
const mockAnalytics = {
  onProjectFilterCleared: jest.fn(),
  onProjectShowFilterResultClicked: jest.fn(),
  onProjectFilterApplied: jest.fn(),
};
jest.mock('@/analytics/project.analytics', () => ({ useProjectAnalytics: () => mockAnalytics }));
jest.mock('@/components/page/projects/FiltersSearch', () => ({ FiltersSearch: () => null }));
jest.mock('@/components/page/projects/ProjectFocusAreaFilter', () => ({ ProjectFocusAreaFilter: () => null }));
jest.mock('@/components/ui/autocomplete', () => ({ Autocomplete: () => null }));
jest.mock('@/components/ui/tag-container', () => ({ __esModule: true, default: () => null }));
jest.mock('@/services/teams.service', () => ({ searchTeamsByName: jest.fn(async () => []) }));

const props = {
  userInfo: { name: 'Test', uid: '1' },
  searchParams: { funding: 'true', tags: 'AI', viewType: 'List View' },
  focusAreas: null,
  selectedTeam: undefined,
  initialTeams: [],
  filters: { tags: [] },
} as unknown as React.ComponentProps<typeof FilterWrapper>;

const open = () =>
  act(() => void document.dispatchEvent(new CustomEvent(EVENTS.SHOW_PROJECTS_FILTER, { detail: true })));
const sheet = () => screen.getByRole('dialog', { name: 'Filters' });

describe('Projects phone filter sheet footer', () => {
  beforeEach(() => {
    mockPush.mockClear();
    Object.values(mockAnalytics).forEach((fn) => fn.mockClear());
    window.history.replaceState(null, '', '/projects');
  });

  it('has exactly one Clear and one Apply: the sheet’s, not the panel’s', () => {
    const { container } = render(<FilterWrapper {...props} />);
    open();

    expect(within(sheet()).getAllByRole('button', { name: 'Clear filters' })).toHaveLength(1);
    expect(within(sheet()).getAllByRole('button', { name: /^(Apply filters|View)$/ })).toHaveLength(1);
    expect(within(sheet()).getByRole('button', { name: 'Apply filters' }).closest('.dialogFooter')).not.toBeNull();
    expect(sheet().querySelector('.footer')).toBeNull();

    // The desktop rail's panel is unchanged: its own footer (hidden from 1024 by its CSS) and no sheet body class.
    const rail = container.querySelector('.web') as HTMLElement;
    expect(within(rail).getByRole('button', { name: 'View', hidden: true })).toBeInTheDocument();
    expect(rail.querySelector('.body')).not.toHaveClass('sheetBody');
  });

  it('gives the panel in the sheet no scroller of its own', () => {
    render(<FilterWrapper {...props} />);
    open();
    expect(sheet().querySelector('.body')).toHaveClass('sheetBody');
  });

  it('Clear clears every filter, as the panel’s Clear does: the URL push and the cleared event', () => {
    render(<FilterWrapper {...props} />);
    open();

    fireEvent.click(within(sheet()).getByRole('button', { name: 'Clear filters' }));
    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith('/projects/?viewType=List+View');
    expect(mockAnalytics.onProjectFilterCleared).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('Apply sends the show-results event and closes the sheet', () => {
    render(<FilterWrapper {...props} />);
    open();

    fireEvent.click(within(sheet()).getByRole('button', { name: 'Apply filters' }));
    expect(mockAnalytics.onProjectShowFilterResultClicked).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
