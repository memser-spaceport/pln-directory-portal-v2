/**
 * Group office hours: talks a member hosts on Zoom, X Spaces or another call
 * tool, open to the network. Mock data only — there is no backend field for
 * these yet. Dates are relative to the prototype's "today", 2026-12-21.
 */

export type SessionPlatform = 'zoom' | 'x' | 'meet' | 'other';
export type SessionRepeat = 'none' | 'weekly' | 'biweekly' | 'monthly';

export type GroupSession = {
  id: string;
  topic: string;
  platform: SessionPlatform;
  /** The join link. Signed-in members only. */
  link: string;
  /** Local date `YYYY-MM-DD` and time `HH:MM`, in the host's time zone. */
  date: string;
  time: string;
  minutes: number;
  repeats: SessionRepeat;
  description?: string;
  /** Past sessions only: where the recording lives, when the host kept one. */
  recordingUrl?: string;
};

export const TIME_ZONE = 'CET';

export const PLATFORM_LABEL: Record<SessionPlatform, string> = {
  zoom: 'Zoom',
  x: 'X Space',
  meet: 'Google Meet',
  other: 'Online',
};

/** The press for a live session, in the platform's own words. */
export const JOIN_LABEL: Record<SessionPlatform, string> = {
  zoom: 'Join on Zoom',
  x: 'Join the Space',
  meet: 'Join on Meet',
  other: 'Join',
};

export const REPEAT_LABEL: Record<SessionRepeat, string> = {
  none: 'Does not repeat',
  weekly: 'Every week',
  biweekly: 'Every 2 weeks',
  monthly: 'Every month',
};

export const UPCOMING_SESSIONS: GroupSession[] = [
  {
    id: 's1',
    topic: 'Token design for early-stage teams',
    platform: 'zoom',
    link: 'https://zoom.us/j/84213377612',
    date: '2027-01-08',
    time: '17:00',
    minutes: 60,
    repeats: 'biweekly',
    description: 'Bring your draft token model. I go through two or three live and leave time for questions.',
  },
  {
    id: 's2',
    topic: 'Ask me anything: raising a seed round in 2027',
    platform: 'x',
    link: 'https://x.com/i/spaces/1kvJpbRoXyQGE',
    date: '2027-01-14',
    time: '18:00',
    minutes: 45,
    repeats: 'none',
  },
];

export const PAST_SESSIONS: GroupSession[] = [
  {
    id: 'p1',
    topic: 'Pricing developer tools',
    platform: 'zoom',
    link: 'https://zoom.us/j/84213377612',
    date: '2026-12-11',
    time: '17:00',
    minutes: 60,
    repeats: 'none',
    recordingUrl: 'https://www.youtube.com/watch?v=mock-pricing',
  },
  {
    id: 'p2',
    topic: 'Hiring your first protocol engineer',
    platform: 'x',
    link: 'https://x.com/i/spaces/1mnGedPaYwvJX',
    date: '2026-12-04',
    time: '18:00',
    minutes: 45,
    repeats: 'none',
  },
];

/* ---------- formatting ---------- */

const asDate = (date: string) => new Date(`${date}T00:00:00`);

export function monthShort(date: string): string {
  return asDate(date).toLocaleString('en-US', { month: 'short' }).toUpperCase();
}

export function dayOfMonth(date: string): string {
  return String(asDate(date).getDate());
}

/** "Thu, Jan 8" */
export function weekdayDate(date: string): string {
  return asDate(date).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

/** "17:00–18:00 CET" */
export function timeRange(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number);
  const end = h * 60 + m + minutes;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${time}–${pad(Math.floor(end / 60) % 24)}:${pad(end % 60)} ${TIME_ZONE}`;
}

/** The series line: "Every 2 weeks on Thursday". */
export function repeatLine(session: GroupSession): string | null {
  if (session.repeats === 'none') return null;
  const weekday = asDate(session.date).toLocaleString('en-US', { weekday: 'long' });
  if (session.repeats === 'monthly') return 'Every month';
  return `${REPEAT_LABEL[session.repeats]} on ${weekday}`;
}

/* ---------- editor options ---------- */

export type Option = { label: string; value: string };

export const PLATFORM_OPTIONS: Option[] = (Object.keys(PLATFORM_LABEL) as SessionPlatform[]).map((value) => ({
  value,
  label: value === 'other' ? 'Other' : PLATFORM_LABEL[value],
}));

export const REPEAT_OPTIONS: Option[] = (Object.keys(REPEAT_LABEL) as SessionRepeat[]).map((value) => ({
  value,
  label: REPEAT_LABEL[value],
}));

export const LENGTH_OPTIONS: Option[] = [30, 45, 60, 90].map((n) => ({ value: String(n), label: `${n} min` }));

/** Every 30 minutes, 07:00–22:00. */
export const TIME_OPTIONS: Option[] = Array.from({ length: 31 }, (_, i) => {
  const minutes = 7 * 60 + i * 30;
  const value = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${minutes % 60 === 0 ? '00' : '30'}`;
  return { value, label: value };
});

/** The next 60 days from the prototype's today (2026-12-21). */
export const DATE_OPTIONS: Option[] = Array.from({ length: 60 }, (_, i) => {
  const d = new Date(2026, 11, 22 + i);
  const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { value, label: weekdayDate(value) };
});
