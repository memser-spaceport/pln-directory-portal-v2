import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

import { CONTRIBUTORS_BODY } from '@/services/events/contributors.fixtures';

/* LAB-3646: `/events/contributors` loads the list on the server and shows the app's error state when the list can't
   load (the old page's answer, kept). The tab is the page's own read of ?tab= (contributors-page.test.tsx). */

const load = jest.fn();
jest.mock('@/services/events/contributors.service', () => ({ getEventContributors: () => load() }));

jest.mock('@/components/core/error', () => ({ __esModule: true, default: () => <div data-testid="error-state" /> }));

type PageProps = { people: unknown[]; teams: unknown[]; now: number };
jest.mock('@/components/page/events/contributors/ContributorsPage', () => ({
  ContributorsPage: (props: PageProps) => (
    <div
      data-testid="contributors"
      data-people={props.people.length}
      data-teams={props.teams.length}
      data-now={String(typeof props.now === 'number')}
    />
  ),
}));

import Page from '@/app/events/contributors/page';

const visit = async (query: Record<string, string | string[]> = {}) =>
  render(await Page({ searchParams: Promise.resolve(query) }));

beforeEach(() => {
  load.mockReset();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

it('hands the page both lists and the server clock', async () => {
  load.mockResolvedValue(CONTRIBUTORS_BODY);
  await visit();
  const page = screen.getByTestId('contributors');
  expect(page).toHaveAttribute('data-people', '5');
  expect(page).toHaveAttribute('data-teams', '3');
  expect(page).toHaveAttribute('data-now', 'true');
});

it('shows the error state when the list fails', async () => {
  load.mockRejectedValue(new Error('Contributors responded with 500'));
  await visit();
  expect(screen.getByTestId('error-state')).toBeInTheDocument();
  expect(screen.queryByTestId('contributors')).toBeNull();
});
