import React from 'react';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import { EventContributorsSection } from '@/components/page/events/contributors/EventContributorsSection';
import { toContributorsSummary } from '@/services/events/contributors';
import { CONTRIBUTORS_BODY, contributorPerson, contributorTeam } from '@/services/events/contributors.fixtures';

/* LAB-3646: the "Event contributors" tiles under the All Events List: the summary they load, their counts and mosaics,
   their links, and nothing while loading or on an error. */

jest.unmock('@tanstack/react-query');

const analytics = { onEventsContributorsTileClicked: jest.fn() };
jest.mock('@/analytics/events.analytics', () => ({ useEventsAnalytics: () => analytics }));

const realFetch = global.fetch;
const fetchMock = jest.fn();
beforeEach(() => {
  fetchMock.mockReset();
  analytics.onEventsContributorsTileClicked.mockClear();
  global.fetch = fetchMock as unknown as typeof fetch;
});
afterEach(() => {
  global.fetch = realFetch;
});

const answer = (body: unknown, ok = true) => ({ ok, status: ok ? 200 : 502, json: async () => body });

const renderSection = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retryDelay: 1 } } });
  return render(
    <QueryClientProvider client={client}>
      <EventContributorsSection />
    </QueryClientProvider>,
  );
};

const mosaic = (tile: 'people' | 'teams') =>
  Array.from(screen.getByTestId(`contributors-mosaic-${tile}`).querySelectorAll('img')).map((img) =>
    img.getAttribute('src'),
  );

it('asks the route once for the summary and shows both tiles with their counts', async () => {
  fetchMock.mockResolvedValue(answer(toContributorsSummary(CONTRIBUTORS_BODY)));
  renderSection();
  expect(await screen.findByRole('heading', { name: 'Event contributors' })).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock).toHaveBeenCalledWith('/api/events/contributors');
  expect(
    screen.getByText('Teams and people who hosted, spoke at or sponsored an event in the last 12 months'),
  ).toBeInTheDocument();

  const teams = screen.getByRole('link', { name: /^Teams/ });
  expect(teams).toHaveAttribute('href', '/events/contributors?tab=teams');
  expect(within(teams).getByText('3 teams · 2 hosted an event')).toBeInTheDocument();
  expect(
    within(teams).getByText(
      "The teams behind the network's events, from Protocol Labs to the funds that sponsor them.",
    ),
  ).toBeInTheDocument();

  const people = screen.getByRole('link', { name: /^People/ });
  expect(people).toHaveAttribute('href', '/events/contributors');
  expect(within(people).getByText('5 people · 2 hosted an event')).toBeInTheDocument();
  expect(
    within(people).getByText(
      'Members who hosted, spoke at or sponsored an event. Open a profile to see what else they do.',
    ),
  ).toBeInTheDocument();

  // Teams first, as the prototype.
  expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
    '/events/contributors?tab=teams',
    '/events/contributors',
  ]);
});

it('fills each mosaic with the first four that have a picture, in API order', async () => {
  const people = ['a', 'b', 'c', 'd', 'e', 'f'].map((uid, i) =>
    contributorPerson({ uid, image: i === 0 ? null : `https://img/${uid}.png` }),
  );
  const teams = ['t1', 't2', 't3'].map((uid, i) =>
    contributorTeam({ uid, logo: i === 1 ? null : `https://img/${uid}.png` }),
  );
  fetchMock.mockResolvedValue(answer(toContributorsSummary({ windowStart: '', people, teams })));
  renderSection();
  await screen.findByRole('heading', { name: 'Event contributors' });
  expect(mosaic('people')).toEqual([
    'https://img/b.png',
    'https://img/c.png',
    'https://img/d.png',
    'https://img/e.png',
  ]);
  expect(mosaic('teams')).toEqual(['https://img/t1.png', 'https://img/t3.png']);
});

it.each([
  ['people', /^People/],
  ['teams', /^Teams/],
] as const)('sends the %s tile click', async (tile, name) => {
  fetchMock.mockResolvedValue(answer(toContributorsSummary(CONTRIBUTORS_BODY)));
  renderSection();
  fireEvent.click(await screen.findByRole('link', { name }));
  expect(analytics.onEventsContributorsTileClicked).toHaveBeenCalledWith({ tile });
});

it('shows nothing while the summary loads', () => {
  fetchMock.mockReturnValue(new Promise(() => {}));
  const { container } = renderSection();
  expect(container).toBeEmptyDOMElement();
});

it('shows nothing when the summary fails, after its one retry', async () => {
  fetchMock.mockResolvedValue(answer({ error: 'Contributors are unavailable' }, false));
  const { container } = renderSection();
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(container).toBeEmptyDOMElement();
});

it('shows nothing for a body of another shape', async () => {
  fetchMock.mockResolvedValue(answer({ items: [] }));
  const { container } = renderSection();
  await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(container).toBeEmptyDOMElement();
});
