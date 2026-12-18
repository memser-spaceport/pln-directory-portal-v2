import {
  contributorEventLine,
  contributorOptions,
  contributorRoleLine,
  contributorSubLine,
  countContributorFilters,
  filterContributors,
  parseContributorsResponse,
  readContributorFilters,
  readContributorsTab,
  toContributorCounts,
  toContributorsSummary,
} from '@/services/events/contributors';
import {
  CONTRIBUTOR_PEOPLE,
  CONTRIBUTOR_TEAMS,
  CONTRIBUTORS_BODY,
  CONTRIBUTORS_NOW,
  contributorPerson,
  contributorTeam,
  lastEvent,
} from '@/services/events/contributors.fixtures';
import { encodeFilterValues } from '@/services/filters/encodeFilterValues';

/* LAB-3646: the Event contributors page's rules: the tab, filtering, the rail's options, the card lines, the tiles. */

const filters = (over: Record<string, string | string[]> = {}) => {
  const params = new URLSearchParams();
  Object.entries(over).forEach(([key, value]) =>
    params.set(key, Array.isArray(value) ? encodeFilterValues(value) : value),
  );
  return readContributorFilters(params);
};
const uids = (list: { uid: string }[]) => list.map((c) => c.uid);

describe('readContributorsTab', () => {
  it.each([
    ['teams', 'teams'],
    [null, 'people'],
    ['people', 'people'],
    ['Teams', 'people'],
    ['x', 'people'],
  ])('%s opens %s', (value, tab) => {
    expect(readContributorsTab(value)).toBe(tab);
  });
});

describe('filterContributors', () => {
  it('keeps everyone with no filters', () => {
    expect(uids(filterContributors(CONTRIBUTOR_PEOPLE, filters()))).toEqual(['p1', 'p2', 'p3', 'p4', 'p5']);
  });

  it.each([
    ['ada', ['p1']],
    ['FOUNDER', ['p1']],
    ['protocol labs', ['p1']],
    ['filecoin', ['p2']],
    ['researcher', ['p3']],
    ['berlin', ['p4']],
    ['  paris ', ['p5']],
    ['nobody', []],
  ])('search "%s" matches name, role, team or city', (search, expected) => {
    expect(uids(filterContributors(CONTRIBUTOR_PEOPLE, filters({ search })))).toEqual(expected);
  });

  it('searches a team by name and city', () => {
    expect(uids(filterContributors(CONTRIBUTOR_TEAMS, filters({ search: 'san fran' })))).toEqual(['t1']);
    expect(uids(filterContributors(CONTRIBUTOR_TEAMS, filters({ search: 'molecule' })))).toEqual(['t3']);
  });

  it.each([
    [['Hosts'], ['p1', 'p4']],
    [['Speakers'], ['p1', 'p2', 'p5']],
    [['Sponsors'], ['p3', 'p4']],
    [
      ['Hosts', 'Sponsors'],
      ['p1', 'p3', 'p4'],
    ],
  ])('Contributed as %j keeps anyone with any of them', (role, expected) => {
    expect(uids(filterContributors(CONTRIBUTOR_PEOPLE, filters({ role })))).toEqual(expected);
  });

  it.each([
    [['FA1'], ['p1', 'p5']],
    [['FA4'], ['p4']],
    [
      ['FA2', 'FA3'],
      ['p1', 'p2'],
    ],
  ])('Focus area %j keeps anyone in any of them', (focus, expected) => {
    expect(uids(filterContributors(CONTRIBUTOR_PEOPLE, filters({ focus })))).toEqual(expected);
  });

  it.each([
    [['Europe'], ['p1', 'p4', 'p5']],
    [['North America'], ['p2', 'p4']],
    [
      ['Asia-Pacific', 'North America'],
      ['p2', 'p3', 'p4'],
    ],
    [['Africa & Middle East'], []],
  ])('Region %j keeps anyone in any of them', (region, expected) => {
    expect(uids(filterContributors(CONTRIBUTOR_PEOPLE, filters({ region })))).toEqual(expected);
  });

  it('narrows by every filter at once', () => {
    expect(uids(filterContributors(CONTRIBUTOR_PEOPLE, filters({ role: ['Hosts'], region: ['Europe'] })))).toEqual([
      'p1',
      'p4',
    ]);
    expect(
      uids(filterContributors(CONTRIBUTOR_PEOPLE, filters({ role: ['Speakers'], focus: ['FA1'], region: ['Europe'] }))),
    ).toEqual(['p1', 'p5']);
    expect(uids(filterContributors(CONTRIBUTOR_PEOPLE, filters({ search: 'ada', role: ['Sponsors'] })))).toEqual([]);
    expect(uids(filterContributors(CONTRIBUTOR_TEAMS, filters({ role: ['Hosts'], focus: ['FA4'] })))).toEqual(['t3']);
  });
});

describe('contributorOptions', () => {
  it('counts over the whole list, in the rail order, and leaves out options nobody matches', () => {
    expect(contributorOptions(CONTRIBUTOR_PEOPLE)).toEqual({
      role: [
        { value: 'Hosts', count: 2, disabled: false },
        { value: 'Speakers', count: 3, disabled: false },
        { value: 'Sponsors', count: 2, disabled: false },
      ],
      focus: [
        { value: 'FA1', count: 2, disabled: false },
        { value: 'FA2', count: 1, disabled: false },
        { value: 'FA3', count: 1, disabled: false },
        { value: 'FA4', count: 1, disabled: false },
      ],
      region: [
        { value: 'Europe', count: 3, disabled: false },
        { value: 'North America', count: 2, disabled: false },
        { value: 'Asia-Pacific', count: 1, disabled: false },
      ],
    });
  });

  it('gives each tab its own counts', () => {
    const { role, focus, region } = contributorOptions(CONTRIBUTOR_TEAMS);
    expect(role.map((o) => [o.value, o.count])).toEqual([
      ['Hosts', 2],
      ['Speakers', 1],
      ['Sponsors', 2],
    ]);
    expect(focus.map((o) => o.value)).toEqual(['FA1', 'FA2', 'FA4']);
    expect(region.map((o) => [o.value, o.count])).toEqual([
      ['Europe', 2],
      ['North America', 1],
      ['Latin America', 1],
    ]);
  });

  it('keeps each selected option with 0, in the rail order, and still leaves out the unselected ones', () => {
    const speakersOnly = [
      contributorTeam({ hosted: 0, spoke: 1, sponsored: 0, focusAreas: ['FA2'], regions: ['Europe'] }),
    ];
    const { role, focus, region } = contributorOptions(speakersOnly, {
      roles: ['Sponsors'],
      focus: ['FA3'],
      regions: ['Africa & Middle East'],
    });
    expect(role.map((o) => [o.value, o.count])).toEqual([
      ['Speakers', 1],
      ['Sponsors', 0],
    ]);
    expect(focus.map((o) => [o.value, o.count])).toEqual([
      ['FA2', 1],
      ['FA3', 0],
    ]);
    expect(region.map((o) => [o.value, o.count])).toEqual([
      ['Europe', 1],
      ['Africa & Middle East', 0],
    ]);
  });
});

describe('countContributorFilters', () => {
  it('counts one per key in use', () => {
    const params = new URLSearchParams({ search: 'a', role: 'Hosts|Sponsors', region: 'Europe' });
    expect(countContributorFilters(params)).toBe(3);
    expect(countContributorFilters(new URLSearchParams())).toBe(0);
  });
});

describe('card lines', () => {
  it.each([
    [{ role: 'Founder', team: { uid: 't', name: 'PL' } }, 'Founder · PL'],
    [{ role: 'Founder', team: null }, 'Founder'],
    [{ role: null, team: { uid: 't', name: 'PL' } }, 'PL'],
    [{ role: ' ', team: null }, null],
    [{ role: 'Recruiter', team: { uid: 't', name: '--' } }, 'Recruiter'],
    [{ role: '-', team: { uid: 't', name: 'PL' } }, 'PL'],
    [{ role: null, team: null }, null],
  ])("a person's sub line from %j is %j", (over, line) => {
    expect(contributorSubLine(contributorPerson(over))).toBe(line);
  });

  it('gives a team no sub line', () => {
    expect(contributorSubLine(contributorTeam())).toBeNull();
  });

  it.each([
    [{ hosted: 1, spoke: 2, sponsored: 3 }, 'Host · Speaker · Sponsor'],
    [{ hosted: 0, spoke: 2, sponsored: 0 }, 'Speaker'],
    [{ hosted: 4, spoke: 0, sponsored: 1 }, 'Host · Sponsor'],
    [{ hosted: 0, spoke: 0, sponsored: 0 }, ''],
  ])('the role line for %j is %j', (counts, line) => {
    expect(contributorRoleLine(contributorTeam(counts))).toBe(line);
  });

  it.each([
    ['a past event in a city', lastEvent(), 'Last: Lisbon'],
    ['a past online event', lastEvent({ city: 'Lisbon', online: true }), 'Last: Online'],
    ['a coming event', lastEvent({ startDate: '2027-01-20T09:00:00.000Z', city: 'Tokyo' }), 'Next: Tokyo'],
    ['a coming online event', lastEvent({ startDate: '2027-01-20T09:00:00.000Z', online: true }), 'Next: Online'],
    ['no event', null, null],
    ['an event with no city', lastEvent({ city: null }), null],
    ['the catch-all "Others" gathering', lastEvent({ city: 'Others' }), null],
    ['an online "Others" event', lastEvent({ city: 'Others', online: true }), 'Last: Online'],
    ['an event with a blank city', lastEvent({ city: '  ' }), null],
  ])('%s reads %j', (_, event, line) => {
    expect(contributorEventLine(contributorPerson({ lastEvent: event }), CONTRIBUTORS_NOW)).toBe(line);
  });
});

describe('toContributorsSummary', () => {
  it('counts each list and who hosted, and takes the first four pictures in API order', () => {
    expect(toContributorsSummary(CONTRIBUTORS_BODY)).toEqual({
      people: {
        total: 5,
        hosted: 2,
        images: [
          { uid: 'p1', src: 'https://img/ada.png' },
          { uid: 'p3', src: 'https://img/cara.png' },
          { uid: 'p4', src: 'https://img/dan.png' },
        ],
      },
      teams: {
        total: 3,
        hosted: 2,
        images: [
          { uid: 't1', src: 'https://img/pl.png' },
          { uid: 't3', src: 'https://img/molecule.png' },
        ],
      },
    });
  });

  it('stops at four, skipping those with no picture', () => {
    const teams = ['a', 'b', 'c', 'd', 'e', 'f'].map((uid, i) =>
      contributorTeam({ uid, logo: i === 1 ? null : `https://img/${uid}.png` }),
    );
    const { teams: summary } = toContributorsSummary({ windowStart: '', people: [], teams });
    expect(summary.images.map((i) => i.uid)).toEqual(['a', 'c', 'd', 'e']);
  });
});

describe('parseContributorsResponse', () => {
  it('keeps a well-formed body as it is', () => {
    expect(parseContributorsResponse(JSON.parse(JSON.stringify(CONTRIBUTORS_BODY)))).toEqual(CONTRIBUTORS_BODY);
  });

  it('fills missing arrays and counts, and blanks empty strings', () => {
    const parsed = parseContributorsResponse({
      windowStart: 'w',
      people: [{ uid: 'p', name: 'P', image: '', role: '', city: ' ', team: null }],
      teams: [{ uid: 't', name: 'T', logo: '' }],
    });
    expect(parsed.people[0]).toEqual(contributorPerson({ uid: 'p', name: 'P', events: 0 }));
    expect(parsed.teams[0]).toEqual(contributorTeam({ uid: 't', name: 'T', events: 0 }));
  });

  it.each([[null], [{}], [{ people: [], teams: null }], [[]]])('throws on %j', (body) => {
    expect(() => parseContributorsResponse(body)).toThrow('unexpected shape');
  });
});

describe('toContributorCounts (LAB-3654)', () => {
  it('gives the All Events lede the tiles’ totals', () => {
    expect(toContributorCounts(CONTRIBUTORS_BODY)).toEqual({ teams: 3, people: 5 });
    expect(toContributorCounts({ ...CONTRIBUTORS_BODY, people: [] })).toEqual({ teams: 3, people: 0 });
  });
});
