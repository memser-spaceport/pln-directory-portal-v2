import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';

import FilterWrapper from '@/components/page/projects/filter-wrapper';
import { EVENTS } from '@/utils/constants';

jest.mock('@/components/page/projects/project-filter', () => ({
  __esModule: true,
  default: () => <div data-testid="project-filter">Project filter</div>,
}));

const props = {
  userInfo: { name: 'Test', email: 'test@example.com', uid: '1' },
  searchParams: {},
  focusAreas: {},
  selectedTeam: { label: '', value: '', logo: '' },
  initialTeams: [],
  filters: {},
  // A partial fixture: the mobile overlay never reads the rest of these props.
} as unknown as React.ComponentProps<typeof FilterWrapper>;

describe('Projects FilterWrapper', () => {
  it('portals the mobile filter overlay to document.body so it is visible when the sidebar is hidden', () => {
    const { container } = render(
      <div style={{ display: 'none' }} data-testid="hidden-sidebar">
        <FilterWrapper {...props} />
      </div>,
    );

    expect(screen.queryByTestId('projects-mobile-filter')).not.toBeInTheDocument();

    act(() => {
      document.dispatchEvent(new CustomEvent(EVENTS.SHOW_PROJECTS_FILTER, { detail: true }));
    });

    const overlay = screen.getByTestId('projects-mobile-filter');
    expect(within(overlay).getByTestId('project-filter')).toBeInTheDocument();
    expect(container.querySelector('[data-testid="hidden-sidebar"]')).not.toContainElement(overlay);
    expect(document.body).toContainElement(overlay);
  });

  it('closes the mobile filter overlay', () => {
    render(<FilterWrapper {...props} />);

    act(() => {
      document.dispatchEvent(new CustomEvent(EVENTS.SHOW_PROJECTS_FILTER, { detail: true }));
    });
    expect(screen.getByTestId('projects-mobile-filter')).toBeInTheDocument();

    act(() => {
      document.dispatchEvent(new CustomEvent(EVENTS.SHOW_PROJECTS_FILTER, { detail: false }));
    });
    expect(screen.queryByTestId('projects-mobile-filter')).not.toBeInTheDocument();
  });

  const open = () =>
    act(() => void document.dispatchEvent(new CustomEvent(EVENTS.SHOW_PROJECTS_FILTER, { detail: true })));

  // LAB-3653: the shared filter sheet (MobileFilterWrapper's), not a full-screen panel of its own.
  it('opens the filters in the shared sheet: a dialog titled Filters, over a backdrop', () => {
    render(<FilterWrapper {...props} />);
    open();

    const sheet = screen.getByRole('dialog', { name: 'Filters' });
    expect(sheet).toHaveClass('dialogPopup');
    expect(within(sheet).getByTestId('project-filter')).toBeInTheDocument();
    expect(document.querySelector('.dialogBackdrop')).toBeInTheDocument();
    expect(within(sheet).getByTestId('projects-mobile-filter')).not.toHaveClass('web');
  });

  it('stays open while a filter changes: the server re-renders the panel with the new params', () => {
    const view = render(<FilterWrapper {...props} />);
    open();

    view.rerender(<FilterWrapper {...props} searchParams={{ tags: 'AI' } as never} />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('closes from the ✕ in the sheet header, and opens again from the toolbar', () => {
    render(<FilterWrapper {...props} />);
    open();

    fireEvent.click(document.querySelector('.dialogClose') as HTMLElement);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');

    open();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  // body is the page's scroll container: locking html never stopped the page.
  it('locks page scroll on body (not html) while the mobile filter is open', () => {
    render(<FilterWrapper {...props} />);

    act(() => {
      document.dispatchEvent(new CustomEvent(EVENTS.SHOW_PROJECTS_FILTER, { detail: true }));
    });
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.documentElement.style.overflow).toBe('');

    act(() => {
      document.dispatchEvent(new CustomEvent(EVENTS.SHOW_PROJECTS_FILTER, { detail: false }));
    });
    expect(document.body.style.overflow).toBe('');
  });
});
