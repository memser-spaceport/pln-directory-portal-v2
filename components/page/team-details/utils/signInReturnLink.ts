/** The email's tracking fields. They ride through sign-in so the arrival still counts as from the email. */
export const UTM_FIELDS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;

type SearchParamsLike = Record<string, string | string[] | undefined> | undefined;

/**
 * The sign-in link that brings a signed-out reader back to `path` (LAB-3504).
 *
 * The same `/members?backlink=...#login` form that `proxy.ts` and the Candidates
 * page build. The return query is rebuilt from the named fields and the `utm_*`
 * fields only, not copied from the request, so a link cannot carry anything else
 * (a second `backlink`) through sign-in. A repeated field arrives as an array and
 * is dropped rather than guessed at.
 */
export function signInReturnLink(path: string, searchParams: SearchParamsLike, fields: readonly string[] = []): string {
  const kept = new URLSearchParams();
  for (const field of [...fields, ...UTM_FIELDS]) {
    const value = searchParams?.[field];
    if (typeof value === 'string' && value) {
      kept.set(field, value);
    }
  }
  const query = kept.toString();
  const returnTo = `${path}${query ? `?${query}` : ''}`;
  return `/members?backlink=${encodeURIComponent(returnTo)}#login`;
}
