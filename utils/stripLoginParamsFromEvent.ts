import type { CaptureResult } from 'posthog-js';
import isString from 'lodash/isString';
import cloneDeepWith from 'lodash/cloneDeepWith';

// Invite links sign the member in through these query params. PostHog records page URLs
// (current, referrer, initial person info, session entry) before the app strips them,
// so a captured loginToken would be a usable sign-in credential in analytics.
// `t` is the digest page link token (LAB-3264): it acts for its member on /digest, so it is
// stripped the same way. `token` is the email stop pages' link token (activation emails at /settings/email/stop,
// calendar emails at /settings/email/calendar-updates/stop): it stops or resumes that member's emails.
const LOGIN_URL_PARAMS = ['loginToken', 'prefillEmail', 't', 'token'];

export function stripLoginParamsFromEvent(event: CaptureResult | null): CaptureResult | null {
  return cloneDeepWith(event, (value) => (isString(value) ? stripLoginParamsFromUrl(value) : undefined));
}

// A token can also ride inside another param's value: the navbar Sign up sends a visitor on a stop or digest page to
// `/sign-up?returnTo=<that address, encoded>`. So each value that holds a query is stripped too, encoded once or twice.
// The names, plain or percent-encoded (once or twice), after `?`, `&` or at the start: a cheap test before parsing.
const TOKEN_HINT = new RegExp(`(?:^|[?&]|%(?:25)?(?:3F|26))(?:${LOGIN_URL_PARAMS.join('|')})(?:=|%(?:25)?3D)`, 'i');
const MAX_DEPTH = 4;

/** The URL without the link tokens above, also inside its params' values, for anything that sends the page address on. */
export function stripLoginParamsFromUrl(text: string): string {
  return strip(text, 0);
}

function decode(raw: string): string | null {
  try {
    return decodeURIComponent(raw.replace(/\+/g, ' '));
  } catch {
    return null;
  }
}

function strip(text: string, depth: number): string {
  if (depth > MAX_DEPTH || !TOKEN_HINT.test(text)) {
    return text;
  }
  const hashStart = text.includes('#') ? text.indexOf('#') : text.length;
  const queryStart = text.indexOf('?');
  if (queryStart === -1 || queryStart > hashStart) {
    // A param value with no query of its own may still be encoded once more (a returnTo encoded twice).
    return depth > 0 ? stripEncoded(text, depth) : text;
  }

  // Work on the raw `key=value` pairs, so a pair with nothing to strip keeps its exact bytes. `t=` and `token=` are
  // also parts of other names (`format=`, `mytoken=`): only a whole key counts.
  let changed = false;
  const pairs = text
    .slice(queryStart + 1, hashStart)
    .split('&')
    .flatMap((pair) => {
      const eq = pair.indexOf('=');
      const rawKey = eq === -1 ? pair : pair.slice(0, eq);
      if (LOGIN_URL_PARAMS.includes(decode(rawKey) ?? rawKey)) {
        changed = true;
        return [];
      }
      const value = eq === -1 ? null : decode(pair.slice(eq + 1));
      if (value === null) {
        return [pair];
      }
      const clean = strip(value, depth + 1);
      if (clean === value) {
        return [pair];
      }
      changed = true;
      return [`${rawKey}=${encodeURIComponent(clean)}`];
    });
  if (!changed) {
    return text;
  }
  const query = pairs.join('&');

  return `${text.slice(0, queryStart)}${query ? `?${query}` : ''}${text.slice(hashStart)}`;
}

function stripEncoded(text: string, depth: number): string {
  const decoded = /%3F/i.test(text) ? decode(text) : null;
  if (decoded === null || decoded === text) {
    return text;
  }
  const clean = strip(decoded, depth + 1);
  return clean === decoded ? text : encodeURIComponent(clean);
}
