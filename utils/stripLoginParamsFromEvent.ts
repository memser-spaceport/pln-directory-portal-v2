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

/** The URL without the link tokens above, for anything that sends the page address on (Contact Support). */
export function stripLoginParamsFromUrl(text: string): string {
  const hashStart = text.includes('#') ? text.indexOf('#') : text.length;
  const queryStart = text.indexOf('?');
  if (queryStart === -1 || queryStart > hashStart || !LOGIN_URL_PARAMS.some((param) => text.includes(`${param}=`))) {
    return text;
  }

  const params = new URLSearchParams(text.slice(queryStart + 1, hashStart));
  // `t=` and `token=` are substrings of other params (`format=`, `mytoken=`): rewrite only a URL that really has one.
  if (!LOGIN_URL_PARAMS.some((param) => params.has(param))) {
    return text;
  }
  LOGIN_URL_PARAMS.forEach((param) => params.delete(param));
  const query = params.toString();

  return `${text.slice(0, queryStart)}${query ? `?${query}` : ''}${text.slice(hashStart)}`;
}
