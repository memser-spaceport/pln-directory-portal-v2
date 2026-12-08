import Cookies from 'js-cookie';

/** The first-party cookie that tells one signed-out visitor from another (LAB-3554). A random UUID, no personal data. */
export const VISITOR_ID_COOKIE = 'plVisitorId';
/** The header the id travels in: the API host differs from the site's, so the cookie itself is not sent. */
export const VISITOR_ID_HEADER = 'X-Visitor-Id';
const VISITOR_ID_DAYS = 90;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The visitor's id, created and stored on first use. Undefined when the browser cannot make one or keep the cookie. */
export function getVisitorId(): string | undefined {
  try {
    const existing = Cookies.get(VISITOR_ID_COOKIE);
    if (existing && UUID.test(existing)) return existing;
    if (typeof crypto === 'undefined' || typeof crypto.randomUUID !== 'function') return undefined;
    const created = crypto.randomUUID();
    Cookies.set(VISITOR_ID_COOKIE, created, {
      expires: VISITOR_ID_DAYS,
      path: '/',
      sameSite: 'lax',
      secure: typeof location !== 'undefined' && location.protocol === 'https:',
    });
    // A browser that blocks cookies drops the write without an error. A fresh id on every load would count each load
    // as a new visitor, so no id then, and no view is sent (LAB-3572).
    return Cookies.get(VISITOR_ID_COOKIE) === created ? created : undefined;
  } catch {
    return undefined;
  }
}
