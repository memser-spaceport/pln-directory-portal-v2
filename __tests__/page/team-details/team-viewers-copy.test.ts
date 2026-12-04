import {
  initials,
  knownMissingFields,
  membersViewedLine,
  roleAndTeam,
  timeAgo,
  viewedLine,
  viewersHeading,
  viewersWindowLabel,
} from '@/components/page/team-details/TeamViewers/copy';

const NOW = new Date('2026-12-02T12:00:00Z');
const hoursAgo = (hours: number) => new Date(NOW.getTime() - hours * 60 * 60 * 1000).toISOString();

describe('team viewers copy (LAB-3504)', () => {
  it('words the last view in full, as Figma does', () => {
    expect(timeAgo(hoursAgo(48), NOW)).toBe('2 days ago');
    expect(timeAgo(hoursAgo(24), NOW)).toBe('1 day ago');
    expect(timeAgo(hoursAgo(3), NOW)).toBe('3 hours ago');
  });

  it('never says "in 2 days" for a clock ahead of this one, and drops an unreadable date', () => {
    expect(timeAgo(hoursAgo(-2), NOW)).toBe('just now');
    expect(timeAgo('not a date', NOW)).toBe('');
    expect(viewedLine(3, 'not a date', NOW)).toBe('Viewed 3 times');
    expect(viewedLine(1, 'not a date', NOW)).toBe('Viewed');
  });

  it('counts repeat views and words a single view', () => {
    expect(viewedLine(2, hoursAgo(48), NOW)).toBe('Viewed 2 times · last 2 days ago');
    expect(viewedLine(1, hoursAgo(48), NOW)).toBe('Viewed 2 days ago');
  });

  it('joins role and team, skipping a missing part', () => {
    expect(roleAndTeam('Partner', 'Placeholder VC')).toBe('Partner · Placeholder VC');
    expect(roleAndTeam(null, 'Fleek')).toBe('Fleek');
    expect(roleAndTeam('Founder', '  ')).toBe('Founder');
    expect(roleAndTeam(null, null)).toBe('');
  });

  it('takes first and last initials', () => {
    expect(initials('Daniel Okoye')).toBe('DO');
    expect(initials('Wei Ming Zhang')).toBe('WZ');
    expect(initials('cher')).toBe('C');
    expect(initials('  ')).toBe('');
  });

  it('words the API window as the F1 email does: 14 days is "2 weeks" (LAB-3534)', () => {
    expect(viewersWindowLabel(14)).toBe('2 weeks');
    expect(viewersWindowLabel(7)).toBe('week');
    expect(viewersWindowLabel(30)).toBe('30 days');
    expect(viewersWindowLabel(1)).toBe('day');
    expect(membersViewedLine(5, 'Acme', 14)).toBe('5 members viewed Acme’s team profile in the last 2 weeks.');
    expect(membersViewedLine(0, 'Acme', 14)).toBe('No members viewed Acme’s team profile in the last 2 weeks.');
    expect(viewersHeading(5, 14)).toBe('5 viewers · last 2 weeks');
  });

  it('falls back to 2 weeks for a body without a usable windowDays', () => {
    expect(viewersWindowLabel(undefined)).toBe('2 weeks');
    expect(viewersWindowLabel(null)).toBe('2 weeks');
    expect(viewersWindowLabel(0)).toBe('2 weeks');
    expect(viewersWindowLabel(-7)).toBe('2 weeks');
    expect(viewersWindowLabel(10.5)).toBe('2 weeks');
  });

  it('keeps the card order and skips keys it does not know', () => {
    expect(knownMissingFields(['deals', 'nope', 'focusAreas', 'deals'])).toEqual(['focusAreas', 'deals']);
    expect(knownMissingFields(undefined)).toEqual([]);
  });
});
