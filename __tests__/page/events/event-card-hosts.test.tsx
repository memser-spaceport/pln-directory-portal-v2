import React from 'react';
import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import { EventCard } from '@/components/page/events/all-events/EventCard';
import { allEventsItem, namedHosts } from '@/services/events/all-events.fixtures';
import type { AllEventsItem } from '@/services/events/all-events.types';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';

/** LAB-3684: the list card's "By <host>" faces show the same profile picture the drawer does. */
function renderCard(over: Partial<AllEventsItem>) {
  const { container } = render(
    <EventCard
      item={allEventsItem(over)}
      day="2030-12-03"
      going={false}
      live={false}
      highlighted={false}
      onOpen={jest.fn()}
      onPrepare={jest.fn()}
    />,
  );
  return [...container.querySelectorAll('img')].filter((img) => img.getAttribute('width') === '16');
}

describe('the card host faces (LAB-3684)', () => {
  it("shows a matched team's logo as a rounded square, and a matched member's photo", () => {
    const [team, member] = renderCard({
      hosts: [
        { name: 'Protocol Labs', match: { kind: 'team', uid: 't1', image: 'https://img/pl.png' } },
        { name: 'Jane Doe', match: { kind: 'member', uid: 'm1', image: 'https://img/jane.png' } },
      ],
    });
    expect(team).toHaveAttribute('src', 'https://img/pl.png');
    expect(team).toHaveClass('hostLogo');
    expect(member).toHaveAttribute('src', 'https://img/jane.png');
    expect(member).not.toHaveClass('hostLogo');
  });

  it("falls back to the event's host logo for the first host, then to a generated mark", () => {
    const [first, second] = renderCard({ hosts: namedHosts('Acme', 'Bare'), hostLogo: 'https://img/acme.png' });
    expect(first).toHaveAttribute('src', 'https://img/acme.png');
    expect(second).toHaveAttribute('src', getDefaultAvatar('Bare'));
  });

  it('keeps the generated mark for a match with no picture and an unmatched host', () => {
    const [noPicture, unmatched] = renderCard({
      hosts: [{ name: 'Jane Doe', match: { kind: 'member', uid: 'm1', image: null } }, ...namedHosts('Bare')],
    });
    expect(noPicture).toHaveAttribute('src', getDefaultAvatar('Jane Doe'));
    expect(unmatched).toHaveAttribute('src', getDefaultAvatar('Bare'));
  });

  it('puts no link on the card: the drawer links the hosts', () => {
    renderCard({ hosts: [{ name: 'Protocol Labs', match: { kind: 'team', uid: 't1', image: 'https://img/pl.png' } }] });
    expect(document.querySelector('a')).toBeNull();
  });
});
