/**
 * LAB-3653: the focus-areas counts are keyed by the filters, so every filter change starts a new query. Without
 * placeholder data that query had no data again, `isLoading` went true and FiltersContent swapped the whole panel (the
 * rail at 1024+ and the phone sheet body) for the skeleton until the counts came back: the sheet shrank by 65px.
 * The panel must stay, with the last counts, while the new ones load; a first load with no data still shows the
 * skeleton.
 */
import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { ITeamsSearchParams, ITeamFilterSelectedItems } from '@/types/teams.types';

// The real React Query: the global mock in jest.setup.js would hide the loading state this is about.
jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));
jest.mock('next/server', () => ({ NextResponse: {}, NextRequest: class {} }));

type Deferred<T> = { params: unknown; resolve: (value: T) => void };
type FocusAreas = { data: { uid: string; title: string }[] };
const focusAreaRequests: Deferred<FocusAreas>[] = [];
const filtersRequests: Deferred<unknown>[] = [];

const deferred = <T,>(list: Deferred<T>[], params?: unknown) =>
  new Promise<T>((resolve) => list.push({ params, resolve }));

jest.mock('@/app/teams/(teams-page)/teamsApi', () => ({
  fetchFiltersData: () => deferred(filtersRequests),
  fetchFocusAreas: (params: unknown) => deferred(focusAreaRequests, params),
  fetchMembershipSource: () => Promise.resolve({ data: [] }),
  fetchIndustryTags: () => Promise.resolve({ data: [] }),
  fetchFundingStages: () => Promise.resolve({ data: [] }),
  fetchCommunityAffiliations: () => Promise.resolve({ data: [] }),
}));

// The panel: shows which counts and which filters it was given.
jest.mock('@/components/page/teams/TeamsFilterWrapper', () => ({
  TeamsFilterWrapper: ({
    filterValues,
    searchParams,
  }: {
    filterValues: ITeamFilterSelectedItems;
    searchParams: ITeamsSearchParams;
  }) => (
    <section data-testid="teams-filter-panel">
      <span data-testid="focus-areas">
        {(filterValues.focusAreas.rawData as { title: string }[]).map((area) => area.title).join(',')}
      </span>
      <span data-testid="tags-param">{searchParams.tags ?? ''}</span>
    </section>
  ),
}));
jest.mock('@/components/page/teams/TeamsSkeleton', () => ({
  TeamsFiltersSkeleton: () => <div data-testid="teams-filters-skeleton" />,
}));
jest.mock('@/components/core/error', () => ({ __esModule: true, default: () => <div>ERROR</div> }));

import FiltersContent from '@/app/teams/(teams-page)/@filters/FiltersContent';

const FILTERS = { tags: [], fundingStage: [], membershipSources: [], technology: [], askTags: [] };

const setup = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = (searchParams: Partial<ITeamsSearchParams>) => (
    <QueryClientProvider client={client}>
      <FiltersContent searchParams={searchParams as ITeamsSearchParams} userInfo={undefined} />
    </QueryClientProvider>
  );
  return { client, view };
};

/** React Query notifies observers on a 0 ms timer: let a few macrotasks run so the render shows the cache. */
const settle = () =>
  act(async () => {
    for (let i = 0; i < 5; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
  });

const answerOldest = async <T,>(list: Deferred<T>[], value: T) => {
  const next = list.shift();
  if (!next) throw new Error('no request is waiting');
  await act(async () => next.resolve(value));
  await settle();
};

const panel = () => screen.queryByTestId('teams-filter-panel');
const skeleton = () => screen.queryByTestId('teams-filters-skeleton');

afterEach(() => {
  focusAreaRequests.length = 0;
  filtersRequests.length = 0;
});

describe('Teams FiltersContent while the filter values load (LAB-3653)', () => {
  it('shows the skeleton on a first load with no data, then the panel', async () => {
    const { client, view } = setup();
    render(view({}));
    await settle();

    expect(skeleton()).toBeInTheDocument();
    expect(panel()).not.toBeInTheDocument();

    await answerOldest(filtersRequests, FILTERS);
    // The focus-areas counts are still loading: still no data, so still the skeleton.
    expect(skeleton()).toBeInTheDocument();
    expect(panel()).not.toBeInTheDocument();

    await answerOldest(focusAreaRequests, { data: [{ uid: 'fa1', title: 'Old counts' }] });
    expect(skeleton()).not.toBeInTheDocument();
    expect(screen.getByTestId('focus-areas')).toHaveTextContent('Old counts');
    client.clear();
  });

  it('keeps the panel with the last counts while a filter change loads the new ones', async () => {
    const { client, view } = setup();
    const { rerender } = render(view({}));
    await answerOldest(filtersRequests, FILTERS);
    await answerOldest(focusAreaRequests, { data: [{ uid: 'fa1', title: 'Old counts' }] });
    expect(panel()).toBeInTheDocument();

    // Tick a filter: a new focus-areas key, whose request stays pending.
    rerender(view({ tags: 'AI' }));
    await settle();
    expect(focusAreaRequests).toHaveLength(1);
    expect(focusAreaRequests[0].params).toEqual({ tags: 'AI' });

    expect(skeleton()).not.toBeInTheDocument();
    expect(panel()).toBeInTheDocument();
    expect(screen.getByTestId('focus-areas')).toHaveTextContent('Old counts');
    // The panel already shows the new filters (the ticked box stays ticked).
    expect(screen.getByTestId('tags-param')).toHaveTextContent('AI');

    // The new counts land in the same panel.
    await answerOldest(focusAreaRequests, { data: [{ uid: 'fa1', title: 'New counts' }] });
    expect(skeleton()).not.toBeInTheDocument();
    expect(screen.getByTestId('focus-areas')).toHaveTextContent('New counts');
    client.clear();
  });
});
