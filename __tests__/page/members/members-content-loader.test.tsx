import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { EVENTS } from '@/utils/constants';
import { useFilterStore } from '@/services/members/store';
import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';
import { useMembersListRequest } from '@/services/members/useMembersListRequest';
import { toTrackedParamsKey } from '@/components/page/members/MembersContentLoader/utils/toTrackedParamsKey';
import {
  MEMBERS_SKELETON_DELAY_MS,
  MembersContentLoader,
  MembersListResults,
} from '@/components/page/members/MembersContentLoader';

jest.mock('@/components/core/dashboard-pages-layout/ContentPanelSkeletonLoader', () => ({
  ContentPanelSkeletonLoader: ({ withHeader }: { withHeader?: boolean }) => (
    <div data-testid="panel-skeleton" data-with-header={String(withHeader)} />
  ),
}));

const setStore = (query: string) => act(() => useFilterStore.getState().setAllParams(new URLSearchParams(query)));
const setHydrated = (isHydrated: boolean) => act(() => useMembersFilterHydration.getState().setHydrated(isHydrated));
const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));
/** The URL sync writes these params to the URL: the server starts rendering them (the real sync is in members-loader-url-sync). */
const request = (query: string) =>
  act(() => useMembersListRequest.getState().setRequestedKey(toTrackedParamsKey(new URLSearchParams(query))));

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
/** The box the skeleton fades in with (the panel skeleton is mocked inside it). */
const skeletonBox = () => skeleton()?.parentElement as HTMLElement;
/** Chrome cancels the skeleton's fade when reduced motion turns on mid-fade (React has no handler prop for it). */
const skeletonFadeCancelled = () => act(() => void skeletonBox().dispatchEvent(new Event('animationcancel')));
/** The skeleton's fade-in has finished: it covers the results fully. */
const skeletonShown = () => fireEvent.animationEnd(skeletonBox());

describe('MembersContentLoader (LAB-3650: dim at the change, skeleton 400 ms after the URL write)', () => {
  const loaderEvents: boolean[] = [];
  const onLoader = (event: Event) => loaderEvents.push((event as CustomEvent<boolean>).detail);

  beforeAll(() => document.addEventListener(EVENTS.TRIGGER_LOADER, onLoader));
  afterAll(() => document.removeEventListener(EVENTS.TRIGGER_LOADER, onLoader));

  beforeEach(() => {
    jest.useFakeTimers();
    loaderEvents.length = 0;
    useMembersListRequest.setState({ requestedKey: null });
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
    'after %s, dims the old results at once, shows the skeleton 400 ms after the URL write, drops both when the list arrives',
    (_, query) => {
      const { rerenderList } = renderLoader('search=mira');

      setStore(query);
      expect(skeleton()).not.toBeInTheDocument();
      expect(list()).toBeVisible();
      expect(isDimmed()).toBe(true);
      expect(results()).toHaveAttribute('aria-busy', 'true');
      expect(loaderEvents.at(-1)).toBe(true);

      wait(700);
      request(query);
      wait(399);
      expect(skeleton()).not.toBeInTheDocument();
      expect(list()).toBeVisible();

      wait(2);
      expect(skeleton()).toBeInTheDocument();
      skeletonShown();
      expect(list()).not.toBeVisible();

      rerenderList(query);
      expect(list()).toBeVisible();
      skeletonShown(); // its fade-out over the new results
      expect(skeleton()).not.toBeInTheDocument();
      expect(isDimmed()).toBe(false);
      expect(loaderEvents.at(-1)).toBe(false);
    },
  );

  it('shows no skeleton before the URL is written, however long the change waits for it', () => {
    renderLoader('search=mira');

    setStore('search=mira&topics=AI');
    wait(5000);

    expect(skeleton()).not.toBeInTheDocument();
    expect(isDimmed()).toBe(true);
  });

  it('never shows the skeleton when the list arrives within 400 ms of the URL write', () => {
    const { rerenderList } = renderLoader('search=mira');

    setStore('search=mira&topics=AI');
    request('search=mira&topics=AI');
    wait(300);
    rerenderList('search=mira&topics=AI');
    wait(1000);

    expect(skeleton()).not.toBeInTheDocument();
    expect(list()).toBeVisible();
    expect(isDimmed()).toBe(false);
  });

  it('a newer change waits for its own URL write: the 400 ms of the older one stop', () => {
    renderLoader('search=mira');

    setStore('search=m');
    request('search=m');
    wait(300);
    setStore('search=ma');
    wait(200);
    expect(skeleton()).not.toBeInTheDocument();

    request('search=ma');
    wait(401);
    expect(skeleton()).toBeInTheDocument();
  });

  it('dims first again on the next change after a slow load', () => {
    const { rerenderList } = renderLoader('search=mira');

    setStore('search=mira&topics=AI');
    request('search=mira&topics=AI');
    wait(401);
    rerenderList('search=mira&topics=AI');

    setStore('search=mira&topics=AI&roles=Founder');
    request('search=mira&topics=AI&roles=Founder');
    expect(skeleton()).not.toBeInTheDocument();
    expect(isDimmed()).toBe(true);
    wait(401);
    expect(skeleton()).toBeInTheDocument();
  });

  it('sends the progress bar the same calls as before: on at the change, off at the arrival, none at the skeleton', () => {
    const { rerenderList } = renderLoader('search=mira');
    expect(loaderEvents).toEqual([false]);

    setStore('search=mira&topics=AI');
    expect(loaderEvents).toEqual([false, true]);

    request('search=mira&topics=AI');
    wait(401);
    expect(skeleton()).toBeInTheDocument();
    expect(loaderEvents).toEqual([false, true]);

    rerenderList('search=mira&topics=AI');
    expect(loaderEvents).toEqual([false, true, false]);
  });

  it('keeps the list mounted, dimmed and then behind the skeleton, so the cards keep their state', () => {
    renderLoader('search=mira');
    const shown = list();

    setStore('search=mira&topics=AI');
    expect(list()).toBe(shown);

    request('search=mira&topics=AI');
    wait(401);
    expect(list()).toBe(shown);
  });

  it('replaces only the results with the skeleton: the toolbar stays, and a focused search keeps its focus', () => {
    renderLoader('search=mira');
    const search = screen.getByRole('textbox', { name: 'search' });
    act(() => search.focus());

    setStore('search=ada');
    request('search=ada');
    wait(401);

    expect(skeleton()).toBeInTheDocument();
    expect(skeleton()).toHaveAttribute('data-with-header', 'false');
    skeletonShown();
    expect(list()).not.toBeVisible();
    expect(search).toBeVisible();
    expect(document.activeElement).toBe(search);
  });

  it('dims only the results: the search and the rest of the toolbar stay usable', () => {
    renderLoader('search=mira');

    setStore('search=ada');

    expect(screen.getByRole('textbox', { name: 'search' }).closest('[data-loading]')).toBeNull();
  });

  describe('the skeleton fades in over the dimmed results (no empty frame)', () => {
    const slowChange = () => {
      const view = renderLoader('search=mira');
      setStore('search=mira&topics=AI');
      request('search=mira&topics=AI');
      wait(401);
      return view;
    };

    it('keeps the old results on screen, still dimmed, under the skeleton while it fades in', () => {
      slowChange();

      expect(skeleton()).toBeInTheDocument();
      expect(skeletonBox()).toHaveClass('skeleton');
      expect(skeletonBox()).toHaveClass('covering');
      expect(results()).not.toHaveAttribute('hidden');
      expect(list()).toBeVisible();
      expect(isDimmed()).toBe(true);
    });

    it('hides the old results once the skeleton has fully shown, and the skeleton takes their place', () => {
      slowChange();

      skeletonShown();

      expect(results()).toHaveAttribute('hidden');
      expect(list()).not.toBeVisible();
      expect(isDimmed()).toBe(false);
      expect(skeletonBox()).not.toHaveClass('covering');
    });

    it('waits for the skeleton itself: the end of an animation inside it (the shimmer) changes nothing', () => {
      slowChange();

      fireEvent.animationEnd(skeleton() as HTMLElement);

      expect(list()).toBeVisible();
      expect(skeletonBox()).toHaveClass('covering');
    });

    it('goes straight to the new results when the list lands while the skeleton is still fading in', () => {
      const { rerenderList } = slowChange();

      rerenderList('search=mira&topics=AI');

      expect(skeleton()).not.toBeInTheDocument();
      expect(results()).not.toHaveAttribute('hidden');
      expect(list()).toBeVisible();
      expect(isDimmed()).toBe(false);
    });

    it('when the list lands after the skeleton has covered the results, fades it out on top of the new ones', () => {
      const { rerenderList } = slowChange();
      skeletonShown();

      rerenderList('search=mira&topics=AI');

      expect(list()).toBeVisible();
      expect(isDimmed()).toBe(false);
      expect(skeleton()).toBeInTheDocument();
      expect(skeletonBox()).toHaveClass('covering');
      expect(skeletonBox()).toHaveClass('leaving');
      expect(skeletonBox()).not.toHaveAttribute('aria-busy');

      skeletonShown();
      expect(skeleton()).not.toBeInTheDocument();
      expect(list()).toBeVisible();
    });

    it('starts a fresh skeleton for the next slow change, even if the last fade-out never reported its end', () => {
      const { rerenderList } = slowChange();
      skeletonShown();
      rerenderList('search=mira&topics=AI');

      setStore('search=mira&topics=Web3');
      request('search=mira&topics=Web3');
      wait(401);

      expect(skeletonBox()).toHaveClass('covering');
      expect(skeletonBox()).not.toHaveClass('leaving');
      expect(list()).toBeVisible();
      expect(isDimmed()).toBe(true);
    });

    it('under reduced motion, cuts to the skeleton and back: the results hide at once and show at once', () => {
      const matchMedia = window.matchMedia;
      window.matchMedia = ((query: string) => ({ matches: query.includes('prefers-reduced-motion') })) as never;
      try {
        const { rerenderList } = slowChange();

        expect(skeleton()).toBeInTheDocument();
        expect(skeletonBox()).not.toHaveClass('covering');
        expect(list()).not.toBeVisible();
        expect(isDimmed()).toBe(false);

        rerenderList('search=mira&topics=AI');
        expect(skeleton()).not.toBeInTheDocument();
        expect(list()).toBeVisible();
      } finally {
        window.matchMedia = matchMedia;
      }
    });

    it('cuts back to the results when reduced motion is turned on while the skeleton covers them (no fade-out to wait for)', () => {
      const { rerenderList } = slowChange();
      skeletonShown();
      const matchMedia = window.matchMedia;
      window.matchMedia = ((query: string) => ({ matches: query.includes('prefers-reduced-motion') })) as never;
      try {
        rerenderList('search=mira&topics=AI');

        expect(skeleton()).not.toBeInTheDocument();
        expect(list()).toBeVisible();
      } finally {
        window.matchMedia = matchMedia;
      }
    });

    it('drops the fading-out skeleton when its fade is cancelled (reduced motion turned on mid-fade)', () => {
      const { rerenderList } = slowChange();
      skeletonShown();
      rerenderList('search=mira&topics=AI');
      expect(skeletonBox()).toHaveClass('leaving');

      skeletonFadeCancelled();

      expect(skeleton()).not.toBeInTheDocument();
      expect(list()).toBeVisible();
    });

    it('treats a cancelled fade-in as done: the skeleton covers and the results hide', () => {
      slowChange();

      skeletonFadeCancelled();

      expect(list()).not.toBeVisible();
      expect(skeletonBox()).not.toHaveClass('covering');
    });

    it('shows the panel skeleton by default and the one the list passes in its place', () => {
      setStore('search=ada');
      render(
        <MembersContentLoader listSearchParams={{ search: 'mira' }}>
          <MembersListResults skeleton={<div data-testid="grid-skeleton" />}>
            <p>members list</p>
          </MembersListResults>
        </MembersContentLoader>,
      );
      request('search=ada');
      wait(401);

      expect(screen.getByTestId('grid-skeleton')).toBeInTheDocument();
      expect(skeleton()).not.toBeInTheDocument();
    });
  });

  it('shows no skeleton and no dimming before the URL sync has read the URL into the store', () => {
    setHydrated(false);
    setStore('collection=founders');
    request('collection=founders');

    renderLoader('search=mira');
    wait(1000);

    expect(skeleton()).not.toBeInTheDocument();
    expect(isDimmed()).toBe(false);
  });
});
