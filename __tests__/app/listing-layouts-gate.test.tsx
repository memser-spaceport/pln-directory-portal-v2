/**
 * LAB-2888 (jobs, members) and LAB-2922 (teams): the URL sync withholds its children until it has read the URL into
 * the filter store. It wraps the filter rail only, so the list itself is in the server HTML.
 */
import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

// The sync before hydration, as on the server: it renders its fallback, and nothing of what it wraps. Mocked under the
// pages' own syncs, so a page that does not pass its fallback on fails here.
jest.mock('@/components/common/filters/FilterStoreUrlSync', () => ({
  FilterStoreUrlSync: ({ fallback }: { fallback?: ReactNode }) => fallback ?? null,
}));

import JobsLayout from '@/app/jobs/(jobs-page)/layout';
import MembersLayout from '@/app/members/(members-page)/layout';
import TeamsLayout from '@/app/teams/(teams-page)/layout';

it.each([
  ['jobs', JobsLayout],
  ['members', MembersLayout],
  ['teams', TeamsLayout],
])('the %s list renders while the URL sync still withholds the filter rail', (_name, Layout) => {
  render(<Layout filters={<p>Filter rail</p>} content={<p>The list</p>} />);

  expect(screen.getByText('The list')).toBeInTheDocument();
  expect(screen.queryByText('Filter rail')).not.toBeInTheDocument();
  // `.filters:empty` hides the rail's column, and the list would move right when the rail comes (LAB-3835).
  expect(screen.getByRole('complementary')).not.toBeEmptyDOMElement();
});
