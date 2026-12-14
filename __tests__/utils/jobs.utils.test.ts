import { formatPay, getRoleListedDate, roleSeniorityLabel } from '@/utils/jobs.utils';

describe('formatPay', () => {
  it('formats a yearly USD range in compact form', () => {
    expect(formatPay({ min: 180000, max: 220000, currency: 'USD', period: 'year' })).toBe('$180K – $220K / year');
  });

  it('formats a non-USD currency with its own symbol', () => {
    expect(formatPay({ min: 60000, max: 80000, currency: 'EUR', period: 'year' })).toBe('€60K – €80K / year');
    expect(formatPay({ min: 50000, max: 70000, currency: 'GBP', period: 'year' })).toBe('£50K – £70K / year');
  });

  it('formats an hourly range without a compact suffix', () => {
    expect(formatPay({ min: 45, max: 60, currency: 'USD', period: 'hour' })).toBe('$45 – $60 / hour');
  });

  it('formats a monthly range', () => {
    expect(formatPay({ min: 8000, max: 10000, currency: 'USD', period: 'month' })).toBe('$8K – $10K / month');
  });

  it('shows one amount when min equals max', () => {
    expect(formatPay({ min: 200000, max: 200000, currency: 'USD', period: 'year' })).toBe('$200K / year');
  });

  it('keeps the range when distinct amounts round to the same compact value', () => {
    expect(formatPay({ min: 199900, max: 200100, currency: 'USD', period: 'year' })).toBe('$200K – $200K / year');
  });

  it('prints the code once for a currency without its own symbol', () => {
    expect(formatPay({ min: 120000, max: 150000, currency: 'CHF', period: 'year' })).toBe('CHF 120K – 150K / year');
  });

  it('falls back to the code for a currency Intl does not know', () => {
    expect(formatPay({ min: 120000, max: 150000, currency: 'US', period: 'year' })).toBe('US 120K – 150K / year');
  });

  it('returns null without pay or with an unusable range', () => {
    expect(formatPay(null)).toBeNull();
    expect(formatPay(undefined)).toBeNull();
    expect(formatPay({ min: 220000, max: 180000, currency: 'USD', period: 'year' })).toBeNull();
    expect(formatPay({ min: 1, max: 2, currency: 'USD', period: 'week' as 'year' })).toBeNull();
  });
});

describe('roleSeniorityLabel', () => {
  it('skips a missing or Unknown seniority', () => {
    expect(roleSeniorityLabel(null)).toBeNull();
    expect(roleSeniorityLabel(undefined)).toBeNull();
    expect(roleSeniorityLabel('')).toBeNull();
    expect(roleSeniorityLabel('Unknown')).toBeNull();
    expect(roleSeniorityLabel(' unknown ')).toBeNull();
  });

  it('shows the short label for a known seniority', () => {
    expect(roleSeniorityLabel('Senior (L4)')).toBe('Senior');
  });
});

describe('getRoleListedDate', () => {
  it('prefers the posted date, then the first-detected date, and never invents one', () => {
    expect(getRoleListedDate({ postedDate: '2026-11-01', detectionDate: '2026-10-01' })).toBe('2026-11-01');
    expect(getRoleListedDate({ postedDate: null, detectionDate: '2026-10-01' })).toBe('2026-10-01');
    expect(getRoleListedDate({ postedDate: null, detectionDate: null })).toBeNull();
  });
});
