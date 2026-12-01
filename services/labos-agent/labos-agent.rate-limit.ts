import type { LabosAgentChatErrorCode } from '@/types/labos-agent.types';

import { LABOS_AGENT_DAILY_LIMIT_TEXT } from './constants';

/** LAB-3358: the daily limit on C1 is a 429 with `RATE_LIMITED`. Any other 429 keeps the plain error and Retry. */
export const isDailyLimit = (error: { status: number; code: LabosAgentChatErrorCode } | undefined): boolean =>
  !!error && error.status === 429 && error.code === 'RATE_LIMITED';

interface FormatOptions {
  /** Tests only. Default: the member's own time zone and locale. */
  timeZone?: string;
  locale?: string;
}

const dayOf = (date: Date, { timeZone }: FormatOptions) =>
  new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

/** The reset as a short local time ("4:00 PM"), with "tomorrow" when it falls on the member's next day. */
export function formatResetTime(resetAt: Date, now: Date, options: FormatOptions = {}): string {
  const time = new Intl.DateTimeFormat(options.locale, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: options.timeZone,
  }).format(resetAt);
  return dayOf(resetAt, options) === dayOf(now, options) ? time : LABOS_AGENT_DAILY_LIMIT_TEXT.tomorrow(time);
}

/**
 * The turn line for the daily limit: the limit and the local reset time; else the body's `message`; else a plain
 * line. A `resetAt` that is missing comes from `Retry-After` when the browser can read it.
 */
export function dailyLimitText(
  error: { limit?: number; resetAt?: string; retryAfterSeconds?: number; bodyMessage?: string },
  now: Date = new Date(),
  options: FormatOptions = {},
): string {
  const resetMs = error.resetAt
    ? Date.parse(error.resetAt)
    : error.retryAfterSeconds !== undefined
      ? now.getTime() + error.retryAfterSeconds * 1000
      : NaN;
  if (error.limit && Number.isFinite(resetMs)) {
    return LABOS_AGENT_DAILY_LIMIT_TEXT.reached(error.limit, formatResetTime(new Date(resetMs), now, options));
  }
  return error.bodyMessage || LABOS_AGENT_DAILY_LIMIT_TEXT.fallback;
}
