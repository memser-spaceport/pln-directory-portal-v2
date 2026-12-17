import { create } from 'zustand';

export interface ListUrlRequest {
  /** The page the URL was pushed for, without a trailing slash. */
  pathname: string;
  /** The pushed query string, without `?`. */
  search: string;
}

interface ListUrlRequestState {
  /** The last list URL a page pushed and has not seen render yet; `null` once it has (or after Back/Forward). */
  request: ListUrlRequest | null;
}

/**
 * Which list URL was last pushed with `router.push`, for pages whose list the server renders from the URL (Projects,
 * LAB-3653). Next gives no signal that a push has started, so the pages that push record it here, and the page's loader
 * dims the list until a render for that URL arrives.
 */
export const useListUrlRequest = create<ListUrlRequestState>(() => ({ request: null }));

/** Records a pushed list URL: its server render has started. */
export function requestListUrl(pathname: string, search: string) {
  useListUrlRequest.setState({ request: { pathname: pathname.replace(/\/+$/, '') || '/', search } });
}

/** Forgets the pushed URL: its list has arrived, or the viewer left it (Back/Forward, another visit). */
export function clearListUrlRequest() {
  if (useListUrlRequest.getState().request !== null) {
    useListUrlRequest.setState({ request: null });
  }
}
