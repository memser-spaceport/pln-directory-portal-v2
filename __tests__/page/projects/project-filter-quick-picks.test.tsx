import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ReactNode } from 'react';

import ProjectFilter from '@/components/page/projects/project-filter';
import ProjectsToolbar from '@/components/page/projects/project-toolbar';
import { clearListUrlRequest, requestListUrl, useListUrlRequest } from '@/services/filters/listUrlRequest';

/*
 * LAB-3651: the Projects server renders its list from the URL, so a filter pick is a `router.push` that Next commits only
 * when the server's render arrives. Until then the `searchParams` prop is the old URL's: a second pick built on it
 * dropped the first, and the first pick's box showed unticked.
 */

const mockPush = jest.fn();

jest.mock('@/components/common/filters/FiltersSidePanel', () => ({
  FiltersSidePanel: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
jest.mock('@/components/page/projects/FiltersSearch', () => ({ FiltersSearch: () => null }));
jest.mock('@/analytics/project.analytics', () => ({
  useProjectAnalytics: () => new Proxy({}, { get: () => jest.fn() }),
}));
jest.mock('next/navigation', () => ({
  ...jest.requireActual('next/navigation'),
  useRouter: () => ({ push: mockPush, refresh: jest.fn(), replace: jest.fn() }),
}));
jest.mock('@/services/teams.service', () => ({ searchTeamsByName: jest.fn().mockResolvedValue([]) }));

const area = (uid: string, title: string) => ({
  uid,
  title,
  description: '',
  parentUid: null,
  children: [],
  projectAncestorFocusAreas: [{ uid: `p-${uid}` }],
});
const rawData = [area('fa-1', 'Digital Human Rights'), area('fa-2', 'Economies & Governance')] as any;

/** The server's props for a URL, as the projects filters page builds them. */
const propsFor = (searchParams: Record<string, string>) => {
  const titles = searchParams.focusAreas?.split('|') ?? [];
  return {
    searchParams,
    userInfo: {},
    filters: { tags: [{ value: 'AI' }, { value: 'DeSci' }] },
    focusAreas: { rawData, selectedFocusAreas: rawData.filter((fa: any) => titles.includes(fa.title)) },
  };
};

const pushedSearch = () =>
  mockPush.mock.calls.map(([url]) => decodeURIComponent(new URL(url, 'http://x').search.replace(/\+/g, ' ')));
const boxOf = (label: string) => screen.getByText(label).closest('[class]')?.parentElement as HTMLElement;
const isTicked = (label: string) => !!boxOf(label).querySelector('[data-state="checked"], input:checked');

describe('Projects picks made while the list loads (LAB-3651)', () => {
  beforeEach(() => {
    mockPush.mockClear();
    window.history.replaceState(null, '', '/projects');
    act(() => clearListUrlRequest());
  });

  it('pushes once for a click on a focus area box', () => {
    render(<ProjectFilter {...propsFor({})} />);

    fireEvent.click(screen.getByRole('checkbox', { name: 'Digital Human Rights' }));

    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(pushedSearch()).toEqual(['?focusAreas=Digital Human Rights']);
  });

  it('builds a second focus area pick on the first one, before the server renders it', () => {
    render(<ProjectFilter {...propsFor({})} />);

    fireEvent.click(screen.getByText('Digital Human Rights'));
    fireEvent.click(screen.getByText('Economies & Governance'));

    expect(pushedSearch()).toEqual([
      '?focusAreas=Digital Human Rights',
      '?focusAreas=Digital Human Rights|Economies & Governance',
    ]);
  });

  it('builds a tag pick on a pending focus area pick, and the reverse', () => {
    render(<ProjectFilter {...propsFor({})} />);

    fireEvent.click(screen.getByText('Digital Human Rights'));
    fireEvent.click(screen.getByText('AI'));
    fireEvent.click(screen.getByText('Economies & Governance'));

    expect(pushedSearch().at(-1)).toBe('?focusAreas=Digital Human Rights|Economies & Governance&tags=AI');
  });

  it('shows the pending pick ticked, then the server’s once its render arrives', () => {
    const view = render(<ProjectFilter {...propsFor({})} />);
    expect(isTicked('Digital Human Rights')).toBe(false);

    fireEvent.click(screen.getByText('Digital Human Rights'));
    expect(isTicked('Digital Human Rights')).toBe(true);

    // The server's render for the pick arrives; the list loader forgets the request.
    view.rerender(<ProjectFilter {...propsFor({ focusAreas: 'Digital Human Rights' })} />);
    act(() => clearListUrlRequest());
    expect(isTicked('Digital Human Rights')).toBe(true);
    expect(useListUrlRequest.getState().request).toBeNull();
  });

  it('keeps a pending filter pick when the toolbar switches the view meanwhile', () => {
    act(() => requestListUrl('/projects', 'focusAreas=Digital+Human+Rights'));
    const { container } = render(<ProjectsToolbar searchParams={{}} totalProjects={1} userInfo={undefined} />);

    fireEvent.click(container.querySelector('button.view-option-container__list') as HTMLElement);

    expect(pushedSearch()).toEqual(['?focusAreas=Digital Human Rights&viewType=List View']);
  });

  it('shows the server’s URL again after Back drops the pending pick', () => {
    render(<ProjectFilter {...propsFor({})} />);
    fireEvent.click(screen.getByText('Digital Human Rights'));

    act(() => clearListUrlRequest()); // Back: useProjectsListLoad clears the request on popstate

    expect(isTicked('Digital Human Rights')).toBe(false);
    fireEvent.click(screen.getByText('Economies & Governance'));
    expect(pushedSearch().at(-1)).toBe('?focusAreas=Economies & Governance');
  });
});
