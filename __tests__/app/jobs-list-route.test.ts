/**
 * @jest-environment node
 *
 * `/api/jobs/list` sends the board's pages without the roles' descriptions (90% of the answer), and one role's read
 * (`jobUid`), which is where the drawer gets the description from, with it.
 */
import { NextRequest } from 'next/server';

const mockGetJobsList = jest.fn();
jest.mock('@/app/actions/jobs.actions', () => ({ getJobsList: (...args: unknown[]) => mockGetJobsList(...args) }));
jest.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined }) }));
const mockCustomFetch = jest.fn();
jest.mock('@/utils/fetch-wrapper', () => ({ customFetch: (...args: unknown[]) => mockCustomFetch(...args) }));

import { GET } from '@/app/api/jobs/list/route';
import { fetchJobByUid, fetchJobsList } from '@/services/jobs/jobs.service';

const LIST = {
  page: 2,
  limit: 50,
  total: 1,
  totalGroups: 1,
  totalRoles: 1,
  groups: [
    {
      team: { uid: 't1', name: 'Team' },
      roles: [{ uid: 'r1', roleTitle: 'Engineer', descriptionHtml: '<p>Body</p>' }],
    },
  ],
};

beforeEach(() => {
  mockGetJobsList.mockReset().mockResolvedValue({ data: LIST });
  // The browser's own calls, answered by the real route.
  mockCustomFetch.mockImplementation((url: string) => GET(new NextRequest(`http://localhost${url}`)));
});

it.each([1, 2])('sends page %i without descriptions, each role marked', async (page) => {
  const list = await fetchJobsList(new URLSearchParams({ q: 'engineer' }), page);

  expect(list.groups[0].roles).toEqual([{ uid: 'r1', roleTitle: 'Engineer', descriptionOmitted: true }]);
  expect(list.totalRoles).toBe(1);
});

it("sends the description on one role's read", async () => {
  const group = await fetchJobByUid('r1');

  expect(group?.roles).toEqual([{ uid: 'r1', roleTitle: 'Engineer', descriptionHtml: '<p>Body</p>' }]);
});

it('keeps the status of a failed read', async () => {
  mockGetJobsList.mockResolvedValue({ isError: true, status: 401 });

  expect((await GET(new NextRequest('http://localhost/api/jobs/list?saved=true'))).status).toBe(401);
});
