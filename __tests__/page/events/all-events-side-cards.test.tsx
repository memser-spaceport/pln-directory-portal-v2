import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';

import { GoingCard, HostsCard } from '@/components/page/events/all-events/SideCards/SideCards';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { allEventsItem as item } from '@/services/events/all-events.fixtures';

/* LAB-3576: the side cards on their own. The page tests cover where they show. */

const events = ['a', 'b', 'c', 'd'].map((uid, i) =>
  item({ uid, name: `Event ${uid}`, startDate: `2030-12-1${i}T09:00:00.000Z` }),
);
const noop = () => {};

describe('GoingCard', () => {
  it('lists three and links "All N on your profile" when there are more', () => {
    render(
      <GoingCard
        events={events}
        past={false}
        profileHref="/members/m1"
        onOpen={noop}
        onPrepare={noop}
        onProfile={noop}
      />,
    );
    const card = screen.getByRole('region', { name: "You're going" });
    expect(within(card).getAllByRole('button')).toHaveLength(3);
    expect(within(card).getByRole('link', { name: 'All 4 on your profile' })).toHaveAttribute('href', '/members/m1');
  });

  it('reads "You went" on Past, and renders nothing with no event', () => {
    const { rerender } = render(
      <GoingCard
        events={events.slice(0, 1)}
        past
        profileHref="/members/m1"
        onOpen={noop}
        onPrepare={noop}
        onProfile={noop}
      />,
    );
    expect(screen.getByRole('region', { name: 'You went' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See on your profile' })).toBeInTheDocument();
    rerender(<GoingCard events={[]} past profileHref="/members/m1" onOpen={noop} onPrepare={noop} onProfile={noop} />);
    expect(screen.queryByRole('region')).toBeNull();
  });
});

describe('HostsCard', () => {
  it('LAB-3655: draws two namesakes linked to two people as two rows, each with its own profile', () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <HostsCard
        hosts={[
          { name: 'Kevin', count: 3, logo: null, match: { kind: 'member', uid: 'm2', image: null } },
          { name: 'Kevin', count: 2, logo: null, match: { kind: 'member', uid: 'm1', image: null } },
        ]}
        onPickHost={() => {}}
        onContributors={() => {}}
      />,
    );
    expect(
      screen.getAllByRole('link', { name: 'Open Kevin profile' }).map((link) => link.getAttribute('href')),
    ).toEqual(['/members/m2', '/members/m1']);
    expect(error.mock.calls.flat().join(' ')).not.toMatch(/same key/);
    error.mockRestore();
  });

  it('says "1 event" for one, and draws a generated mark for a host with no logo', () => {
    render(
      <HostsCard
        hosts={[
          { name: 'Protocol Labs', count: 6, logo: 'https://logo.test/pl.png', match: null },
          { name: 'Zed DAO', count: 1, logo: null, match: null },
        ]}
        onPickHost={noop}
        onContributors={noop}
      />,
    );
    const rows = screen.getAllByRole('button');
    expect(rows.map((r) => r.textContent)).toEqual(['Protocol Labs6 events', 'Zed DAO1 event']);
    const [pl, zed] = rows.map((r) => r.querySelector('img')?.getAttribute('src'));
    expect(pl).toBe('https://logo.test/pl.png');
    expect(zed).toBeTruthy();
    expect(zed).not.toBe(pl);
  });
  describe('matched hosts (LAB-3639)', () => {
    const TEAM = { kind: 'team', uid: 'cmteam1', image: 'https://img.test/pl-team.png' } as const;
    const MEMBER = { kind: 'member', uid: 'cmmem7', image: 'https://img.test/jane.jpg' } as const;
    const hosts = [
      { name: 'Protocol Labs', count: 6, logo: 'https://logo.test/events-app.png', match: TEAM },
      { name: 'Jane Doe', count: 3, logo: null, match: MEMBER },
      {
        name: 'No Photo',
        count: 2,
        logo: 'https://logo.test/no-photo.png',
        match: { ...MEMBER, uid: 'm2', image: null },
      },
      { name: 'Zed DAO', count: 2, logo: 'https://logo.test/zed.png', match: null },
    ];
    const renderCard = (over: Partial<React.ComponentProps<typeof HostsCard>> = {}) =>
      render(<HostsCard hosts={hosts} onPickHost={noop} onContributors={noop} {...over} />);
    const rowImg = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) }).querySelector('img')!;

    it('draws the match picture, else the events-app logo, else the generated mark; a member round', () => {
      renderCard();
      expect(rowImg('Protocol Labs')).toHaveAttribute('src', 'https://img.test/pl-team.png');
      expect(rowImg('Protocol Labs')).not.toHaveClass('memberPhoto');
      expect(rowImg('Jane Doe')).toHaveAttribute('src', 'https://img.test/jane.jpg');
      expect(rowImg('Jane Doe')).toHaveClass('teamLogo', 'memberPhoto');
      expect(rowImg('No Photo')).toHaveAttribute('src', 'https://logo.test/no-photo.png');
      expect(rowImg('Zed DAO')).toHaveAttribute('src', 'https://logo.test/zed.png');
    });

    it('a matched row with no picture anywhere gets the generated mark', () => {
      render(
        <HostsCard
          hosts={[{ name: 'Bare', count: 2, logo: null, match: { kind: 'team', uid: 't9', image: null } }]}
          onPickHost={noop}
          onContributors={noop}
        />,
      );
      expect(rowImg('Bare')).toHaveAttribute('src', getDefaultAvatar('Bare'));
    });

    it('ends a matched row with an arrow to the profile in a new tab; an unmatched row has none', () => {
      renderCard();
      const team = screen.getByRole('link', { name: 'Open Protocol Labs profile' });
      expect(team).toHaveAttribute('href', '/teams/cmteam1');
      expect(team).toHaveAttribute('target', '_blank');
      expect(team).toHaveAttribute('rel', 'noreferrer');
      expect(screen.getByRole('link', { name: 'Open Jane Doe profile' })).toHaveAttribute('href', '/members/cmmem7');
      expect(screen.queryByRole('link', { name: /Zed DAO/ })).toBeNull();
      const links = screen.getAllByRole('link').map((a) => a.getAttribute('aria-label') ?? a.textContent);
      expect(links).toEqual([
        'Open Protocol Labs profile',
        'Open Jane Doe profile',
        'Open No Photo profile',
        'See all contributors',
      ]);
    });

    it('keeps room for the arrow on every row only when a row has one', () => {
      const { container, rerender } = renderCard();
      expect(container.querySelector('ul')).toHaveClass('withArrows');
      rerender(<HostsCard hosts={hosts.map((h) => ({ ...h, match: null }))} onPickHost={noop} onContributors={noop} />);
      expect(container.querySelector('ul')).not.toHaveClass('withArrows');
    });

    it('the arrow opens the profile without filtering; the row still filters', () => {
      const onPickHost = jest.fn();
      const onHostProfile = jest.fn();
      renderCard({ onPickHost, onHostProfile });
      fireEvent.click(screen.getByRole('link', { name: 'Open Jane Doe profile' }));
      expect(onHostProfile).toHaveBeenCalledWith('member');
      expect(onPickHost).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole('button', { name: /^Protocol Labs/ }));
      expect(onPickHost).toHaveBeenCalledWith('Protocol Labs');
      expect(onHostProfile).toHaveBeenCalledTimes(1);
    });
  });
});
