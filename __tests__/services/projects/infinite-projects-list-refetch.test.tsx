/**
 * LAB-3659: `/projects` refetched its list and refreshed about once a second while idle. The server renders page 1
 * from the URL and hands it to the list hook with the URL's `searchParams`, a new object on every server render. An
 * effect keyed on that object refetched the list through a server action; for a signed-out visitor the proxy's cookie
 * write marks every action as revalidating, Next refreshes the page, a new `searchParams` object arrives, and the
 * effect ran again. The hook must fetch only what the server did not render: the next pages, on scroll.
 */
import type { ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query';

import { useInfiniteProjectsList } from '@/services/projects/hooks/useInfiniteProjectsList';
import { ITEMS_PER_PAGE } from '@/utils/constants';

// jest.setup.js mocks useQueryClient; this hook needs the real client.
jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { error: jest.fn() } }));

const TOTAL = ITEMS_PER_PAGE * 3;
const projectsPage = (prefix: string, page: number) =>
  Array.from({ length: ITEMS_PER_PAGE }, (_, i) => ({ id: `${prefix}-${page}-${i}`, name: `${prefix} ${page}.${i}` }));

const mockGetAllProjects = jest.fn(async (query: Record<string, unknown>, page: number) => ({
  data: {
    formattedData: projectsPage(query.name__icontains ? `api-${query.name__icontains}` : 'api', page),
    totalProjects: TOTAL,
  },
}));
jest.mock('@/app/actions/projects.actions', () => ({
  getAllProjects: (query: Record<string, unknown>, page: number) => mockGetAllProjects(query, page),
}));

type Props = { searchParams: Record<string, string>; items: ReturnType<typeof projectsPage> };

let client: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

// React Query notifies observers on a 0 ms timer: let fetches start and land before asserting.
const settle = () =>
  act(async () => {
    for (let i = 0; i < 5; i++) await new Promise((resolve) => setTimeout(resolve, 0));
  });

function renderList(initial: Props) {
  return renderHook(
    ({ searchParams, items }: Props) =>
      useInfiniteProjectsList({ searchParams }, { initialData: { items: items as never, total: TOTAL } }),
    { wrapper, initialProps: initial },
  );
}

const pagesRequested = () => mockGetAllProjects.mock.calls.map(([, page]) => page);

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  mockGetAllProjects.mockClear();
});

afterEach(() => {
  client.clear();
  jest.restoreAllMocks();
  focusManager.setFocused(undefined);
});

describe('useInfiniteProjectsList (LAB-3659)', () => {
  it('does not refetch when a server refresh hands it a new searchParams object with the same values', async () => {
    const serverPage = projectsPage('server', 1);
    const { result, rerender } = renderList({ searchParams: {}, items: serverPage });
    await settle();

    // Each server refresh: a new searchParams object and a new page-1 array, same values.
    for (let refresh = 0; refresh < 3; refresh++) {
      rerender({ searchParams: {}, items: [...serverPage] });
      await settle();
    }

    expect(pagesRequested()).toEqual([]);
    expect(result.current.data).toHaveLength(ITEMS_PER_PAGE);
    expect(result.current.hasNextPage).toBe(true);
  });

  it("a filter change shows the server's list for the new filters and fetches no copy of it", async () => {
    const { result, rerender } = renderList({ searchParams: {}, items: projectsPage('server', 1) });
    await settle();

    // The filter change: the server renders the new filters' page 1 and passes it with the new searchParams.
    rerender({ searchParams: { searchBy: 'lab' }, items: projectsPage('server-lab', 1) });
    await settle();
    // ...and the refresh after it hands the same filters over again.
    rerender({ searchParams: { searchBy: 'lab' }, items: projectsPage('server-lab', 1) });
    await settle();

    expect(pagesRequested()).toEqual([]);
    expect(result.current.data[0]).toMatchObject({ id: 'server-lab-1-0' });

    // The next page is the new filters' page 2, fetched once.
    await act(async () => {
      await result.current.fetchNextPage();
    });
    await settle();
    expect(pagesRequested()).toEqual([2]);
    expect(mockGetAllProjects.mock.calls[0][0]).toMatchObject({ name__icontains: 'lab' });
    expect(result.current.data).toHaveLength(ITEMS_PER_PAGE * 2);
    expect(result.current.data[ITEMS_PER_PAGE]).toMatchObject({ id: 'api-lab-2-0' });
  });

  it('infinite scroll loads page 2 after the server page, then page 3', async () => {
    const { result } = renderList({ searchParams: {}, items: projectsPage('server', 1) });
    await settle();

    await act(async () => {
      await result.current.fetchNextPage();
    });
    await settle();
    expect(pagesRequested()).toEqual([2]);
    expect(result.current.data).toHaveLength(ITEMS_PER_PAGE * 2);
    expect(result.current.data[0]).toMatchObject({ id: 'server-1-0' });
    expect(result.current.data[ITEMS_PER_PAGE]).toMatchObject({ id: 'api-2-0' });

    await act(async () => {
      await result.current.fetchNextPage();
    });
    await settle();
    expect(pagesRequested()).toEqual([2, 3]);
    expect(result.current.data).toHaveLength(ITEMS_PER_PAGE * 3);
    expect(result.current.data[ITEMS_PER_PAGE * 2]).toMatchObject({ id: 'api-3-0' });
  });

  it('does not refetch the list when the tab is focused again after it went stale', async () => {
    renderList({ searchParams: {}, items: projectsPage('server', 1) });
    await settle();

    const now = Date.now();
    jest.spyOn(Date, 'now').mockReturnValue(now + 31000);
    act(() => focusManager.setFocused(false));
    act(() => focusManager.setFocused(true));
    await settle();

    expect(pagesRequested()).toEqual([]);
  });

  it("coming back to the list shows the server's new page 1, not the list cached on the way out", async () => {
    // E.g. a project deleted, then router.push('/projects') a few seconds later.
    const first = renderList({ searchParams: {}, items: projectsPage('server-old', 1) });
    await settle();
    await act(async () => {
      await first.result.current.fetchNextPage();
    });
    await settle();
    first.unmount();
    await settle();
    mockGetAllProjects.mockClear();

    const back = renderList({ searchParams: {}, items: projectsPage('server-new', 1) });
    await settle();

    expect(back.result.current.data[0]).toMatchObject({ id: 'server-new-1-0' });
    expect(back.result.current.data).toHaveLength(ITEMS_PER_PAGE);
    expect(pagesRequested()).toEqual([]);
  });

  it("a filter and back to the full list shows the server's new full list", async () => {
    const { result, rerender } = renderList({ searchParams: {}, items: projectsPage('server-old', 1) });
    await settle();

    rerender({ searchParams: { searchBy: 'lab' }, items: projectsPage('server-lab', 1) });
    await settle();
    rerender({ searchParams: {}, items: projectsPage('server-new', 1) });
    await settle();

    expect(result.current.data[0]).toMatchObject({ id: 'server-new-1-0' });
    expect(pagesRequested()).toEqual([]);
  });
});
