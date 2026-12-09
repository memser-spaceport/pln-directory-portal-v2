/**
 * Where `/sign-in/authorize` may send a one-time sign-in code.
 *
 * Two kinds of app sign in through LabOS on another host:
 * - a first-party app under `COOKIE_DOMAIN` (the ATS), on any https host under that domain;
 * - a partner app on its own domain (Neuro Atlas, LAB-3563), only from an origin listed in
 *   `SIGN_IN_PARTNER_ORIGINS`.
 */

/** The page that asks a signed-out visitor to sign in for another app, with none of the directory around it. */
export const SIGN_IN_PAGE_PATH = '/sign-in';

const cookieDomain = () => (process.env.COOKIE_DOMAIN || '').trim().replace(/^\./, '').toLowerCase();

/**
 * Partner origins from `SIGN_IN_PARTNER_ORIGINS`, comma separated: `https://www.plneuro.xyz,https://example.org`.
 * An entry is an origin and nothing more: https, no path, no credentials. Anything else is ignored, so a typo
 * never widens the list.
 */
export function partnerCallbackOrigins(): string[] {
  return (process.env.SIGN_IN_PARTNER_ORIGINS || '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .flatMap((entry) => {
      try {
        const url = new URL(entry);
        const bare = url.protocol === 'https:' && !url.username && !url.password && url.pathname === '/';
        return bare && !url.search && !url.hash ? [url.origin] : [];
      } catch {
        return [];
      }
    });
}

/** A callback an app may receive its sign-in code on, or null. */
export function signInCallbackUrl(value: string | null | undefined): URL | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.username || url.password) return null;

    const domain = cookieDomain();
    const underDomain = !!domain && (url.hostname === domain || url.hostname.endsWith(`.${domain}`));
    const secure = url.protocol === 'https:' || (domain === 'localhost' && url.protocol === 'http:');
    if (underDomain && secure) return url;

    return partnerCallbackOrigins().includes(url.origin) ? url : null;
  } catch {
    return null;
  }
}

/**
 * The host of the app a `/sign-in/authorize?...` backlink returns to, for the sign-in page to name. Null unless the
 * backlink is that route with an allowed callback, so the page never shows a host LabOS would not send a code to.
 */
export function signInAppHost(backlink: string | null | undefined): string | null {
  if (!backlink?.startsWith('/sign-in/authorize?')) return null;
  try {
    const params = new URL(backlink, 'https://placeholder.invalid').searchParams;
    return signInCallbackUrl(params.get('redirect_uri'))?.hostname ?? null;
  } catch {
    return null;
  }
}
