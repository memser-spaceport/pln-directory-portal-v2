import type { ReadonlyURLSearchParams } from 'next/navigation';
import type { IJobPay, IJobRole, IJobsFacetItem } from '@/types/jobs.types';

const WORKPLACE_TYPE_LABELS: Record<string, string> = {
  remote: 'Remote',
  'in-office': 'In-Office',
  hybrid: 'Hybrid',
};

const TEAM_TYPE_LABELS: Record<string, string> = {
  portfolio: 'Portfolio',
  network: 'Network',
};

/** "Portfolio" or "Network" for a team type, or null for a missing or unknown one. */
export const teamTypeDisplayLabel = (raw: string | null | undefined): string | null =>
  (raw && TEAM_TYPE_LABELS[raw]) || null;

const PAY_PERIOD_FILTER_LABELS: Record<string, string> = {
  year: 'per year',
  month: 'per month',
  hour: 'per hour',
};

/** A group's identity on the board. A board group shares its host team's uid, so the uid alone is not unique. */
export const jobGroupKey = (team: { uid: string; boardGroup?: string | null }): string =>
  team.boardGroup ? `${team.uid}:${team.boardGroup}` : team.uid;

export const payPeriodFilterLabel = (raw: string): string => PAY_PERIOD_FILTER_LABELS[raw] ?? raw;

export const workplaceTypeDisplayLabel = (raw: string): string => WORKPLACE_TYPE_LABELS[raw] ?? raw;

export const buildWorkplaceTypeFacetItems = (workMode?: IJobsFacetItem[]): IJobsFacetItem[] => {
  const byValue = new Map((workMode ?? []).map((f) => [f.value, f.count]));
  const remote = (byValue.get('remote') ?? 0) + (byValue.get('distributed') ?? 0);
  return [
    { value: 'remote', count: remote },
    { value: 'in-office', count: byValue.get('in-office') ?? 0 },
    { value: 'hybrid', count: byValue.get('hybrid') ?? 0 },
  ];
};

export const getJobDate = (role: IJobRole): string => role.postedDate ?? role.detectionDate ?? role.lastUpdated;

/**
 * The date a role card or detail pane shows: the posted date, else the first-detected date.
 * Null when the source gave neither. Unlike `getJobDate`, it never falls back to `lastUpdated`,
 * because that is when our copy of the row changed, not when the team posted the role.
 */
export const getRoleListedDate = (role: Pick<IJobRole, 'postedDate' | 'detectionDate'>): string | null =>
  role.postedDate || role.detectionDate || null;

const SENIORITY_DISPLAY: Record<string, string> = {
  'Junior (L1-L2)': 'Junior',
  'Mid (L3)': 'Mid',
  'Senior (L4)': 'Senior',
  'Lead (L5)': 'Lead',
  'Principal+ (L6-L7)': 'Principal+',
};

const SENIORITY_ORDER: string[] = ['Junior (L1-L2)', 'Mid (L3)', 'Senior (L4)', 'Lead (L5)', 'Principal+ (L6-L7)'];

export const seniorityDisplayLabel = (raw: string): string => SENIORITY_DISPLAY[raw] ?? raw;

/**
 * The seniority a role card or detail pane shows. Null for a missing value and for the
 * ingest's "Unknown", so neither surface prints a seniority the source did not state.
 */
export const roleSeniorityLabel = (raw: string | null | undefined): string | null => {
  const value = raw?.trim();
  if (!value || value.toLowerCase() === 'unknown') return null;
  return seniorityDisplayLabel(value);
};

const PAY_PERIOD_LABELS: Record<IJobPay['period'], string> = {
  year: 'year',
  month: 'month',
  hour: 'hour',
};

const COMPACT_NUMBER = new Intl.NumberFormat('en-US', { notation: 'compact' });

/** The currency symbol en-US uses for `currency` ("$", "€", "CA$"), or the code itself ("CHF"). */
const currencySymbol = (currency: string): string => {
  try {
    const parts = new Intl.NumberFormat('en-US', { style: 'currency', currency }).formatToParts(0);
    return parts.find((part) => part.type === 'currency')?.value ?? currency;
  } catch {
    // Not an ISO 4217 code Intl knows. Show the code as it came.
    return currency;
  }
};

/**
 * One pay line for a role: "$180K – $220K / year", "$45 – $60 / hour", "$200K / year".
 * A currency without its own symbol prints its code once: "CHF 120K – 150K / year".
 * Null when there is no pay, or the pay is not a usable range.
 */
export const formatPay = (pay: IJobPay | null | undefined): string | null => {
  if (!pay) return null;
  const { min, max, period } = pay;
  const currency = pay.currency?.trim().toUpperCase();
  const periodLabel = PAY_PERIOD_LABELS[period];
  if (!currency || !periodLabel || !Number.isFinite(min) || !Number.isFinite(max) || min < 0 || min > max) return null;

  const symbol = currencySymbol(currency);
  const low = COMPACT_NUMBER.format(min);
  const high = COMPACT_NUMBER.format(max);
  const sameValue = min === max;

  if (symbol === currency) {
    return `${currency} ${sameValue ? low : `${low} – ${high}`} / ${periodLabel}`;
  }
  return `${sameValue ? `${symbol}${low}` : `${symbol}${low} – ${symbol}${high}`} / ${periodLabel}`;
};

export const sortSeniorityValues = (items: IJobsFacetItem[]): IJobsFacetItem[] => {
  const indexOf = (v: string) => {
    const i = SENIORITY_ORDER.indexOf(v);
    return i === -1 ? SENIORITY_ORDER.length : i;
  };
  return [...items].sort((a, b) => indexOf(a.value) - indexOf(b.value));
};

export const filterStateFromURL = (searchParams: ReadonlyURLSearchParams | URLSearchParams): Record<string, string> => {
  const out: Record<string, string> = {};
  const sp = searchParams as URLSearchParams;
  for (const key of ['q', 'sort', 'teamType', 'windowDays', 'payMin', 'payCurrency', 'payPeriod']) {
    const value = sp.get(key);
    if (value) out[key] = value;
  }
  for (const key of ['roleCategory', 'seniority', 'focus', 'location', 'workplaceType']) {
    const values = sp.getAll(key).filter(Boolean);
    if (values.length > 0) out[key] = values.join('|');
  }
  return out;
};

export const formatRelativeDays = (iso: string): string => {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return '';
  const diffMs = Date.now() - then;
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days <= 0) return 'today';
  if (days === 1) return '1d ago';
  if (days < 14) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 8) return `${weeks}w ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  const years = Math.floor(days / 365);
  return `${years}y ago`;
};

export const isNew = (iso: string, maxDays = 7): boolean => {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return false;
  const days = (Date.now() - then) / (1000 * 60 * 60 * 24);
  return days >= 0 && days <= maxDays;
};

export const teamInitials = (name: string): string => {
  const parts = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '');
  return parts.join('') || '·';
};
