/**
 * LAB-3547: the member viewers page, built like the F1 team viewers page (no design of its own).
 * The view gets the API answer the server page fetched; this checks what the member sees and what goes to PostHog.
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';

import type { MemberViewersResponse } from '@/services/members/member-viewers.service';

const mockSearchParams = { current: new URLSearchParams() };
const mockRefresh = jest.fn();
jest.mock('next/navigation', () => ({
  useSearchParams: () => mockSearchParams.current,
  useRouter: () => ({ refresh: mockRefresh, push: jest.fn(), replace: jest.fn(), prefetch: jest.fn() }),
}));

const mockAnalytics = {
  onMemberViewersPageViewed: jest.fn(),
  onMemberViewersMemberClicked: jest.fn(),
  onMemberViewersUpdateProfileClicked: jest.fn(),
};
jest.mock('@/analytics/members.analytics', () => ({ useMemberAnalytics: () => mockAnalytics }));

import { MemberViewersMessage, MemberViewersView } from '@/components/page/member-details/MemberViewers';

const NOW = new Date('2026-12-07T12:00:00Z');
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000).toISOString();

/** The ticket's Alex: viewers, one an investor, no bio, skills or office hours. */
const ALEX: MemberViewersResponse = {
  member: { uid: 'm-alex', name: 'Alex Kim' },
  windowDays: 30,
  total: 3,
  roleMix: [
    { role: 'founder', count: 2 },
    { role: 'investor', count: 1 },
  ],
  roleMixLabel: '2 founders · 1 investor',
  viewers: [
    {
      memberUid: 'm-daniel',
      name: 'Daniel Okoye',
      imageUrl: null,
      roleTitle: 'Partner',
      teamName: 'Placeholder VC',
      isInvestor: true,
      views: 2,
      lastViewedAt: daysAgo(2),
    },
    {
      memberUid: 'm-sara',
      name: 'Sara Lindqvist',
      imageUrl: 'https://cdn.example/sara.png',
      roleTitle: 'Founder',
      teamName: 'Fleek',
      isInvestor: false,
      views: 1,
      lastViewedAt: daysAgo(6),
    },
    {
      memberUid: 'm-wei',
      name: 'Wei Zhang',
      imageUrl: null,
      roleTitle: 'Founder',
      teamName: null,
      isInvestor: false,
      views: 1,
      lastViewedAt: daysAgo(25),
    },
  ],
  missing: ['bio', 'skills', 'officeHours'],
  outsideNetwork: { count: 0, lastViewedAt: null },
};

/** Alex's three members plus `count` signed-out visitors (LAB-3555): `total` counts both. */
const withVisitors = (count: number, lastViewedAt: string | null = daysAgo(1)): MemberViewersResponse => ({
  ...ALEX,
  total: ALEX.viewers.length + count,
  outsideNetwork: { count, lastViewedAt },
});

const visitorsRow = () =>
  within(screen.getByRole('region', { name: 'Viewers' }))
    .getAllByRole('listitem')
    .find((item) => item.textContent?.includes('outside the network'));

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(NOW);
  mockSearchParams.current = new URLSearchParams();
  Object.values(mockAnalytics).forEach((fn) => fn.mockClear());
  mockRefresh.mockClear();
});

afterEach(() => {
  jest.useRealTimers();
});

const rows = () => within(screen.getByRole('region', { name: 'Viewers' })).getAllByRole('link');
const card = () => screen.queryByRole('region', { name: 'Missing from your profile' });

describe('Member viewers page (LAB-3547)', () => {
  it('shows the title, the 30-day counts and one row per viewer, latest first', () => {
    render(<MemberViewersView data={ALEX} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Who viewed your profile' })).toBeInTheDocument();
    expect(screen.getByText('3 members viewed your profile in the last 30 days.')).toBeInTheDocument();
    expect(screen.getByText('3 viewers · last 30 days')).toBeInTheDocument();
    expect(screen.queryByText('2 founders · 1 investor')).not.toBeInTheDocument();
    expect(
      screen.getByText(
        'Only signed-in members who opened your profile are counted. Someone who came back counts once.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to your profile/ })).toHaveAttribute('href', '/members/m-alex');

    const [daniel, sara, wei] = rows();
    expect(daniel).toHaveAttribute('href', '/members/m-daniel');
    expect(within(daniel).getByText('Daniel Okoye')).toBeInTheDocument();
    expect(within(daniel).getByText('Investor')).toBeInTheDocument();
    expect(within(daniel).getByText('Partner · Placeholder VC')).toBeInTheDocument();
    expect(within(daniel).getByText('Viewed 2 times · last 2 days ago')).toBeInTheDocument();

    expect(sara).toHaveAttribute('href', '/members/m-sara');
    expect(within(sara).getByText('Founder · Fleek')).toBeInTheDocument();
    expect(within(sara).getByText('Viewed 6 days ago')).toBeInTheDocument();

    expect(within(wei).getByText('Founder')).toBeInTheDocument();
    expect(within(wei).getByText('Viewed more than a week ago')).toBeInTheDocument();
  });

  it('lists the missing fields as the email names them, with the way back to the profile', () => {
    render(<MemberViewersView data={ALEX} />);

    const missing = card()!;
    expect(within(missing).getByText('This is what viewers saw as empty on your profile.')).toBeInTheDocument();
    expect(
      within(missing)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Bio', 'Skills', 'Office hours']);
    expect(within(missing).getByRole('link', { name: 'Keep your profile up to date' })).toHaveAttribute(
      'href',
      '/members/m-alex',
    );
  });

  it('lists only the empty fields, in card order, and skips keys it does not know', () => {
    render(<MemberViewersView data={{ ...ALEX, missing: ['officeHours', 'focusAreas', 'bio'] as never }} />);

    expect(
      within(card()!)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Bio', 'Office hours']);
  });

  it('has no missing card when no field is empty', () => {
    render(<MemberViewersView data={{ ...ALEX, missing: [] }} />);

    expect(card()).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Keep your profile up to date' })).not.toBeInTheDocument();
  });

  it('says so when nobody viewed the profile, with no role mix and no rows', () => {
    render(<MemberViewersView data={{ ...ALEX, total: 0, roleMix: [], roleMixLabel: '', viewers: [] }} />);

    expect(screen.getByText('No members viewed your profile in the last 30 days.')).toBeInTheDocument();
    expect(screen.getByText('0 viewers · last 30 days')).toBeInTheDocument();
    expect(screen.getByText('When signed-in members open your profile, they show up here.')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Viewers' })).queryAllByRole('link')).toHaveLength(0);
  });

  it('uses the singular for one viewer', () => {
    render(<MemberViewersView data={{ ...ALEX, total: 1, viewers: [ALEX.viewers[0]] }} />);

    expect(screen.getByText('1 member viewed your profile in the last 30 days.')).toBeInTheDocument();
    expect(screen.getByText('1 viewer · last 30 days')).toBeInTheDocument();
  });

  it('has no visitors row and words the line as before when nobody signed out viewed (LAB-3555)', () => {
    render(<MemberViewersView data={ALEX} />);

    expect(visitorsRow()).toBeUndefined();
    expect(screen.queryByText(/outside the network/)).not.toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Viewers' })).getAllByRole('listitem')).toHaveLength(3);
  });

  it('counts signed-out visitors in the line and the heading, with one row after the members (LAB-3555)', () => {
    render(<MemberViewersView data={withVisitors(12)} />);

    expect(
      screen.getByText('3 members and 12 visitors outside the network viewed your profile in the last 30 days.'),
    ).toBeInTheDocument();
    expect(screen.getByText('15 viewers · last 30 days')).toBeInTheDocument();

    const items = within(screen.getByRole('region', { name: 'Viewers' })).getAllByRole('listitem');
    expect(items).toHaveLength(4);
    const row = items[3];
    expect(row).toBe(visitorsRow());
    expect(within(row).getByText('12 visitors outside the network')).toBeInTheDocument();
    expect(within(row).getByText("Viewed without signing in, so names aren't shown.")).toBeInTheDocument();
    expect(within(row).getByText('Last visit 1 day ago')).toBeInTheDocument();
    expect(rows()).toHaveLength(3);
  });

  it('no longer says only signed-in members are counted when visitors are counted (LAB-3556)', () => {
    const onlySignedIn =
      'Only signed-in members who opened your profile are counted. Someone who came back counts once.';
    const { rerender } = render(<MemberViewersView data={ALEX} />);
    expect(screen.getByText(onlySignedIn)).toBeInTheDocument();

    rerender(<MemberViewersView data={withVisitors(2)} />);

    expect(screen.queryByText(onlySignedIn)).not.toBeInTheDocument();
    expect(
      screen.getByText(
        'Everyone who opened your profile is counted, signed in or not. Someone who came back counts once.',
      ),
    ).toBeInTheDocument();
  });

  it('names nobody in the visitors row and links nowhere (LAB-3555)', () => {
    render(<MemberViewersView data={withVisitors(2)} />);

    const row = visitorsRow()!;
    expect(within(row).queryByRole('link')).not.toBeInTheDocument();
    expect(row.querySelector('a, button')).toBeNull();
    expect(row.textContent).not.toMatch(/Alex|Daniel|Sara|Wei/);
  });

  it('shows only the visitors when no member viewed, with no empty line (LAB-3555)', () => {
    render(
      <MemberViewersView
        data={{ ...ALEX, total: 4, roleMix: [], viewers: [], outsideNetwork: { count: 4, lastViewedAt: daysAgo(3) } }}
      />,
    );

    expect(
      screen.getByText('4 visitors outside the network viewed your profile in the last 30 days.'),
    ).toBeInTheDocument();
    expect(screen.getByText('4 viewers · last 30 days')).toBeInTheDocument();
    expect(within(visitorsRow()!).getByText('Last visit 3 days ago')).toBeInTheDocument();
    expect(screen.queryByText('When signed-in members open your profile, they show up here.')).not.toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Viewers' })).queryAllByRole('link')).toHaveLength(0);
  });

  it('uses the singular for one member and one visitor (LAB-3555)', () => {
    render(
      <MemberViewersView
        data={{ ...ALEX, total: 2, viewers: [ALEX.viewers[0]], outsideNetwork: { count: 1, lastViewedAt: daysAgo(2) } }}
      />,
    );

    expect(
      screen.getByText('1 member and 1 visitor outside the network viewed your profile in the last 30 days.'),
    ).toBeInTheDocument();
    expect(screen.getByText('2 viewers · last 30 days')).toBeInTheDocument();
    expect(within(visitorsRow()!).getByText('1 visitor outside the network')).toBeInTheDocument();
  });

  it('leaves out the last visit when its date is missing (LAB-3555)', () => {
    render(<MemberViewersView data={withVisitors(2, null)} />);

    expect(within(visitorsRow()!).queryByText(/Last visit/)).not.toBeInTheDocument();
  });

  it('sends page viewed once, with counts and the email’s utm, and no names', () => {
    mockSearchParams.current = new URLSearchParams('utm_source=activation_email&utm_medium=email&utm_campaign=m1');
    const { rerender } = render(<MemberViewersView data={ALEX} />);
    rerender(<MemberViewersView data={{ ...ALEX }} />);

    expect(mockAnalytics.onMemberViewersPageViewed).toHaveBeenCalledTimes(1);
    expect(mockAnalytics.onMemberViewersPageViewed).toHaveBeenCalledWith({
      memberUid: 'm-alex',
      viewerCount: 3,
      investorCount: 1,
      missing: ['bio', 'skills', 'officeHours'],
      utm_source: 'activation_email',
      utm_campaign: 'm1',
    });
    expect(JSON.stringify(mockAnalytics.onMemberViewersPageViewed.mock.calls)).not.toMatch(/Alex|Daniel|Sara|Wei/);
  });

  it('sends the row click with the viewer and its position', () => {
    render(<MemberViewersView data={ALEX} />);

    fireEvent.click(rows()[1]);

    expect(mockAnalytics.onMemberViewersMemberClicked).toHaveBeenCalledWith({
      memberUid: 'm-alex',
      viewerUid: 'm-sara',
      position: 2,
      isInvestor: false,
    });
  });

  it('sends the profile button click with the missing fields', () => {
    render(<MemberViewersView data={ALEX} />);

    fireEvent.click(screen.getByRole('link', { name: 'Keep your profile up to date' }));

    expect(mockAnalytics.onMemberViewersUpdateProfileClicked).toHaveBeenCalledWith({
      memberUid: 'm-alex',
      missing: ['bio', 'skills', 'officeHours'],
    });
  });
});

describe('Member viewers page without a list (LAB-3547)', () => {
  it('tells another member that only Alex can see it, and names no viewer', () => {
    render(<MemberViewersMessage memberUid="m-alex" memberName="Alex Kim" kind="forbidden" />);

    expect(screen.getByRole('heading', { level: 1, name: 'Who viewed Alex Kim’s profile' })).toBeInTheDocument();
    expect(screen.getByText('Only Alex Kim can see who viewed their profile.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to Alex Kim/ })).toHaveAttribute('href', '/members/m-alex');
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
    expect(mockAnalytics.onMemberViewersPageViewed).not.toHaveBeenCalled();
  });

  it('words the refusal without a name when the member could not be looked up', () => {
    render(<MemberViewersMessage memberUid="m-alex" memberName={null} kind="forbidden" />);

    expect(screen.getByRole('heading', { level: 1, name: 'Who viewed this profile' })).toBeInTheDocument();
    expect(screen.getByText('Only this member can see who viewed their profile.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to profile/ })).toHaveAttribute('href', '/members/m-alex');
  });

  it('offers Try again after a failed load, which renders the page again', () => {
    render(<MemberViewersMessage memberUid="m-alex" memberName={null} kind="error" />);

    expect(screen.getByText("We couldn't load this page.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(mockAnalytics.onMemberViewersPageViewed).not.toHaveBeenCalled();
  });
});
