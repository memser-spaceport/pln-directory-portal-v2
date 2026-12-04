/**
 * Drop one search param from the address bar without a navigation, once the
 * page has acted on it, so a reload shows the normal profile. Every other param
 * (`utm_*`, `backTo`) and the `#hash` stay.
 *
 * The state is `null`, never `window.history.state` (LAB-2893): handed back
 * Next's own state, the router keeps the old URL and writes the param back on
 * its next history sync.
 */
export function stripSearchParam(name: string) {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has(name)) return;
    url.searchParams.delete(name);
    const search = url.searchParams.toString();
    window.history.replaceState(null, '', `${url.pathname}${search ? `?${search}` : ''}${url.hash}`);
  } catch {
    // A URL we cannot rewrite is not worth failing the page over.
  }
}
