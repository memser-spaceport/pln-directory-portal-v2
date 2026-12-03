/** `?edit=` value that opens the team's main edit form on arrival (LAB-3504, the F1 email's profile button). */
export const EDIT_PROFILE_PARAM = 'profile';

/**
 * Drop `?edit=` from the address bar without a navigation, once it has been
 * acted on, so a reload shows the normal profile. Every other param (`utm_*`,
 * `backTo`) stays.
 *
 * The state is `null`, never `window.history.state` (LAB-2893): handed back
 * Next's own state, the router keeps the old URL and writes `edit` back on its
 * next history sync.
 */
export function stripEditParam() {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('edit')) return;
    url.searchParams.delete('edit');
    const search = url.searchParams.toString();
    window.history.replaceState(null, '', `${url.pathname}${search ? `?${search}` : ''}${url.hash}`);
  } catch {
    // A URL we cannot rewrite is not worth failing the page over.
  }
}
