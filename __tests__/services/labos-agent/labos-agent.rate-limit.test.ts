import { dailyLimitText, formatResetTime, isDailyLimit } from '@/services/labos-agent/labos-agent.rate-limit';

/** LAB-3358: the turn line for the C1 daily limit (a 429 `RATE_LIMITED`). */
describe('LAB-3358: the daily limit line', () => {
  const now = new Date('2026-12-01T15:30:00.000Z');
  const resetAt = '2026-12-02T00:00:00.000Z';
  const en = { locale: 'en-US' };

  it('is only a 429 with RATE_LIMITED', () => {
    expect(isDailyLimit({ status: 429, code: 'RATE_LIMITED' })).toBe(true);
    expect(isDailyLimit({ status: 429, code: 'UNKNOWN' })).toBe(false);
    expect(isDailyLimit({ status: 500, code: 'UNKNOWN' })).toBe(false);
    expect(isDailyLimit(undefined)).toBe(false);
  });

  it('shows the reset in the member’s time zone, and "tomorrow" when it is on their next day', () => {
    // 00:00 UTC is 4:00 PM the same day in Los Angeles, and 1:00 AM the next day in Berlin.
    expect(formatResetTime(new Date(resetAt), now, { ...en, timeZone: 'America/Los_Angeles' })).toBe('4:00 PM');
    expect(formatResetTime(new Date(resetAt), now, { ...en, timeZone: 'Europe/Berlin' })).toBe('1:00 AM tomorrow');
  });

  it('names the limit and the local reset time', () => {
    expect(dailyLimitText({ limit: 50, resetAt }, now, { ...en, timeZone: 'America/Los_Angeles' })).toBe(
      "You've reached today's limit of 50 messages to the agent. You can ask again after 4:00 PM.",
    );
  });

  it('takes the reset from Retry-After when the body has no resetAt', () => {
    expect(dailyLimitText({ limit: 50, retryAfterSeconds: 30600 }, now, { ...en, timeZone: 'UTC' })).toBe(
      "You've reached today's limit of 50 messages to the agent. You can ask again after 12:00 AM tomorrow.",
    );
  });

  it('falls back to the body message, then to a plain line', () => {
    const bodyMessage = "You've reached today's limit of 50 messages to the agent. It resets at 00:00 UTC.";
    expect(dailyLimitText({ resetAt, bodyMessage }, now)).toBe(bodyMessage);
    expect(dailyLimitText({ limit: 50, bodyMessage }, now)).toBe(bodyMessage);
    expect(dailyLimitText({}, now)).toBe("You've reached today's message limit for the agent. Try again later.");
  });
});
