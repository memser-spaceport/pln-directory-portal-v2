/**
 * LAB-3653: the filter-loading piece Members, Teams and Projects share. A page says when its results are stale and when
 * the request for the new ones started; the piece dims the old results, shows the skeleton 400 ms after that request
 * (not after the change), and swaps the two without an empty frame. Each page's own signals are tested with the page.
 */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

import {
  FILTER_RESULTS_SKELETON_DELAY_MS,
  FilterResults,
  FilterResultsLoadProvider,
} from '@/components/common/filters/FilterResultsLoader';
import { MEMBERS_SKELETON_DELAY_MS, MembersListResults } from '@/components/page/members/MembersContentLoader';

jest.mock('@/components/core/dashboard-pages-layout/ContentPanelSkeletonLoader', () => ({
  ContentPanelSkeletonLoader: () => <div data-testid="panel-skeleton" />,
}));

const ui = (isStale: boolean, requestKey: string | null, skeleton?: React.ReactNode) => (
  <FilterResultsLoadProvider isStale={isStale} requestKey={requestKey}>
    <input aria-label="search" />
    <FilterResults skeleton={skeleton}>
      <p>old results</p>
    </FilterResults>
  </FilterResultsLoadProvider>
);

const results = () => screen.getByText('old results').parentElement as HTMLElement;
const isDimmed = () => results().getAttribute('data-loading') === 'dimmed';
const skeleton = () => screen.queryByTestId('panel-skeleton');
const skeletonBox = () => skeleton()?.parentElement as HTMLElement;
const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));

let reducedMotion = false;
const realMatchMedia = window.matchMedia;

describe('FilterResults (LAB-3653: shared dim and delayed skeleton)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    reducedMotion = false;
    window.matchMedia = ((query: string) => ({
      matches: query.includes('prefers-reduced-motion') && reducedMotion,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
  });

  afterEach(() => {
    jest.useRealTimers();
    window.matchMedia = realMatchMedia;
  });

  it('waits 400 ms, the one value Members, Teams and Projects share', () => {
    expect(FILTER_RESULTS_SKELETON_DELAY_MS).toBe(400);
    expect(MEMBERS_SKELETON_DELAY_MS).toBe(FILTER_RESULTS_SKELETON_DELAY_MS);
    expect(MembersListResults).toBe(FilterResults);
  });

  it('shows the results as they are while they match the filters', () => {
    render(ui(false, null));

    expect(isDimmed()).toBe(false);
    expect(results()).not.toHaveAttribute('aria-busy');
    expect(skeleton()).not.toBeInTheDocument();
  });

  it('dims stale results at once, and shows no skeleton before the request starts, however long that takes', () => {
    render(ui(true, null));

    expect(isDimmed()).toBe(true);
    expect(results()).toHaveAttribute('aria-busy', 'true');
    wait(5000);
    expect(skeleton()).not.toBeInTheDocument();
    expect(screen.getByText('old results')).toBeVisible();
  });

  it('shows the skeleton 400 ms after the request starts, not after the change', () => {
    const view = render(ui(true, null));
    wait(1000);

    view.rerender(ui(true, 'b'));
    wait(399);
    expect(skeleton()).not.toBeInTheDocument();
    wait(1);
    expect(skeleton()).toBeInTheDocument();
  });

  it('shows no skeleton when the results arrive within 400 ms; the next change dims first again', () => {
    const view = render(ui(true, 'b'));
    wait(399);
    view.rerender(ui(false, null));
    wait(1000);
    expect(skeleton()).not.toBeInTheDocument();
    expect(isDimmed()).toBe(false);

    view.rerender(ui(true, 'c'));
    expect(isDimmed()).toBe(true);
    expect(skeleton()).not.toBeInTheDocument();
  });

  it('starts the wait over for a newer request', () => {
    const view = render(ui(true, 'b'));
    wait(300);
    view.rerender(ui(true, 'c'));
    wait(399);
    expect(skeleton()).not.toBeInTheDocument();
    wait(1);
    expect(skeleton()).toBeInTheDocument();
  });

  it('lays the skeleton over the dimmed results until its fade ends, then hides them; it fades out over the new ones', () => {
    const view = render(ui(true, 'b', <div data-testid="panel-skeleton" />));
    wait(400);

    // Fading in: on top of the still-visible dimmed results.
    expect(skeletonBox()).toHaveClass('skeleton', 'covering');
    expect(screen.getByText('old results')).toBeVisible();
    expect(skeletonBox()).toHaveAttribute('aria-busy', 'true');

    fireEvent.animationEnd(skeletonBox());
    expect(screen.getByText('old results')).not.toBeVisible();
    expect(skeletonBox()).not.toHaveClass('covering');

    // The new results land: they show at once, under the skeleton fading out.
    view.rerender(ui(false, null, <div data-testid="panel-skeleton" />));
    expect(screen.getByText('old results')).toBeVisible();
    expect(skeletonBox()).toHaveClass('leaving', 'covering');
    expect(skeletonBox()).toHaveAttribute('aria-hidden', 'true');
    fireEvent.animationEnd(skeletonBox());
    expect(skeleton()).not.toBeInTheDocument();
  });

  it('drops the skeleton at once when the results land while it is still fading in', () => {
    const view = render(ui(true, 'b'));
    wait(400);
    expect(skeleton()).toBeInTheDocument();

    view.rerender(ui(false, null));
    expect(skeleton()).not.toBeInTheDocument();
    expect(screen.getByText('old results')).toBeVisible();
  });

  it('ignores the end of an animation inside the skeleton (the tiles shimmer)', () => {
    render(ui(true, 'b', <div data-testid="panel-skeleton" />));
    wait(400);

    fireEvent.animationEnd(skeleton() as HTMLElement);
    expect(screen.getByText('old results')).toBeVisible();
  });

  it('reduced motion: no fades, so the skeleton takes the results’ place at once and leaves at once, still after 400 ms', () => {
    reducedMotion = true;
    const view = render(ui(true, 'b'));
    wait(399);
    expect(skeleton()).not.toBeInTheDocument();
    wait(1);
    expect(skeleton()).toBeInTheDocument();
    expect(screen.getByText('old results')).not.toBeVisible();
    expect(skeletonBox()).not.toHaveClass('covering');

    view.rerender(ui(false, null));
    expect(skeleton()).not.toBeInTheDocument();
    expect(screen.getByText('old results')).toBeVisible();
  });

  it('keeps the search outside the results usable: it never dims or hides', () => {
    render(ui(true, 'b'));
    wait(400);
    fireEvent.animationEnd(skeletonBox());

    expect(screen.getByLabelText('search')).toBeVisible();
    expect(results()).not.toContainElement(screen.getByLabelText('search'));
  });
});
