import '@testing-library/jest-dom';

import MembersLayout from '@/app/members/(members-page)/layout';
import TeamsLayout from '@/app/teams/(teams-page)/layout';

jest.mock('@/analytics/members.analytics', () => ({
  useMemberAnalytics: () => new Proxy({}, { get: () => jest.fn() }),
}));
jest.mock('@/analytics/teams.analytics', () => ({ useTeamAnalytics: () => new Proxy({}, { get: () => jest.fn() }) }));

// The Node build, which the server runs; jsdom would resolve the browser build, which needs MessageChannel.
const { renderToString } = require('react-dom/server.node');

// LAB-3658: the filter rail waits in the browser for the URL (LAB-2888, LAB-2922). An empty rail column is hidden, so
// the list painted full width and moved 300px right when the rail appeared. The server HTML now holds the rail
// skeleton in that column.

const aside = (html: string) => {
  document.body.innerHTML = html;
  return document.querySelector('aside') as HTMLElement;
};

it.each([
  ['members', MembersLayout, ['343px', '279px', '503px']],
  ['teams', TeamsLayout, ['363px', '347px', '311px', '275px', '419px']],
])('the %s server HTML has the rail skeleton in the rail column, and the list', (_name, Layout, heights) => {
  const rail = aside(renderToString(<Layout filters={<p>Filter rail</p>} content={<p>The list</p>} />));

  expect(rail).not.toBeEmptyDOMElement();
  expect(rail.querySelector('[data-skeleton="filter-rail"]')).toBeInTheDocument();
  expect(
    Array.from(rail.querySelectorAll<HTMLElement>('[data-skeleton="filter-rail"] .root[style]')).map(
      (s) => s.style.height,
    ),
  ).toEqual(heights);
  expect(rail).not.toHaveTextContent('Filter rail');
  expect(document.body).toHaveTextContent('The list');
});
