/**
 * Where `/sign-in/authorize` may send a one-time sign-in code.
 *
 * Two kinds of app sign in through LabOS on another host:
 * - a first-party app under `COOKIE_DOMAIN` (the ATS), on any https host under that domain;
 * - a partner app on its own domain (Neuro Atlas, LAB-3563), only from an origin listed in
 *   `SIGN_IN_PARTNER_ORIGINS`.
 */

/** The page that asks a signed-out visitor to sign in for a partner app, with none of the directory around it. */
export const SIGN_IN_PAGE_PATH = '/sign-in';

const PARTNER_NAME = /^[a-z0-9][a-z0-9-]{0,39}$/;

const cookieDomain = () => (process.env.COOKIE_DOMAIN || '').trim().replace(/^\./, '').toLowerCase();

export interface SignInPartnerOrigin {
  /** The partner's name, as the Directory API knows it (`neuro-atlas`). */
  partner: string;
  origin: string;
}

/**
 * Partner origins from `SIGN_IN_PARTNER_ORIGINS`: comma separated `name=origin` pairs, for example
 * `neuro-atlas=https://www.plneuro.xyz`. A partner may have several origins. An origin is https with no path and no
 * credentials. Any other entry is ignored, so a typo never widens the list.
 */
export function partnerCallbackOrigins(): SignInPartnerOrigin[] {
  return (process.env.SIGN_IN_PARTNER_ORIGINS || '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .flatMap((entry) => {
      const separator = entry.indexOf('=');
      const partner = entry.slice(0, separator).trim();
      if (separator < 1 || !PARTNER_NAME.test(partner)) return [];
      try {
        const url = new URL(entry.slice(separator + 1).trim());
        const bare = url.protocol === 'https:' && !url.username && !url.password && url.pathname === '/';
        return bare && !url.search && !url.hash ? [{ partner, origin: url.origin }] : [];
      } catch {
        return [];
      }
    });
}

/**
 * A callback an app may receive its sign-in code on, with the partner's name when the app is a partner one and null
 * when it is a first-party app. Null when the callback is not allowed.
 */
export function signInCallback(value: string | null | undefined): { url: URL; partner: string | null } | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.username || url.password) return null;

    const domain = cookieDomain();
    const underDomain = !!domain && (url.hostname === domain || url.hostname.endsWith(`.${domain}`));
    const secure = url.protocol === 'https:' || (domain === 'localhost' && url.protocol === 'http:');
    if (underDomain && secure) return { url, partner: null };

    const match = partnerCallbackOrigins().find((item) => item.origin === url.origin);
    return match ? { url, partner: match.partner } : null;
  } catch {
    return null;
  }
}

/** A callback an app may receive its sign-in code on, or null. */
export function signInCallbackUrl(value: string | null | undefined): URL | null {
  return signInCallback(value)?.url ?? null;
}

/**
 * The app a `/sign-in/authorize?...` backlink returns to: its host, for the sign-in page to name, and the partner's
 * name when it is a partner app. Null unless the backlink is that route with an allowed callback, so the page never
 * names a host LabOS would not send a code to.
 */
export function signInApp(backlink: string | null | undefined): { host: string; partner: string | null } | null {
  if (!backlink?.startsWith('/sign-in/authorize?')) return null;
  try {
    const params = new URL(backlink, 'https://placeholder.invalid').searchParams;
    const callback = signInCallback(params.get('redirect_uri'));
    return callback ? { host: callback.url.hostname, partner: callback.partner } : null;
  } catch {
    return null;
  }
}
