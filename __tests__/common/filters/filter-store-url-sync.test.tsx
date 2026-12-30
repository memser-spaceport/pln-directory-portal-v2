import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';

import { createFilterStore } from '@/services/filters';
import { FilterStoreUrlSync } from '@/components/common/filters/FilterStoreUrlSync';

// The Node build, which the server runs; jsdom would resolve the browser build, which needs MessageChannel.
const { renderToString } = require('react-dom/server.node');

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockRefresh = jest.fn();
let currentSearch = '';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, refresh: mockRefresh }),
  useSearchParams: () => new URLSearchParams(currentSearch),
}));

const useTestStore = createFilterStore({
  namespace: 'url-sync-test',
  trackedParams: ['search', 'createdBy', 'sort'],
});

const setLocation = (search: string) => {
  currentSearch = search;
  window.history.replaceState(null, '', search ? `/list?${search}` : '/list');
};

const flush = (ms = 300) => act(() => jest.advanceTimersByTime(ms));

describe('FilterStoreUrlSync', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    setLocation('');
    act(() => useTestStore.getState().setAllParams(new URLSearchParams()));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('hydrates the store from the URL before children render', () => {
    setLocation('search=matcher&createdBy=Nina%20Chen');

    render(
      <FilterStoreUrlSync store={useTestStore}>
        <span>child</span>
      </FilterStoreUrlSync>,
    );

    expect(screen.getByText('child')).toBeInTheDocument();
    expect(useTestStore.getState().params.get('search')).toBe('matcher');
    expect(useTestStore.getState().params.get('createdBy')).toBe('Nina Chen');
  });

  // LAB-3658: the server HTML holds the fallback (a rail skeleton) in the children's place, not nothing.
  it('shows its fallback until the URL is read, then the children', () => {
    const ui = (
      <FilterStoreUrlSync store={useTestStore} fallback={<p>Rail skeleton</p>}>
        <p>Filter rail</p>
      </FilterStoreUrlSync>
    );
    const html = renderToString(ui);
    expect(html).toContain('Rail skeleton');
    expect(html).not.toContain('Filter rail');

    render(ui);
    expect(screen.getByText('Filter rail')).toBeInTheDocument();
    expect(screen.queryByText('Rail skeleton')).not.toBeInTheDocument();
  });

  it('renders nothing before the URL is read when it has no fallback', () => {
    expect(
      renderToString(
        <FilterStoreUrlSync store={useTestStore}>
          <p>Filter rail</p>
        </FilterStoreUrlSync>,
      ),
    ).toBe('');
  });

  it('does not write back the URL it was just seeded from', () => {
    setLocation('search=matcher');
    render(<FilterStoreUrlSync store={useTestStore} />);

    flush();

    expect(mockPush).not.toHaveBeenCalled();
  });

  it('defaults its tracked keys to the ones the store declared', () => {
    render(<FilterStoreUrlSync store={useTestStore} />);

    act(() => useTestStore.getState().setParam('sort', 'name'));
    flush();

    expect(mockPush).toHaveBeenCalledWith('/list?sort=name', { scroll: false });
  });

  it('preserves untracked params instead of rebuilding the URL from the store', () => {
    setLocation('dialog=addAiApp');
    render(<FilterStoreUrlSync store={useTestStore} />);

    act(() => useTestStore.getState().setParam('search', 'matcher'));
    flush();

    const [url] = mockPush.mock.calls[0];
    expect(url).toContain('dialog=addAiApp');
    expect(url).toContain('search=matcher');
  });

  it('drops a tracked param from the URL once it leaves the store', () => {
    setLocation('search=matcher&dialog=addAiApp');
    render(<FilterStoreUrlSync store={useTestStore} />);

    act(() => useTestStore.getState().setParam('search', undefined));
    flush();

    expect(mockPush).toHaveBeenCalledWith('/list?dialog=addAiApp', { scroll: false });
  });

  it('honours an explicit tracked list over the store’s own', () => {
    render(<FilterStoreUrlSync store={useTestStore} trackedParams={['search']} />);

    act(() => useTestStore.getState().setParam('sort', 'name'));
    flush(1000);

    expect(mockPush).not.toHaveBeenCalled();
  });

  it('waits out the debounce for ordinary changes', () => {
    render(<FilterStoreUrlSync store={useTestStore} debounceTime={700} />);

    act(() => useTestStore.getState().setParam('search', 'matcher'));
    flush(300);
    expect(mockPush).not.toHaveBeenCalled();

    flush(400);
    expect(mockPush).toHaveBeenCalledTimes(1);
  });

  // LAB-3672: a clear is one push, like any other change; the push renders the list again on the server.
  it('syncs a clear immediately, with one push and no refresh', () => {
    setLocation('search=matcher');
    act(() => useTestStore.getState().setAllParams(new URLSearchParams({ search: 'matcher' })));
    render(<FilterStoreUrlSync store={useTestStore} debounceTime={700} />);

    act(() => useTestStore.getState().clearParams());
    act(() => jest.advanceTimersByTime(0));

    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it('sends nothing for a clear that leaves the URL as it is', () => {
    setLocation('viewType=list');
    render(<FilterStoreUrlSync store={useTestStore} debounceTime={700} />);

    act(() => useTestStore.getState().clearParams());
    act(() => jest.advanceTimersByTime(0));

    expect(mockPush).not.toHaveBeenCalled();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it('pushes a filter again after Back left it (LAB-3650)', () => {
    const view = render(<FilterStoreUrlSync store={useTestStore} />);

    act(() => useTestStore.getState().setParam('search', 'matcher'));
    flush();
    expect(mockPush).toHaveBeenCalledTimes(1);
    // The push lands, then Back returns to the bare URL: Next hands down new search params.
    setLocation('search=matcher');
    view.rerender(<FilterStoreUrlSync store={useTestStore} />);
    setLocation('');
    view.rerender(<FilterStoreUrlSync store={useTestStore} />);
    expect(useTestStore.getState().params.get('search')).toBeNull();

    act(() => useTestStore.getState().setParam('search', 'matcher'));
    flush();

    expect(mockPush).toHaveBeenCalledTimes(2);
    expect(mockPush).toHaveBeenLastCalledWith('/list?search=matcher', { scroll: false });
  });

  /*
    LAB-3651: under 'router' Next commits a push only when its server render arrives. Until then `useSearchParams` and
    `window.location` still show the old URL (the push mock changes neither), while the store already holds newer picks.
  */
  describe('picks made while a push loads (LAB-3651)', () => {
    const ui = () => <FilterStoreUrlSync store={useTestStore} debounceTime={700} />;
    /** Next commits a navigation: the URL and `useSearchParams` change together. */
    const commit = (view: ReturnType<typeof render>, search: string) => {
      setLocation(search);
      view.rerender(ui());
    };
    const pushed = () => mockPush.mock.calls.map(([url]) => url);

    it('keeps a pick made before the earlier push lands, and pushes both', () => {
      const view = render(ui());

      act(() => useTestStore.getState().setParam('createdBy', 'Nina'));
      flush(700);
      expect(pushed()).toEqual(['/list?createdBy=Nina']);

      flush(300);
      act(() => useTestStore.getState().setParam('sort', 'name'));
      flush(200);
      commit(view, 'createdBy=Nina'); // the first push lands inside the second pick's debounce

      expect(useTestStore.getState().params.toString()).toBe('createdBy=Nina&sort=name');
      flush(500);
      expect(pushed()).toEqual(['/list?createdBy=Nina', '/list?createdBy=Nina&sort=name']);

      commit(view, 'createdBy=Nina&sort=name');
      flush(1000);
      expect(useTestStore.getState().params.toString()).toBe('createdBy=Nina&sort=name');
      expect(mockPush).toHaveBeenCalledTimes(2);
    });

    it('still reads a URL it did not write (Back) into the store', () => {
      const view = render(ui());
      act(() => useTestStore.getState().setParam('createdBy', 'Nina'));
      flush(700);
      flush(300);
      act(() => useTestStore.getState().setParam('sort', 'name'));
      flush(200);
      commit(view, 'createdBy=Nina');
      flush(500);
      commit(view, 'createdBy=Nina&sort=name');

      commit(view, 'createdBy=Nina'); // Back

      expect(useTestStore.getState().params.toString()).toBe('createdBy=Nina');
      flush(1000);
      expect(mockPush).toHaveBeenCalledTimes(2);
    });

    it('writes an unpick made while the push loads, so the push landing cannot bring the filter back', () => {
      const view = render(ui());
      act(() => useTestStore.getState().setParam('createdBy', 'Nina'));
      flush(700);

      act(() => useTestStore.getState().setParam('createdBy', undefined));
      flush(700);
      expect(pushed()).toEqual(['/list?createdBy=Nina', '/list']);

      // Back to a URL that the dropped push once asked for is still a read.
      commit(view, 'createdBy=Nina');
      expect(useTestStore.getState().params.get('createdBy')).toBe('Nina');
    });

    it('does not read back its own normalizing replace when it lands', () => {
      setLocation('search=matcher&junk=1');
      const normalizeParams = (params: URLSearchParams) => {
        const next = new URLSearchParams(params);
        next.delete('junk');
        return next;
      };
      const onUrlRead = jest.fn();
      const view = render(
        <FilterStoreUrlSync
          store={useTestStore}
          debounceTime={700}
          normalizeParams={normalizeParams}
          onUrlRead={onUrlRead}
        />,
      );
      expect(mockReplace).toHaveBeenCalledWith('/list?search=matcher', { scroll: false });

      act(() => useTestStore.getState().setParam('sort', 'name'));
      setLocation('search=matcher');
      view.rerender(
        <FilterStoreUrlSync
          store={useTestStore}
          debounceTime={700}
          normalizeParams={normalizeParams}
          onUrlRead={onUrlRead}
        />,
      );

      expect(onUrlRead).not.toHaveBeenCalled();
      expect(useTestStore.getState().params.get('sort')).toBe('name');
      flush(700);
      expect(pushed()).toEqual(['/list?search=matcher&sort=name']);
    });
  });

  // LAB-3825: the entry behind can hold the query already on screen (a `#hash` entry), so nothing changes for
  // `useSearchParams`, and only `popstate` tells of the Back.
  describe('Back before the list of a push has loaded, to an entry with the same query (LAB-3825)', () => {
    const onUrlRead = jest.fn();
    const ui = () => <FilterStoreUrlSync store={useTestStore} debounceTime={700} onUrlRead={onUrlRead} />;
    /** `state` as Next leaves it on its own entries; a plain `#hash` link makes an entry, and a popstate, without one. */
    const popstate = (state: unknown = { __NA: true }) =>
      act(() => void window.dispatchEvent(new PopStateEvent('popstate', { state })));
    const store = () => useTestStore.getState().params.toString();
    const pushed = () => mockPush.mock.calls.map(([url]) => url);

    it('reads the URL again, and pushes the same pick again', () => {
      setLocation('search=matcher');
      render(ui());
      act(() => useTestStore.getState().setParam('sort', 'name'));
      flush(700);
      expect(pushed()).toEqual(['/list?search=matcher&sort=name']);

      popstate();

      expect(store()).toBe('search=matcher');
      expect(onUrlRead).toHaveBeenCalledTimes(1);
      flush(1000);
      expect(mockPush).toHaveBeenCalledTimes(1);

      // The next write is built on this URL, not on the push that Back dropped.
      act(() => useTestStore.getState().setParam('sort', 'name'));
      flush(700);
      expect(pushed()).toEqual(['/list?search=matcher&sort=name', '/list?search=matcher&sort=name']);
    });

    it('drops a pick that still waits out the debounce', () => {
      setLocation('search=matcher');
      render(ui());
      act(() => useTestStore.getState().setParam('sort', 'name'));
      flush(300);

      popstate();
      flush(1000);

      expect(store()).toBe('search=matcher');
      expect(mockPush).not.toHaveBeenCalled();
    });

    it('keeps the pick at a `#hash` link, whose popstate drops no push', () => {
      setLocation('search=matcher');
      const view = render(ui());
      act(() => useTestStore.getState().setParam('sort', 'name'));
      flush(700);

      popstate(null);
      expect(store()).toBe('search=matcher&sort=name');

      setLocation('search=matcher&sort=name');
      view.rerender(ui());
      expect(store()).toBe('search=matcher&sort=name');
      expect(onUrlRead).not.toHaveBeenCalled();
    });

    it('leaves the filters alone when Back goes to another page', () => {
      setLocation('');
      render(ui());
      act(() => useTestStore.getState().setParam('sort', 'name'));
      flush(700);

      window.history.replaceState(null, '', '/elsewhere');
      popstate();

      expect(store()).toBe('sort=name');
      expect(onUrlRead).not.toHaveBeenCalled();
    });
  });

  describe.each(['router', 'history'] as const)(
    'a URL that differs only in its encoding, %s (LAB-3825)',
    (strategy) => {
      it.each(['search=a|b', 'search=a|b&sort=x,y', 'search=a%20b'])('rewrites %s in place, once', (search) => {
        setLocation(search);
        window.history.replaceState(null, '', `/list?${search}#part`);
        const pushState = jest.spyOn(window.history, 'pushState');
        const replaceState = jest.spyOn(window.history, 'replaceState');
        const onUrlWrite = jest.fn();
        render(<FilterStoreUrlSync store={useTestStore} strategy={strategy} onUrlWrite={onUrlWrite} />);

        flush(1000);

        const written = `?${new URLSearchParams(search)}`;
        expect(replaceState.mock.calls).toEqual([[null, '', `/list${written}#part`]]);
        expect(window.location.search).toBe(written);
        // No new history entry, and no list to load.
        expect(pushState).not.toHaveBeenCalled();
        expect(mockPush).not.toHaveBeenCalled();
        expect(mockReplace).not.toHaveBeenCalled();
        expect(onUrlWrite).not.toHaveBeenCalled();
        pushState.mockRestore();
        replaceState.mockRestore();
      });
    },
  );

  describe('history strategy', () => {
    it('writes with pushState and never touches the router', () => {
      const pushState = jest.spyOn(window.history, 'pushState');
      render(<FilterStoreUrlSync store={useTestStore} strategy="history" />);

      act(() => useTestStore.getState().setParam('search', 'matcher'));
      flush();

      expect(mockPush).not.toHaveBeenCalled();
      expect(pushState).toHaveBeenCalledWith(null, '', '/list?search=matcher');
      pushState.mockRestore();
    });

    it('re-reads the URL on popstate, since the router never sees its writes', () => {
      render(<FilterStoreUrlSync store={useTestStore} strategy="history" />);

      setLocation('search=from-back-button');
      act(() => {
        window.dispatchEvent(new PopStateEvent('popstate'));
      });

      expect(useTestStore.getState().params.get('search')).toBe('from-back-button');
    });

    it('pushes a filter again after Back left it (LAB-3650)', () => {
      const pushState = jest.spyOn(window.history, 'pushState');
      render(<FilterStoreUrlSync store={useTestStore} strategy="history" />);

      act(() => useTestStore.getState().setParam('search', 'matcher'));
      flush();
      expect(pushState).toHaveBeenCalledTimes(1);

      setLocation('');
      act(() => {
        window.dispatchEvent(new PopStateEvent('popstate'));
      });
      act(() => useTestStore.getState().setParam('search', 'matcher'));
      flush();

      expect(pushState).toHaveBeenCalledTimes(2);
      expect(pushState).toHaveBeenLastCalledWith(null, '', '/list?search=matcher');
      pushState.mockRestore();
    });
  });
});
