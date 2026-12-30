'use client';

import { useDebounce } from 'react-use';
import { useSearchParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { ReactNode, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';

import type { FilterStoreHook } from '@/services/filters/types';

/**
 * How the URL gets written, and therefore how back/forward is observed.
 *
 * 'router' — push through the Next router, so a Server Component reading
 *   `searchParams` re-runs and refilters. Required wherever the URL is the data
 *   source (members). Back/forward arrives as a new `useSearchParams` value.
 *
 * 'history' — `history.pushState` only, no RSC round-trip. For lists filtered in
 *   the browser, where the URL is a bookmark rather than a query (teams). Next
 *   never sees these writes, so back/forward has to come from `popstate`.
 */
export type FilterUrlStrategy = 'router' | 'history';

interface Props {
  store: FilterStoreHook;
  /**
   * Param keys this store owns. Everything else in the URL is left as found.
   * Defaults to the store's own `trackedParams`; pass explicitly when a page
   * syncs a different set than it declared.
   */
  trackedParams?: readonly string[];
  strategy?: FilterUrlStrategy;
  debounceTime?: number;
  /**
   * Applied to every URL read into the store (first load and back/forward). When it changes the params, the URL is
   * replaced, not pushed, so Back does not return to the URL it rewrote.
   */
  normalizeParams?: (params: URLSearchParams) => URLSearchParams;
  /**
   * Called with the query string (no `?`) each time this writes the URL, after the push or replace. Under 'router'
   * that is when the server starts rendering for the new params (Members times its loading skeleton from it).
   */
  onUrlWrite?: (search: string) => void;
  /**
   * 'router' only: called each time the URL changes to one this did not write and is about to be read into the store
   * (back/forward, a link), before any normalizing write. One of our own writes landing is not a read (LAB-3651).
   */
  onUrlRead?: () => void;
  /**
   * Shown in the children's place until the URL is read: in the server HTML and the first client render. A rail
   * skeleton here keeps the rail's column in place, so the page does not move right when the rail appears (LAB-3658).
   */
  fallback?: ReactNode;
  children?: ReactNode;
}

/**
 * Two-way binding between a filter store and the URL: hydrates the store from the
 * URL before consumers first paint, then writes changes back, debounced.
 *
 * Children are withheld until hydration, so a rail never renders one frame of
 * "no filters applied" over a filtered URL.
 *
 * Untracked params are always preserved — the URL is rebuilt from the current
 * query string with only `trackedParams` overwritten, never from the store alone.
 * Pages carry params that have nothing to do with filtering (a `?dialog=` deep
 * link, a `?viewType=`), and rebuilding from the store drops them.
 *
 * Replaces six page-specific copies (members, teams, jobs), which had drifted on
 * every one of these points.
 */
export function FilterStoreUrlSync(props: Props) {
  const {
    store,
    trackedParams,
    strategy = 'router',
    debounceTime = 0,
    normalizeParams,
    onUrlWrite,
    onUrlRead,
    fallback = null,
    children,
  } = props;

  const router = useRouter();
  const searchParams = useSearchParams();
  const { params, setAllParams, _clearImmediate } = store();

  const [isHydrated, setIsHydrated] = useState(false);
  const didHydrate = useRef(false);
  /** The page this sync belongs to: Back can fire `popstate` for another page while this one is still mounted. */
  const ownPathname = useRef<string | null>(null);
  const lastWritten = useRef<string | null>(null);
  /**
   * 'router' only: the query strings we pushed or replaced that Next has not committed yet, oldest first. Next commits
   * a push only when its server render arrives, so until then `window.location` and `useSearchParams` still show the
   * old URL, while the store may already hold newer picks (LAB-3651).
   */
  const pendingWrites = useRef<string[]>([]);
  /**
   * 'router' only: the query string Back/Forward moved to, until the URL change it causes is observed. Next drops
   * every pending push on Back/Forward, so that URL is never one of our writes landing, even when its string is equal.
   */
  const traversedTo = useRef<string | null>(null);

  // Memoized so it can't re-create `writeUrl` on every render.
  const keys = useMemo(() => trackedParams ?? store.trackedParams ?? [], [trackedParams, store]);

  /** Reads the URL into the store; returns the query string (no `?`) the store now matches. */
  const readUrl = useCallback(
    (search: string): string => {
      const read = new URLSearchParams(search);
      const normalized = normalizeParams ? normalizeParams(read) : read;
      setAllParams(normalized);

      const normalizedString = normalized.toString();
      if (normalizedString === read.toString()) {
        return normalizedString;
      }

      lastWritten.current = normalizedString;
      const url = normalizedString ? `${window.location.pathname}?${normalizedString}` : window.location.pathname;
      if (strategy === 'history') {
        window.history.replaceState(null, '', url);
      } else {
        pendingWrites.current.push(normalizedString);
        router.replace(url, { scroll: false });
      }
      onUrlWrite?.(normalizedString);
      return normalizedString;
    },
    [normalizeParams, setAllParams, strategy, router, onUrlWrite],
  );

  useLayoutEffect(() => {
    if (didHydrate.current) return;
    didHydrate.current = true;
    ownPathname.current = window.location.pathname;
    readUrl(window.location.search);
    // A one-shot gate, not a cascading render: `didHydrate` makes it unrepeatable,
    // and "the URL has been read into the store" is not a fact the store records.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsHydrated(true);
  }, [readUrl]);

  /*
    Back/forward under 'router'.

    Keyed to the URL *string* changing, not to `searchParams` identity, and not
    re-run on our own renders. This component subscribes to the whole store (the
    write side needs `params`), so it re-renders on every filter change — reseeding
    on each of those would fight the user's own edit and, with a fresh
    `URLSearchParams` each pass, spin. The old hydrators dodged this only by
    subscribing through a selector, which a merged component can't do.
  */
  const urlString = searchParams.toString();
  const lastObservedUrl = useRef<string | null>(null);

  useLayoutEffect(() => {
    if (!isHydrated || strategy !== 'router') return;

    if (lastObservedUrl.current === null || lastObservedUrl.current === urlString) {
      lastObservedUrl.current = urlString;
      return;
    }

    lastObservedUrl.current = urlString;
    const traversed = traversedTo.current;
    traversedTo.current = null;

    // One of our own writes landed. The store already holds it, or newer picks made while it loaded: reading it back
    // would drop those picks (LAB-3651). The writes before it were superseded (Next drops an older pending push).
    const own = urlString === traversed ? -1 : pendingWrites.current.lastIndexOf(urlString);
    if (own !== -1) {
      pendingWrites.current = pendingWrites.current.slice(own + 1);
      return;
    }

    // A URL we did not write, or Back/Forward: any push still pending is dropped by it.
    pendingWrites.current = [];
    // The URL is this one now, so the next write compares with it: re-picking the filters Back left is a new push.
    onUrlRead?.();
    lastWritten.current = readUrl(urlString);
  }, [isHydrated, strategy, urlString, readUrl, onUrlRead]);

  // Back/Forward under 'router': remember where it went, so its URL is read even when it equals a pending write. When
  // the query is the one on screen (the entries differ in their `#hash`), `useSearchParams` does not change and the
  // effect above never runs, so the URL is read here (LAB-3825).
  useLayoutEffect(() => {
    if (!isHydrated || strategy !== 'router') return;

    const onPopState = (event: PopStateEvent) => {
      const search = new URLSearchParams(window.location.search).toString();
      if (search !== lastObservedUrl.current) {
        traversedTo.current = search;
        return;
      }
      // A same-page `#hash` link also fires popstate. Its entry lacks Next's state, so Next drops no pending push.
      if (!event.state?.__NA || window.location.pathname !== ownPathname.current) return;

      traversedTo.current = null;
      pendingWrites.current = [];
      onUrlRead?.();
      lastWritten.current = readUrl(window.location.search);
    };
    window.addEventListener('popstate', onPopState);

    return () => window.removeEventListener('popstate', onPopState);
  }, [isHydrated, strategy, readUrl, onUrlRead]);

  useLayoutEffect(() => {
    if (!isHydrated || strategy !== 'history') return;

    const onPopState = () => {
      lastWritten.current = readUrl(window.location.search);
    };
    window.addEventListener('popstate', onPopState);

    return () => window.removeEventListener('popstate', onPopState);
  }, [isHydrated, strategy, readUrl]);

  const writeUrl = useCallback(() => {
    // Build on the last URL we asked for, not the one on screen: under 'router' a pending push has not reached
    // `window.location` yet, and building on the old URL would undo the picks it carries (LAB-3651).
    const pending = pendingWrites.current;
    const current =
      strategy === 'router' && pending.length > 0
        ? pending[pending.length - 1]
        : window.location.search.replace(/^\?/, '');
    const next = new URLSearchParams(current);

    keys.forEach((key) => {
      const value = params.get(key);
      if (value !== null && value !== '') {
        next.set(key, value);
      } else {
        next.delete(key);
      }
    });

    const nextString = next.toString();

    // Unchanged (the first pass included, where the store was just seeded from
    // this same URL), or already written — either way it would only add history noise.
    if (nextString === current || nextString === lastWritten.current) {
      return;
    }

    lastWritten.current = nextString;
    const url = nextString ? `${window.location.pathname}?${nextString}` : window.location.pathname;

    // The same query in another encoding (a link with a raw `|`): no filter changed, so no new history entry, which
    // Back would have to pass, and no list to load (LAB-3825).
    if (nextString === new URLSearchParams(current).toString()) {
      window.history.replaceState(null, '', `${url}${window.location.hash}`);
      return;
    }

    if (strategy === 'history') {
      window.history.pushState(null, '', url);
    } else {
      // A push back to the URL on screen supersedes the pending ones, and its landing changes no search params, so
      // nothing would ever take it off the list.
      const onScreen = new URLSearchParams(window.location.search).toString();
      pendingWrites.current = nextString === onScreen ? [] : [...pendingWrites.current, nextString];
      router.push(url, { scroll: false });
    }
    onUrlWrite?.(nextString);
  }, [params, keys, strategy, router, onUrlWrite]);

  // Clearing, or removing one applied filter, is one deliberate action; it shouldn't wait out the typing debounce.
  useDebounce(
    () => {
      if (!isHydrated) return;
      writeUrl();
    },
    _clearImmediate ? 0 : debounceTime,
    [params, _clearImmediate, isHydrated],
  );

  if (!isHydrated) return <>{fallback}</>;

  return <>{children}</>;
}
