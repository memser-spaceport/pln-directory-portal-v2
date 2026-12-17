import {
  memberViewersHeading,
  memberWindowLabel,
  profileViewersLine,
} from '@/components/page/member-details/MemberViewers/copy';

/**
 * The member page words its own window from the API's `windowDays` (30). The team page keeps "2 weeks" whatever its
 * count window is, so the two must not share one label (develop #3830 made the shared one always "2 weeks").
 */
describe('member viewers window wording (LAB-3547)', () => {
  it('words the API window: 30 is "30 days", 14 is "2 weeks", 7 is "week", 1 is "day"', () => {
    expect(memberWindowLabel(30)).toBe('30 days');
    expect(memberWindowLabel(14)).toBe('2 weeks');
    expect(memberWindowLabel(7)).toBe('week');
    expect(memberWindowLabel(1)).toBe('day');
  });

  it('falls back to 30 days for a body without a usable windowDays', () => {
    expect(memberWindowLabel(undefined)).toBe('30 days');
    expect(memberWindowLabel(null)).toBe('30 days');
    expect(memberWindowLabel(0)).toBe('30 days');
    expect(memberWindowLabel(-7)).toBe('30 days');
    expect(memberWindowLabel(10.5)).toBe('30 days');
  });

  it('says 30 days in the heading too', () => {
    expect(memberViewersHeading(3, 30)).toBe('3 viewers · last 30 days');
    expect(memberViewersHeading(1, 30)).toBe('1 viewer · last 30 days');
  });

  it('says 30 days in the line under the title, never 2 weeks', () => {
    expect(profileViewersLine(3, 30)).toBe('3 members viewed your profile in the last 30 days.');
    expect(profileViewersLine(0, 30)).toBe('No members viewed your profile in the last 30 days.');
    expect(profileViewersLine(4, 30, 4)).toBe(
      '4 visitors outside the network viewed your profile in the last 30 days.',
    );
  });
});
