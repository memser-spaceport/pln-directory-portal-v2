import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

import { eventResponse } from '@/components/page/events/EventDrawer/EventDrawer.fixtures';
import { EventSummary } from '@/components/page/events/EventDrawer/EventSummary';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { toEventDetail } from '@/services/events/event-drawer.mappers';
import type { EventDetailResponse } from '@/services/events/event-drawer.types';
import { defaultEventFormValues } from '@/services/events/event-form';
import { toPreviewEvent } from '@/services/events/event-form-view';

/*
 * LAB-3639: "Hosted by" in the drawer, as Polina's prototype draws it (a5a2ea9c2). A host the events API matches to one
 * member or team shows its picture and links to the profile in a new tab; any other host is plain text.
 */

type Details = NonNullable<EventDetailResponse['details']>;
type Party = Details['coHosts'][number];

const TEAM: Party = {
  name: 'Protocol Labs',
  logo: null,
  match: { kind: 'team', uid: 'cmteam1', image: 'https://img.test/pl.png' },
};
const MEMBER: Party = {
  name: 'Jane Doe',
  logo: null,
  match: { kind: 'member', uid: 'cmmem7', image: 'https://img.test/jane.jpg' },
};
const PLAIN: Party = { name: 'PL', logo: null, match: null };

const summary = (host: Party | null, coHosts: Party[] = [], onHostLink?: jest.Mock) => {
  const base = eventResponse();
  const event = toEventDetail({ ...base, details: { ...base.details!, host, coHosts } });
  return render(<EventSummary event={event} onHostLink={onHostLink} />);
};

const hostsLine = () => screen.getByText(/^Hosted by/, { selector: 'p' });

describe('Hosted by (LAB-3639)', () => {
  it('LAB-3655: two people with one name both show, each linking to their own profile', () => {
    const errors = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      summary({ name: 'Ada Lovelace', logo: null, match: { kind: 'member', uid: 'm1', image: null } }, [
        { name: 'Ada Lovelace', logo: null, match: { kind: 'member', uid: 'm3', image: null } },
      ]);
      const links = screen.getAllByRole('link', { name: 'Ada Lovelace' });
      expect(links.map((link) => link.getAttribute('href'))).toEqual(['/members/m1', '/members/m3']);
      expect(hostsLine().textContent).toBe('Hosted by Ada Lovelace and Ada Lovelace');
      // One React key per host: no "two children with the same key" warning.
      expect(errors.mock.calls.flat().join(' ')).not.toMatch(/same key/);
    } finally {
      errors.mockRestore();
    }
  });

  it('a team host and a member co-host: picture and name link to the profile in a new tab', () => {
    summary(TEAM, [MEMBER]);
    const team = screen.getByRole('link', { name: 'Protocol Labs' });
    expect(team).toHaveAttribute('href', '/teams/cmteam1');
    expect(team).toHaveAttribute('target', '_blank');
    expect(team).toHaveAttribute('rel', 'noreferrer');
    const teamMark = team.querySelector('img')!;
    expect(teamMark).toHaveAttribute('src', 'https://img.test/pl.png');
    expect(teamMark).toHaveClass('hostMark');
    expect(teamMark).not.toHaveClass('hostMarkMember');

    const member = screen.getByRole('link', { name: 'Jane Doe' });
    expect(member).toHaveAttribute('href', '/members/cmmem7');
    expect(member).toHaveAttribute('target', '_blank');
    expect(member.querySelector('img')).toHaveAttribute('src', 'https://img.test/jane.jpg');
    expect(member.querySelector('img')).toHaveClass('hostMark', 'hostMarkMember');

    expect(hostsLine().textContent).toBe('Hosted by Protocol Labs and Jane Doe');
  });

  it('a match with no picture: the generated mark, and still a link', () => {
    summary(null, [{ ...MEMBER, match: { kind: 'member', uid: 'cmmem7', image: null } }]);
    const member = screen.getByRole('link', { name: 'Jane Doe' });
    expect(member).toHaveAttribute('href', '/members/cmmem7');
    expect(member.querySelector('img')).toHaveAttribute('src', getDefaultAvatar('Jane Doe'));
  });

  it('a host that matches nobody, or two (the API sends no match): plain text, no picture, no link', () => {
    summary(PLAIN, [{ name: 'Shared Name', logo: null, match: null }]);
    expect(screen.queryByRole('link', { name: /PL|Shared Name/ })).toBeNull();
    expect(hostsLine().querySelector('img')).toBeNull();
    expect(screen.getByText('PL')).toHaveClass('hostName');
    expect(hostsLine().textContent).toBe('Hosted by PL and Shared Name');
  });

  it('an API without match fields: every host is text, as before', () => {
    summary({ name: 'Protocol Labs', logo: null }, [{ name: 'Jane Doe', logo: null }]);
    expect(hostsLine().querySelector('a, img')).toBeNull();
    expect(hostsLine().textContent).toBe('Hosted by Protocol Labs and Jane Doe');
  });

  it('three hosts read "A, B and C", the comma on the first name, matched or not', () => {
    summary(TEAM, [PLAIN, MEMBER]);
    expect(hostsLine().textContent).toBe('Hosted by Protocol Labs, PL and Jane Doe');
    expect(hostsLine().querySelectorAll('.hostComma')).toHaveLength(1);
  });

  it('tells the drawer which kind of host was pressed', () => {
    const onHostLink = jest.fn();
    summary(TEAM, [MEMBER], onHostLink);
    fireEvent.click(screen.getByRole('link', { name: 'Jane Doe' }));
    fireEvent.click(screen.getByRole('link', { name: 'Protocol Labs' }));
    expect(onHostLink.mock.calls).toEqual([['member'], ['team']]);
  });

  it('Preview: typed hosts match nobody, so they are text', () => {
    const values = {
      ...defaultEventFormValues('Europe/Lisbon'),
      name: 'Lisbon Meetup',
      startDay: '2030-01-28',
      startTime: '09:00',
      endDay: '2030-01-28',
      endTime: '18:00',
      hostName: 'Protocol Labs',
    };
    render(<EventSummary event={toPreviewEvent(values)} />);
    expect(hostsLine().textContent).toBe('Hosted by Protocol Labs');
    expect(hostsLine().querySelector('a, img')).toBeNull();
  });

  it('LAB-3655: Preview draws a picked host and co-host with their pictures and profile links', () => {
    const values = {
      ...defaultEventFormValues('Europe/Lisbon'),
      name: 'Lisbon Meetup',
      startDay: '2030-01-28',
      startTime: '09:00',
      endDay: '2030-01-28',
      endTime: '18:00',
      hostName: 'Ada Lovelace',
      hostLink: { kind: 'member' as const, uid: 'm1', image: 'https://img.test/ada.png' },
      coHosts: [
        {
          name: 'Protocol Labs',
          email: '',
          link: { kind: 'team' as const, uid: 't1', image: 'https://img.test/pl.png' },
        },
        { name: 'Free Text', email: '', link: null },
      ],
    };
    render(<EventSummary event={toPreviewEvent(values)} />);
    expect(hostsLine().textContent).toBe('Hosted by Ada Lovelace, Protocol Labs and Free Text');
    expect(screen.getByRole('link', { name: 'Ada Lovelace' })).toHaveAttribute('href', '/members/m1');
    expect(screen.getByRole('link', { name: 'Protocol Labs' })).toHaveAttribute('href', '/teams/t1');
    expect(Array.from(hostsLine().querySelectorAll('img'), (img) => img.getAttribute('src'))).toEqual([
      'https://img.test/ada.png',
      'https://img.test/pl.png',
    ]);
  });
});
