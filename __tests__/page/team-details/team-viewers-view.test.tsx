/**
 * LAB-3504: the team viewers page, Figma "F1 landing · Who viewed Acme" (13404:1192).
 * The view gets the API answer the server page fetched; this checks what a team member sees and what it sends to PostHog.
 */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';

import type { TeamViewersResponse } from '@/services/teams/team-viewers.service';

const mockSearchParams = { current: new URLSearchParams() };
const mockRefresh = jest.fn();
jest.mock('next/navigation', () => ({
  useSearchParams: () => mockSearchParams.current,
  useRouter: () => ({ refresh: mockRefresh, push: jest.fn(), replace: jest.fn(), prefetch: jest.fn() }),
}));

const mockAnalytics = {
  onTeamViewersPageViewed: jest.fn(),
  onTeamViewersMemberClicked: jest.fn(),
  onTeamViewersUpdateProfileClicked: jest.fn(),
};
jest.mock('@/analytics/teams.analytics', () => ({ useTeamAnalytics: () => mockAnalytics }));

import { TeamViewersMessage, TeamViewersView } from '@/components/page/team-details/TeamViewers';
import { useCurrentUserStore } from '@/services/auth/store';
import type { IUserInfo } from '@/types/shared.types';

/* The signed-in viewer, as the user store holds them. Acme's lead by default: the card tests below are theirs. */
const LEAD = { uid: 'lead-1', leadingTeams: ['team-acme'] } as IUserInfo;
const MEMBER = { uid: 'member-1', leadingTeams: [] } as IUserInfo;
const OTHER_LEAD = { uid: 'lead-2', leadingTeams: ['team-other'] } as IUserInfo;
const ADMIN = {
  uid: 'admin-1',
  leadingTeams: [],
  rbac: { effectivePermissions: [{ code: 'directory.admin.full' }] },
} as unknown as IUserInfo;
const signedInAs = (currentUser: IUserInfo | null, isEnrichedByApi = false) =>
  useCurrentUserStore.setState({ currentUser, isHydrated: !!currentUser, isEnrichedByApi });

const NOW = new Date('2026-12-02T12:00:00Z');
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000).toISOString();

/** The Figma example: three viewers, one an investor, everything missing. */
const ACME: TeamViewersResponse = {
  team: { uid: 'team-acme', name: 'Acme', logoUrl: null },
  windowDays: 60,
  total: 3,
  roleMix: [
    { role: 'investor', count: 1 },
    { role: 'founder', count: 1 },
    { role: 'engineer', count: 1 },
  ],
  roleMixLabel: '1 investor · 1 founder · 1 engineer',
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
      roleTitle: 'Protocol Engineer',
      teamName: 'Filecoin Foundation',
      isInvestor: false,
      views: 1,
      lastViewedAt: daysAgo(12),
    },
  ],
  missing: ['focusAreas', 'events', 'deals'],
  outsideNetwork: { count: 0, lastViewedAt: null },
};

/** Acme's three members plus `count` signed-out visitors (LAB-3556): `total` counts both. */
const withVisitors = (count: number, lastViewedAt: string | null = daysAgo(1)): TeamViewersResponse => ({
  ...ACME,
  total: ACME.viewers.length + count,
  roleMixLabel: `1 investor · 1 founder · 1 engineer · ${count} outside the network`,
  outsideNetwork: { count, lastViewedAt },
});

const ONLY_SIGNED_IN_NOTE =
  'Only signed-in members who opened Acme’s team page are counted. Someone who came back counts once.';

const visitorsRow = () =>
  within(screen.getByRole('region', { name: 'Viewers' }))
    .getAllByRole('listitem')
    .find((item) => item.textContent?.includes('visitors outside') || item.textContent?.includes('visitor outside'));

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(NOW);
  mockSearchParams.current = new URLSearchParams();
  Object.values(mockAnalytics).forEach((fn) => fn.mockClear());
  mockRefresh.mockClear();
  signedInAs(LEAD);
});

afterEach(() => {
  jest.useRealTimers();
});

const rows = () => within(screen.getByRole('region', { name: 'Viewers' })).getAllByRole('link');

describe('Team viewers page (LAB-3504)', () => {
  it('shows the Figma example: title, counts, role mix and one row per viewer, most recent first', () => {
    render(<TeamViewersView data={ACME} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Who viewed Acme' })).toBeInTheDocument();
    expect(screen.getByText('3 members viewed Acme’s team profile in the last 2 weeks.')).toBeInTheDocument();
    expect(screen.getByText('3 viewers · last 2 weeks')).toBeInTheDocument();
    expect(screen.getByText('1 investor · 1 founder · 1 engineer')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Only signed-in members who opened Acme’s team page are counted. Someone who came back counts once.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to Acme/ })).toHaveAttribute('href', '/teams/team-acme');

    const [daniel, sara, wei] = rows();
    expect(daniel).toHaveAttribute('href', '/members/m-daniel');
    expect(within(daniel).getByText('Daniel Okoye')).toBeInTheDocument();
    expect(within(daniel).getByText('Investor')).toBeInTheDocument();
    expect(within(daniel).getByText('Partner · Placeholder VC')).toBeInTheDocument();
    expect(within(daniel).getByText('Viewed 2 times · last 2 days ago')).toBeInTheDocument();
    expect(within(daniel).getByText('DO')).toBeInTheDocument();

    expect(sara).toHaveAttribute('href', '/members/m-sara');
    expect(within(sara).queryByText('Investor')).not.toBeInTheDocument();
    expect(within(sara).getByText('Founder · Fleek')).toBeInTheDocument();
    expect(within(sara).getByText('Viewed 6 days ago')).toBeInTheDocument();
    expect(sara.querySelector('img[src="https://cdn.example/sara.png"]')).toBeInTheDocument();

    expect(within(wei).getByText('Protocol Engineer · Filecoin Foundation')).toBeInTheDocument();
    expect(within(wei).getByText('Viewed more than a week ago')).toBeInTheDocument();
  });

  it('lists the missing fields in card order, with the button into the edit form', () => {
    render(<TeamViewersView data={{ ...ACME, missing: ['deals', 'focusAreas'] }} />);

    const card = screen.getByRole('region', { name: 'Missing from your team profile' });
    expect(within(card).getByText('This is what viewers saw as empty on Acme’s page.')).toBeInTheDocument();
    expect(
      within(card)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Focus areas', 'Deals for network teams']);
    expect(within(card).getByRole('link', { name: 'Keep your team profile up to date' })).toHaveAttribute(
      'href',
      '/teams/team-acme?edit=profile',
    );
  });

  it('shows all three missing fields with their Figma labels', () => {
    render(<TeamViewersView data={ACME} />);

    const card = screen.getByRole('region', { name: 'Missing from your team profile' });
    expect(
      within(card)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Focus areas', 'Events you’re going to', 'Deals for network teams']);
  });

  it('has no missing card when nothing is missing', () => {
    render(<TeamViewersView data={{ ...ACME, missing: [] }} />);

    expect(screen.queryByText('Missing from your team profile')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Keep your team profile up to date' })).not.toBeInTheDocument();
  });

  it('uses the singular for one viewer', () => {
    render(<TeamViewersView data={{ ...ACME, total: 1, roleMixLabel: '1 investor', viewers: [ACME.viewers[0]] }} />);

    expect(screen.getByText('1 member viewed Acme’s team profile in the last 2 weeks.')).toBeInTheDocument();
    expect(screen.getByText('1 viewer · last 2 weeks')).toBeInTheDocument();
  });

  it('keeps "2 weeks" when the API window is not 14 days', () => {
    render(<TeamViewersView data={{ ...ACME, windowDays: 30 }} />);

    expect(screen.getByText('3 members viewed Acme’s team profile in the last 2 weeks.')).toBeInTheDocument();
    expect(screen.getByText('3 viewers · last 2 weeks')).toBeInTheDocument();
  });

  it('says so when nobody viewed the team, with no role mix', () => {
    render(<TeamViewersView data={{ ...ACME, total: 0, roleMix: [], roleMixLabel: '', viewers: [] }} />);

    expect(screen.getByText('No members viewed Acme’s team profile in the last 2 weeks.')).toBeInTheDocument();
    expect(screen.getByText('0 viewers · last 2 weeks')).toBeInTheDocument();
    expect(screen.getByText('When signed-in members open Acme’s team page, they show up here.')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Viewers' })).queryAllByRole('link')).toHaveLength(0);
  });

  it('sends page viewed once, with counts and the email’s utm, and no names', () => {
    mockSearchParams.current = new URLSearchParams('utm_source=activation_email&utm_medium=email&utm_campaign=f1');
    const { rerender } = render(<TeamViewersView data={ACME} />);
    rerender(<TeamViewersView data={{ ...ACME }} />);

    expect(mockAnalytics.onTeamViewersPageViewed).toHaveBeenCalledTimes(1);
    expect(mockAnalytics.onTeamViewersPageViewed).toHaveBeenCalledWith({
      teamUid: 'team-acme',
      viewerCount: 3,
      investorCount: 1,
      missing: ['focusAreas', 'events', 'deals'],
      utm_source: 'activation_email',
      utm_campaign: 'f1',
    });
    expect(JSON.stringify(mockAnalytics.onTeamViewersPageViewed.mock.calls)).not.toMatch(/Daniel|Sara|Wei/);
  });

  it('sends null utm for a visit that did not come from the email', () => {
    render(<TeamViewersView data={ACME} />);

    expect(mockAnalytics.onTeamViewersPageViewed).toHaveBeenCalledWith(
      expect.objectContaining({ utm_source: null, utm_campaign: null }),
    );
  });

  it('sends the row click with the member and its position', () => {
    render(<TeamViewersView data={ACME} />);

    fireEvent.click(rows()[1]);

    expect(mockAnalytics.onTeamViewersMemberClicked).toHaveBeenCalledWith({
      teamUid: 'team-acme',
      memberUid: 'm-sara',
      position: 2,
      isInvestor: false,
    });
  });

  it('sends the profile button click with the missing fields', () => {
    render(<TeamViewersView data={ACME} />);

    fireEvent.click(screen.getByRole('link', { name: 'Keep your team profile up to date' }));

    expect(mockAnalytics.onTeamViewersUpdateProfileClicked).toHaveBeenCalledWith({
      teamUid: 'team-acme',
      missing: ['focusAreas', 'events', 'deals'],
    });
  });
});

describe('Team viewers outside the network (LAB-3556)', () => {
  it('has no visitors row and reads exactly as before when nobody signed out viewed', () => {
    render(<TeamViewersView data={ACME} />);

    expect(visitorsRow()).toBeUndefined();
    expect(screen.queryByText(/outside the network/)).not.toBeInTheDocument();
    expect(screen.getByText('3 members viewed Acme’s team profile in the last 2 weeks.')).toBeInTheDocument();
    expect(screen.getByText(ONLY_SIGNED_IN_NOTE)).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Viewers' })).getAllByRole('listitem')).toHaveLength(3);
  });

  it('counts visitors in the line and the heading, keeps the role mix, and adds one row after the members', () => {
    render(<TeamViewersView data={withVisitors(12)} />);

    expect(
      screen.getByText('3 members and 12 visitors outside the network viewed Acme’s team profile in the last 2 weeks.'),
    ).toBeInTheDocument();
    expect(screen.getByText('15 viewers · last 2 weeks')).toBeInTheDocument();
    expect(screen.getByText('1 investor · 1 founder · 1 engineer · 12 outside the network')).toBeInTheDocument();

    const items = within(screen.getByRole('region', { name: 'Viewers' })).getAllByRole('listitem');
    expect(items).toHaveLength(4);
    const row = items[3];
    expect(row).toBe(visitorsRow());
    expect(within(row).getByText('12 visitors outside the network')).toBeInTheDocument();
    expect(within(row).getByText("Viewed without signing in, so names aren't shown.")).toBeInTheDocument();
    expect(within(row).getByText('Last visit 1 day ago')).toBeInTheDocument();
    expect(rows()).toHaveLength(3);
  });

  it('names nobody in the visitors row and links nowhere', () => {
    render(<TeamViewersView data={withVisitors(2)} />);

    const row = visitorsRow()!;
    expect(row.querySelector('a, button')).toBeNull();
    expect(row.textContent).not.toMatch(/Acme|Daniel|Sara|Wei/);
  });

  it('no longer says only signed-in members are counted', () => {
    render(<TeamViewersView data={withVisitors(2)} />);

    expect(screen.queryByText(ONLY_SIGNED_IN_NOTE)).not.toBeInTheDocument();
    expect(
      screen.getByText(
        'Everyone who opened Acme’s team page is counted, signed in or not. Someone who came back counts once.',
      ),
    ).toBeInTheDocument();
  });

  it('shows only the visitors when no member viewed, with no empty line', () => {
    render(
      <TeamViewersView
        data={{
          ...ACME,
          total: 4,
          roleMix: [],
          roleMixLabel: '4 outside the network',
          viewers: [],
          outsideNetwork: { count: 4, lastViewedAt: daysAgo(3) },
        }}
      />,
    );

    expect(
      screen.getByText('4 visitors outside the network viewed Acme’s team profile in the last 2 weeks.'),
    ).toBeInTheDocument();
    expect(screen.getByText('4 viewers · last 2 weeks')).toBeInTheDocument();
    expect(within(visitorsRow()!).getByText('Last visit 3 days ago')).toBeInTheDocument();
    expect(
      screen.queryByText('When signed-in members open Acme’s team page, they show up here.'),
    ).not.toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Viewers' })).queryAllByRole('link')).toHaveLength(0);
  });

  it('uses the singular for one member and one visitor', () => {
    render(
      <TeamViewersView
        data={{ ...ACME, total: 2, viewers: [ACME.viewers[0]], outsideNetwork: { count: 1, lastViewedAt: daysAgo(2) } }}
      />,
    );

    expect(
      screen.getByText('1 member and 1 visitor outside the network viewed Acme’s team profile in the last 2 weeks.'),
    ).toBeInTheDocument();
    expect(screen.getByText('2 viewers · last 2 weeks')).toBeInTheDocument();
    expect(within(visitorsRow()!).getByText('1 visitor outside the network')).toBeInTheDocument();
  });

  it('leaves out the last visit when its date is missing', () => {
    render(<TeamViewersView data={withVisitors(2, null)} />);

    expect(within(visitorsRow()!).queryByText(/Last visit/)).not.toBeInTheDocument();
  });

  it('sends the total, visitors included, as the viewer count', () => {
    render(<TeamViewersView data={withVisitors(12)} />);

    expect(mockAnalytics.onTeamViewersPageViewed).toHaveBeenCalledWith(
      expect.objectContaining({ viewerCount: 15, investorCount: 1 }),
    );
  });
});

describe('Missing card only for viewers who may edit the team (LAB-3534)', () => {
  const card = () => screen.queryByRole('region', { name: 'Missing from your team profile' });
  const editButton = () => screen.queryByRole('link', { name: 'Keep your team profile up to date' });

  it('shows a team member who is not a lead the viewers, but no card and no edit button', () => {
    signedInAs(MEMBER, true);
    render(<TeamViewersView data={ACME} />);

    expect(rows()).toHaveLength(3);
    expect(card()).not.toBeInTheDocument();
    expect(editButton()).not.toBeInTheDocument();
  });

  it('shows a Team Admin of this team the missing card (LAB-3816)', () => {
    signedInAs({ ...MEMBER, adminTeams: ['team-acme'] }, true);
    render(<TeamViewersView data={ACME} />);

    expect(card()).toBeInTheDocument();
  });

  it('gives a lead of another team no card either', () => {
    signedInAs(OTHER_LEAD, true);
    render(<TeamViewersView data={ACME} />);

    expect(card()).not.toBeInTheDocument();
  });

  it('shows no card before the store knows the viewer', () => {
    signedInAs(null);
    render(<TeamViewersView data={ACME} />);

    expect(rows()).toHaveLength(3);
    expect(card()).not.toBeInTheDocument();
  });

  it('shows the card to a directory admin once their role is in the store', () => {
    signedInAs({ ...ADMIN, rbac: undefined } as IUserInfo);
    render(<TeamViewersView data={ACME} />);
    expect(card()).not.toBeInTheDocument();

    act(() => signedInAs(ADMIN, true));

    expect(card()).toBeInTheDocument();
    expect(editButton()).toHaveAttribute('href', '/teams/team-acme?edit=profile');
  });

  it('still sends page viewed with the missing fields for a non-lead member', () => {
    signedInAs(MEMBER, true);
    render(<TeamViewersView data={ACME} />);

    expect(mockAnalytics.onTeamViewersPageViewed).toHaveBeenCalledWith(
      expect.objectContaining({ missing: ['focusAreas', 'events', 'deals'] }),
    );
  });
});

describe('Team viewers page without a list (LAB-3504)', () => {
  it('tells a visitor outside the team that only its members can see it, and names nobody (LAB-3534)', () => {
    render(<TeamViewersMessage teamUid="team-acme" teamName="Acme" kind="forbidden" />);

    expect(screen.getByRole('heading', { level: 1, name: 'Who viewed Acme' })).toBeInTheDocument();
    expect(screen.getByText('Only Acme’s team members can see who viewed its team profile.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to Acme/ })).toHaveAttribute('href', '/teams/team-acme');
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
    expect(mockAnalytics.onTeamViewersPageViewed).not.toHaveBeenCalled();
  });

  it('offers Try again after a failed load, which renders the page again', () => {
    render(<TeamViewersMessage teamUid="team-acme" teamName="Acme" kind="error" />);

    expect(screen.getByText("We couldn't load this page.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(mockAnalytics.onTeamViewersPageViewed).not.toHaveBeenCalled();
  });
});
