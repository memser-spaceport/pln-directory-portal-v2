import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

import { CONTRIBUTORS_BODY } from '@/services/events/contributors.fixtures';

/* LAB-3646: `/events/contributors` loads the list on the server, opens the tab from ?tab=, and shows the app's error
   state when the list can't load (the old page's answer, kept). */

const load = jest.fn();
jest.mock('@/services/events/contributors.service', () => ({ getEventContributors: () => load() }));

jest.mock('@/components/core/error', () => ({ __esModule: true, default: () => <div data-testid="error-state" /> }));

type PageProps = { people: unknown[]; teams: unknown[]; initialTab: string; now: number };
jest.mock('@/components/page/events/contributors/ContributorsPage', () => ({
  ContributorsPage: (props: PageProps) => (
    <div
      data-testid="contributors"
      data-tab={props.initialTab}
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

it('opens People with both lists by default', async () => {
  load.mockResolvedValue(CONTRIBUTORS_BODY);
  await visit();
  const page = screen.getByTestId('contributors');
  expect(page).toHaveAttribute('data-tab', 'people');
  expect(page).toHaveAttribute('data-people', '5');
  expect(page).toHaveAttribute('data-teams', '3');
  expect(page).toHaveAttribute('data-now', 'true');
});

it.each([
  [{ tab: 'teams' }, 'teams'],
  [{ tab: 'other' }, 'people'],
  [{ tab: ['teams', 'people'] }, 'people'],
])('reads ?tab= %j as %s', async (query, tab) => {
  load.mockResolvedValue(CONTRIBUTORS_BODY);
  await visit(query);
  expect(screen.getByTestId('contributors')).toHaveAttribute('data-tab', tab);
});

it('shows the error state when the list fails', async () => {
  load.mockRejectedValue(new Error('Contributors responded with 500'));
  await visit();
  expect(screen.getByTestId('error-state')).toBeInTheDocument();
  expect(screen.queryByTestId('contributors')).toBeNull();
});
