import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, within } from '@testing-library/react';

import { GoingCard, HostsCard } from '@/components/page/events/all-events/SideCards/SideCards';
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
  it('says "1 event" for one, and draws a generated mark for a host with no logo', () => {
    render(
      <HostsCard
        hosts={[
          { name: 'Protocol Labs', count: 6, logo: 'https://logo.test/pl.png' },
          { name: 'Zed DAO', count: 1, logo: null },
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
});
