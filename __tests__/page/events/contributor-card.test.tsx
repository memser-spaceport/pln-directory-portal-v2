import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

import { ContributorCard } from '@/components/page/events/contributors/ContributorCard';
import type { Contributor } from '@/services/events/contributors.types';
import {
  CONTRIBUTORS_NOW,
  contributorPerson,
  contributorTeam,
  lastEvent,
} from '@/services/events/contributors.fixtures';

/* LAB-3646: one card on the Event contributors page, with every optional line present and missing. */

jest.mock('@/hooks/useDefaultAvatar', () => ({ getDefaultAvatar: (seed: string) => `default-avatar:${seed}` }));

const renderCard = (contributor: Contributor) => {
  render(<ContributorCard contributor={contributor} now={CONTRIBUTORS_NOW} />);
  return screen.getByRole('link');
};
const img = (link: HTMLElement) => link.querySelector('img') as HTMLImageElement;

it("shows a person's photo, name, role and team, city, focus areas, roles, event count and last event", () => {
  const link = renderCard(
    contributorPerson({
      uid: 'p1',
      name: 'Ada Lovelace',
      image: 'https://img/ada.png',
      role: 'Founder',
      team: { uid: 't1', name: 'Protocol Labs' },
      city: 'Lisbon',
      hosted: 2,
      spoke: 1,
      sponsored: 1,
      events: 3,
      focusAreas: ['FA3', 'FA1'],
      lastEvent: lastEvent({ city: 'Berlin' }),
    }),
  );
  expect(link).toHaveAttribute('href', '/members/p1');
  expect(img(link)).toHaveAttribute('src', 'https://img/ada.png');
  expect(img(link).parentElement?.className).toContain('avatarRound');
  expect(screen.getByText('Founder · Protocol Labs')).toBeInTheDocument();
  expect(screen.getByText('Lisbon')).toBeInTheDocument();
  expect(screen.getByText('AI & Robotics')).toBeInTheDocument();
  expect(screen.getByText('Digital Human Rights')).toBeInTheDocument();
  expect(screen.getByText('Host · Speaker · Sponsor')).toBeInTheDocument();
  // The distinct events, not the sum of the role counts (4).
  expect(link).toHaveTextContent('3 events');
  expect(screen.getByText('Last: Berlin')).toBeInTheDocument();
});

it('leaves out the lines a person has no data for, and uses the default avatar', () => {
  const link = renderCard(contributorPerson({ uid: 'p2', name: 'Ben', spoke: 1, events: 1 }));
  expect(img(link)).toHaveAttribute('src', 'default-avatar:Ben');
  expect(link.querySelector('[class*="sub"]')).toBeNull();
  expect(link.querySelector('[class*="city"]')).toBeNull();
  expect(link.querySelector('[class*="focus"]')).toBeNull();
  expect(link.querySelector('[class*="last"]')).toBeNull();
  expect(link).toHaveTextContent('1 event');
  expect(link).not.toHaveTextContent('1 events');
  expect(screen.getByText('Speaker')).toBeInTheDocument();
});

it.each([
  [{ role: 'Researcher', team: null }, 'Researcher'],
  [{ role: null, team: { uid: 't', name: 'Molecule' } }, 'Molecule'],
])('shows the role or the team alone (%j)', (over, line) => {
  renderCard(contributorPerson(over));
  expect(screen.getByText(line)).toBeInTheDocument();
});

it.each([
  ['an online event', lastEvent({ online: true }), 'Last: Online'],
  ['a coming event', lastEvent({ startDate: '2027-01-20T09:00:00.000Z', city: 'Tokyo' }), 'Next: Tokyo'],
])('writes %s as %j', (_, event, text) => {
  renderCard(contributorPerson({ lastEvent: event }));
  expect(screen.getByText(text)).toBeInTheDocument();
});

it.each([
  ['no city', null],
  ['the catch-all "Others" gathering', 'Others'],
])('hides the event line for an event with %s that is not online', (_, city) => {
  const link = renderCard(contributorPerson({ lastEvent: lastEvent({ city }) }));
  expect(link).not.toHaveTextContent(/Last|Next|Others/);
});

it("shows a team's square logo, or the default team logo, and links to the team", () => {
  const link = renderCard(contributorTeam({ uid: 't3', name: 'Molecule', logo: 'https://img/m.png', hosted: 1 }));
  expect(link).toHaveAttribute('href', '/teams/t3');
  expect(img(link)).toHaveAttribute('src', 'https://img/m.png');
  expect(img(link).parentElement?.className).not.toContain('avatarRound');
  expect(link.querySelector('[class*="sub"]')).toBeNull();
});

it('uses the default team logo for a team with none', () => {
  const link = renderCard(contributorTeam({ name: 'No Logo' }));
  expect(img(link)).toHaveAttribute('src', '/icons/team-default-profile.svg');
});
