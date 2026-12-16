import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';

import { EVENTS } from '@/utils/constants';
import { useFilterStore } from '@/services/members/store';
import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';
import {
  MEMBERS_SKELETON_DELAY_MS,
  MembersContentLoader,
  MembersListResults,
} from '@/components/page/members/MembersContentLoader';

jest.mock('@/components/core/dashboard-pages-layout/ContentPanelSkeletonLoader', () => ({
  ContentPanelSkeletonLoader: () => <div data-testid="panel-skeleton" />,
}));

const setStore = (query: string) => act(() => useFilterStore.getState().setAllParams(new URLSearchParams(query)));
const setHydrated = (isHydrated: boolean) => act(() => useMembersFilterHydration.getState().setHydrated(isHydrated));
const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));

const renderLoader = (listQuery: string) => {
  const ui = (query: string) => (
    <MembersContentLoader listSearchParams={Object.fromEntries(new URLSearchParams(query))}>
      <input aria-label="search" />
      <MembersListResults>
        <p>members list</p>
      </MembersListResults>
    </MembersContentLoader>
  );
  const view = render(ui(listQuery));
  return { rerenderList: (query: string) => view.rerender(ui(query)) };
};

const skeleton = () => screen.queryByTestId('panel-skeleton');
const list = () => screen.getByText('members list');
const results = () => list().parentElement as HTMLElement;
const isDimmed = () => results().getAttribute('data-loading') === 'dimmed';

describe('MembersContentLoader (LAB-3650: dim first, skeleton after 400 ms)', () => {
  const loaderEvents: boolean[] = [];
  const onLoader = (event: Event) => loaderEvents.push((event as CustomEvent<boolean>).detail);

  beforeAll(() => document.addEventListener(EVENTS.TRIGGER_LOADER, onLoader));
  afterAll(() => document.removeEventListener(EVENTS.TRIGGER_LOADER, onLoader));

  beforeEach(() => {
    jest.useFakeTimers();
    loaderEvents.length = 0;
    setStore('search=mira');
    setHydrated(true);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows the list, not dimmed, when it was rendered for the filters in the store', () => {
    renderLoader('search=mira&viewType=list');

    expect(skeleton()).not.toBeInTheDocument();
    expect(list()).toBeVisible();
    expect(isDimmed()).toBe(false);
    expect(results()).not.toHaveAttribute('aria-busy');
  });

  it('waits 400 ms for the skeleton', () => {
    expect(MEMBERS_SKELETON_DELAY_MS).toBe(400);
  });

  it.each([
    ['a rail filter', 'search=mira&topics=AI'],
    ['a pill', 'search=mira&collection=founders'],
    ['the search', 'search=ada'],
    ['the sort', 'search=mira&sort=Name,desc'],
  ])(
    'after %s, dims the old results, shows the skeleton only past 400 ms, and drops both when the list arrives',
    (_, query) => {
      const { rerenderList } = renderLoader('search=mira');

      setStore(query);
      expect(skeleton()).not.toBeInTheDocument();
      expect(list()).toBeVisible();
      expect(isDimmed()).toBe(true);
      expect(results()).toHaveAttribute('aria-busy', 'true');
      expect(loaderEvents.at(-1)).toBe(true);

      wait(399);
      expect(skeleton()).not.toBeInTheDocument();
      expect(list()).toBeVisible();

      wait(2);
      expect(skeleton()).toBeInTheDocument();
      expect(list()).not.toBeVisible();

      rerenderList(query);
      expect(skeleton()).not.toBeInTheDocument();
      expect(list()).toBeVisible();
      expect(isDimmed()).toBe(false);
      expect(loaderEvents.at(-1)).toBe(false);
    },
  );

  it('never shows the skeleton when the list arrives within 400 ms', () => {
    const { rerenderList } = renderLoader('search=mira');

    setStore('search=mira&topics=AI');
    wait(300);
    rerenderList('search=mira&topics=AI');
    wait(1000);

    expect(skeleton()).not.toBeInTheDocument();
    expect(list()).toBeVisible();
    expect(isDimmed()).toBe(false);
  });

  it('times the 400 ms from the first change: more changes while it loads do not restart it', () => {
    renderLoader('search=mira');

    setStore('search=m');
    wait(300);
    setStore('search=ma');
    wait(101);

    expect(skeleton()).toBeInTheDocument();
  });

  it('dims first again on the next change after a slow load', () => {
    const { rerenderList } = renderLoader('search=mira');

    setStore('search=mira&topics=AI');
    wait(401);
    rerenderList('search=mira&topics=AI');

    setStore('search=mira&topics=AI&roles=Founder');
    expect(skeleton()).not.toBeInTheDocument();
    expect(isDimmed()).toBe(true);
    wait(401);
    expect(skeleton()).toBeInTheDocument();
  });

  it('sends the progress bar the same calls as before: on at the change, off at the arrival, none at 400 ms', () => {
    const { rerenderList } = renderLoader('search=mira');
    expect(loaderEvents).toEqual([false]);

    setStore('search=mira&topics=AI');
    expect(loaderEvents).toEqual([false, true]);

    wait(401);
    expect(loaderEvents).toEqual([false, true]);

    rerenderList('search=mira&topics=AI');
    expect(loaderEvents).toEqual([false, true, false]);
  });

  it('keeps the list mounted, dimmed and then behind the skeleton, so the mobile filter sheet inside stays open', () => {
    renderLoader('search=mira');
    const shown = list();

    setStore('search=mira&topics=AI');
    expect(list()).toBe(shown);

    wait(401);
    expect(list()).toBe(shown);
  });

  it('dims only the results: the search and the rest of the toolbar stay usable', () => {
    renderLoader('search=mira');

    setStore('search=ada');

    expect(screen.getByRole('textbox', { name: 'search' }).closest('[data-loading]')).toBeNull();
  });

  it('fades the results in after the skeleton, never on the first load', () => {
    const { rerenderList } = renderLoader('search=mira');
    expect(results()).not.toHaveClass('fadeInOnShow');

    setStore('search=mira&topics=AI');
    wait(300);
    rerenderList('search=mira&topics=AI');
    expect(results()).not.toHaveClass('fadeInOnShow');

    setStore('search=mira&topics=Web3');
    wait(401);
    rerenderList('search=mira&topics=Web3');
    expect(results()).toHaveClass('fadeInOnShow');
  });

  describe('with reduced motion on', () => {
    const matchMedia = window.matchMedia;

    beforeEach(() => {
      window.matchMedia = ((query: string) => ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      })) as typeof window.matchMedia;
    });

    afterEach(() => {
      window.matchMedia = matchMedia;
    });

    it('still dims first and waits 400 ms for the skeleton (only the fades are off, in CSS)', () => {
      renderLoader('search=mira');

      setStore('search=mira&topics=AI');
      expect(isDimmed()).toBe(true);
      wait(399);
      expect(skeleton()).not.toBeInTheDocument();
      wait(2);
      expect(skeleton()).toBeInTheDocument();
    });
  });

  it('shows no skeleton and no dimming before the URL sync has read the URL into the store', () => {
    setHydrated(false);
    setStore('collection=founders');

    renderLoader('search=mira');
    wait(1000);

    expect(skeleton()).not.toBeInTheDocument();
    expect(isDimmed()).toBe(false);
  });
});
