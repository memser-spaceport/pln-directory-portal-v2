import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';

import { EVENTS } from '@/utils/constants';
import { useFilterStore } from '@/services/members/store';
import { useMembersFilterHydration } from '@/services/members/useMembersFilterHydration';
import { MembersContentLoader } from '@/components/page/members/MembersContentLoader';

jest.mock('@/components/core/dashboard-pages-layout/ContentPanelSkeletonLoader', () => ({
  ContentPanelSkeletonLoader: () => <div data-testid="panel-skeleton" />,
}));

const setStore = (query: string) => act(() => useFilterStore.getState().setAllParams(new URLSearchParams(query)));
const setHydrated = (isHydrated: boolean) => act(() => useMembersFilterHydration.getState().setHydrated(isHydrated));

const renderLoader = (listQuery: string) => {
  const ui = (query: string) => (
    <MembersContentLoader listSearchParams={Object.fromEntries(new URLSearchParams(query))}>
      <p>members list</p>
    </MembersContentLoader>
  );
  const view = render(ui(listQuery));
  return { rerenderList: (query: string) => view.rerender(ui(query)) };
};

const skeleton = () => screen.queryByTestId('panel-skeleton');
const list = () => screen.getByText('members list');

describe('MembersContentLoader', () => {
  const loaderEvents: boolean[] = [];
  const onLoader = (event: Event) => loaderEvents.push((event as CustomEvent<boolean>).detail);

  beforeAll(() => document.addEventListener(EVENTS.TRIGGER_LOADER, onLoader));
  afterAll(() => document.removeEventListener(EVENTS.TRIGGER_LOADER, onLoader));

  beforeEach(() => {
    loaderEvents.length = 0;
    setStore('search=mira');
    setHydrated(true);
  });

  it('shows the list when it was rendered for the filters in the store', () => {
    renderLoader('search=mira&viewType=list');

    expect(skeleton()).not.toBeInTheDocument();
    expect(list()).toBeVisible();
  });

  it.each([
    ['a rail filter', 'search=mira&topics=AI'],
    ['a pill', 'search=mira&collection=founders'],
    ['the search', 'search=ada'],
    ['the sort', 'search=mira&sort=Name,desc'],
  ])('shows the panel skeleton and the progress bar after %s until the list for it arrives', (_, query) => {
    const { rerenderList } = renderLoader('search=mira');

    setStore(query);
    expect(skeleton()).toBeInTheDocument();
    expect(list()).not.toBeVisible();
    expect(loaderEvents.at(-1)).toBe(true);

    rerenderList(query);
    expect(skeleton()).not.toBeInTheDocument();
    expect(list()).toBeVisible();
    expect(loaderEvents.at(-1)).toBe(false);
  });

  it('keeps the list mounted while it loads, so the mobile filter sheet inside stays open', () => {
    renderLoader('search=mira');
    const shown = list();

    setStore('search=mira&topics=AI');

    expect(list()).toBe(shown);
  });

  it('shows no skeleton before the URL sync has read the URL into the store', () => {
    setHydrated(false);
    setStore('collection=founders');

    renderLoader('search=mira');

    expect(skeleton()).not.toBeInTheDocument();
  });
});
