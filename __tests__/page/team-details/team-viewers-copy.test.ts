import {
  initials,
  knownMissingFields,
  lastVisitLine,
  membersViewedLine,
  outsideNetworkTitle,
  roleAndTeam,
  timeAgo,
  viewedLine,
  viewersCountedNote,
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

  it('counts signed-out visitors in the line, singular for 1, members left out when there are none (LAB-3556)', () => {
    expect(membersViewedLine(15, 'Acme', 14, 12)).toBe(
      '3 members and 12 visitors outside the network viewed Acme’s team profile in the last 2 weeks.',
    );
    expect(membersViewedLine(2, 'Acme', 14, 1)).toBe(
      '1 member and 1 visitor outside the network viewed Acme’s team profile in the last 2 weeks.',
    );
    expect(membersViewedLine(4, 'Acme', 30, 4)).toBe(
      '4 visitors outside the network viewed Acme’s team profile in the last 30 days.',
    );
    expect(membersViewedLine(3, 'Acme', 14, 0)).toBe('3 members viewed Acme’s team profile in the last 2 weeks.');
  });

  it('words the visitors row and its last visit (LAB-3556)', () => {
    expect(outsideNetworkTitle(1)).toBe('1 visitor outside the network');
    expect(outsideNetworkTitle(12)).toBe('12 visitors outside the network');
    expect(lastVisitLine('2026-12-01T12:00:00Z', NOW)).toBe('Last visit 1 day ago');
    expect(lastVisitLine(null, NOW)).toBe('');
    expect(lastVisitLine('not a date', NOW)).toBe('');
  });

  it('says only signed-in members are counted only while there are no visitors (LAB-3556)', () => {
    expect(viewersCountedNote('Acme')).toBe(
      'Only signed-in members who opened Acme’s team page are counted. Someone who came back counts once.',
    );
    expect(viewersCountedNote('Acme', 2)).toBe(
      'Everyone who opened Acme’s team page is counted, signed in or not. Someone who came back counts once.',
    );
  });
});
