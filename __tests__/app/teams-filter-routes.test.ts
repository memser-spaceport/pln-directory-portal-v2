/**
 * @jest-environment node
 *
 * The five `/api/teams/*` filter routes send names and counts, not the teams of every option, and the filters built
 * from them show the same options, counts and order.
 */
import { NextRequest } from 'next/server';

import { GET as communityAffiliations } from '@/app/api/teams/community-affiliations/route';
import { GET as focusAreas } from '@/app/api/teams/focus-areas/route';
import { GET as fundingStages } from '@/app/api/teams/funding-stages/route';
import { GET as industryTags } from '@/app/api/teams/industry-tags/route';
import { GET as membershipSource } from '@/app/api/teams/membership-source/route';
import { processFilters } from '@/utils/team.utils';

const team = (n: number) => ({ uid: `team-${n}`, name: `Team ${n}`, logo: { url: 'https://example.com/logo.png' } });
// Not in alphabetical order, and one option without teams: both must survive.
const OPTIONS = [
  { uid: 'o1', title: 'Seed', definition: null, teams: [team(1), team(2)] },
  { uid: 'o2', title: 'Angel', definition: null, teams: [] },
  { uid: 'o3', title: 'IPO', definition: null, teams: [team(3)] },
];
const child = {
  uid: 'f2',
  title: 'Privacy',
  description: null,
  parentUid: 'f1',
  children: [],
  teamAncestorFocusAreas: [{ team: team(1) }],
};
const FOCUS_AREAS = [
  {
    uid: 'f1',
    title: 'Digital Human Rights',
    description: 'Long text',
    parentUid: null,
    children: [child],
    teamAncestorFocusAreas: [{ team: team(1) }, { team: team(2) }],
  },
  child,
];

const mockFetch = jest.fn();
beforeEach(() => {
  mockFetch.mockReset().mockImplementation(async (url: string) => ({
    ok: true,
    json: async () => (url.includes('/focus-areas') ? FOCUS_AREAS : OPTIONS),
  }));
  global.fetch = mockFetch as unknown as typeof fetch;
});

const read = async (route: (request: NextRequest) => Promise<Response>, query = '') =>
  (await route(new NextRequest(`http://localhost/api/teams/x${query}`))).json();

/* What a page loaded before the release counts (TEMPORARY, see `forPagesOpenBeforeTheRelease`). When that code goes,
   `lengthOf` and its uses here go with it. */
const lengthOf = (length: number) => ({ length });
const COUNTS = [
  { uid: 'o1', title: 'Seed', count: 2, teams: lengthOf(2) },
  { uid: 'o2', title: 'Angel', count: 0, teams: lengthOf(0) },
  { uid: 'o3', title: 'IPO', count: 1, teams: lengthOf(1) },
];
const CHILD = {
  uid: 'f2',
  title: 'Privacy',
  parentUid: 'f1',
  count: 1,
  children: [],
  teamAncestorFocusAreas: lengthOf(1),
};

it.each([
  ['community-affiliations', communityAffiliations],
  ['funding-stages', fundingStages],
  ['industry-tags', industryTags],
  ['membership-source', membershipSource],
])('%s sends names and counts in the order of the API', async (_name, route) => {
  expect(await read(route)).toEqual({ data: COUNTS });
});

it('focus-areas keeps the tree, with a count at every level', async () => {
  expect(await read(focusAreas, '?asks=Hiring|Funding')).toEqual({
    data: [
      {
        uid: 'f1',
        title: 'Digital Human Rights',
        parentUid: null,
        count: 2,
        children: [CHILD],
        teamAncestorFocusAreas: lengthOf(2),
      },
      CHILD,
    ],
  });
  expect(new URL(mockFetch.mock.calls[0][0], 'http://api').searchParams.get('askTags')).toBe('Hiring,Funding');
});

it('gives the filters their options, counts, order and ticks', async () => {
  const names = ['Seed', 'Angel', 'IPO', 'Not in the counts'];
  const values = { tags: names, membershipSources: names, fundingStage: names, technology: [], askTags: [] };
  const result = processFilters({
    searchParams: { fundingStage: 'IPO', communityAffiliations: 'Angel', focusAreas: 'Privacy' } as never,
    formattedValuesByFilter: values,
    formattedAvailableValuesByFilter: values,
    focusAreaData: (await read(focusAreas)).data,
    membershipSourceData: (await read(membershipSource)).data,
    communityAffiliationsData: (await read(communityAffiliations)).data,
    industryTags: (await read(industryTags)).data,
    fundingStages: (await read(fundingStages)).data,
  });
  const counts = [2, 0, 1, 0];
  const options = (selected?: string) =>
    names.map((value, i) => ({ value, selected: value === selected, disabled: false, count: counts[i] }));

  expect(result.fundingStage).toEqual(options('IPO'));
  expect(result.tags).toEqual(options());
  expect(result.membershipSources).toEqual(options());
  expect(result.communityAffiliations).toEqual(options('Angel').slice(0, 3));
  expect(result.focusAreas.selectedFocusAreas).toEqual([CHILD]);
});

it('still answers 500 when the API fails', async () => {
  mockFetch.mockResolvedValue({ ok: false, statusText: 'Bad' });

  expect((await industryTags(new NextRequest('http://localhost/api/teams/industry-tags'))).status).toBe(500);
});
