'use client';

import { useEffect } from 'react';

import { PAGE_ROUTES } from '@/utils/constants';
import { clearListUrlRequest, useListUrlRequest } from '@/services/filters/listUrlRequest';

import { toProjectsViewType } from './projectsViewType';

type ListSearchParams = Record<string, string | string[] | undefined>;

/** The params that pick the list, in a stable order; `viewType` only lays it out, so it is left out unless asked for. */
export function toProjectsListKey(params: URLSearchParams | ListSearchParams, { withView = false } = {}): string {
  const entries: [string, string][] = [];
  const add = (key: string, value: string | string[] | undefined) => {
    if (value === undefined || value === '' || (!withView && key === 'viewType')) return;
    entries.push([key, Array.isArray(value) ? value.join(',') : value]);
  };
  if (params instanceof URLSearchParams) params.forEach((value, key) => add(key, value));
  else Object.entries(params).forEach(([key, value]) => add(key, value));
  entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return new URLSearchParams(entries).toString();
}

/** The list URL pushed on this page that has not rendered yet, if any. */
function usePendingProjectsRequest() {
  return useListUrlRequest((state) => (state.request?.pathname === PAGE_ROUTES.PROJECTS ? state.request.search : null));
}

/**
 * The Grid/List choice on screen: the one just picked, before the server's render for it arrives, so the toggle
 * answers at once (LAB-3653); the URL's otherwise. Grid for a value that is not an option.
 */
export function useProjectsViewType(listSearchParams: ListSearchParams): string {
  const pending = usePendingProjectsRequest();
  const viewType = pending === null ? listSearchParams?.viewType : new URLSearchParams(pending).get('viewType');
  return toProjectsViewType(viewType);
}

/**
 * The loading signals of the projects list (LAB-3653). The server renders the list from the URL, so a filter change is
 * a `router.push`, recorded as the request (`requestListUrl`): from then until the server's list for those params
 * arrives (`listSearchParams`), the list on screen is stale, and the skeleton wait counts from the push.
 */
export function useProjectsListLoad(listSearchParams: ListSearchParams) {
  const pending = usePendingProjectsRequest();
  const listKey = toProjectsListKey(listSearchParams);
  const pendingKey = pending === null ? null : toProjectsListKey(new URLSearchParams(pending));
  const isStale = pendingKey !== null && pendingKey !== listKey;

  // A push from before this list mounted (an earlier visit, or one Next dropped) is not this list's request.
  useEffect(() => {
    clearListUrlRequest();
  }, []);

  // The push has rendered, view included: forget it, so the URL's view and filters take over again.
  const listFullKey = toProjectsListKey(listSearchParams, { withView: true });
  const pendingFullKey = pending === null ? null : toProjectsListKey(new URLSearchParams(pending), { withView: true });
  useEffect(() => {
    if (pendingFullKey !== null && pendingFullKey === listFullKey) clearListUrlRequest();
  }, [pendingFullKey, listFullKey]);

  // A server render for another URL means Next dropped the push: a link (even one to the URL on screen, such as the
  // navbar's Projects) or a redirect preempted it. Each render is a new `listSearchParams` object. Next commits renders
  // in order and a push discards the one pending before it, so no older render can land while the push waits (LAB-3651).
  useEffect(() => {
    const request = useListUrlRequest.getState().request;
    if (request?.pathname !== PAGE_ROUTES.PROJECTS) return;
    const rendered = toProjectsListKey(listSearchParams, { withView: true });
    if (toProjectsListKey(new URLSearchParams(request.search), { withView: true }) !== rendered) clearListUrlRequest();
  }, [listSearchParams]);

  // Back/Forward replaces the pushed URL: its render may never come.
  useEffect(() => {
    window.addEventListener('popstate', clearListUrlRequest);
    return () => window.removeEventListener('popstate', clearListUrlRequest);
  }, []);

  return { isStale, requestKey: isStale ? pendingKey : null };
}
