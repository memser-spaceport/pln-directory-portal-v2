import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { allEventsItem as item, namedHosts } from '@/services/events/all-events.fixtures';
import {
  cityRows,
  hostRows,
  includesIgnoringCase,
  knownValues,
  searchStatus,
  uniqueIgnoringCase,
} from '@/services/events/calendar-facet-search';
import type { HostSuggestion } from '@/services/events/event-submission.types';

/* LAB-3713: what the calendar modal's city and host search finds, in what order, and what each row says. */

const inCity = (city: string, n = 1) => Array.from({ length: n }, (_, i) => item({ uid: `${city}${i}`, city }));
const by = (host: string, n = 1) =>
  Array.from({ length: n }, (_, i) => item({ uid: `${host}${i}`, hosts: namedHosts(host) }));
const person = (name: string, over: Partial<HostSuggestion> = {}): HostSuggestion => ({
  kind: 'member',
  uid: `m-${name}`,
  name,
  image: null,
  team: null,
  ...over,
});
const team = (name: string, over: Partial<HostSuggestion> = {}) =>
  person(name, { kind: 'team', uid: `t-${name}`, ...over });
const lines = (rows: { name: string; detail: string }[]) => rows.map((r) => `${r.name} | ${r.detail}`);
const names = (rows: { name: string }[]) => rows.map((r) => r.name);

describe('cities', () => {
  it('shows stored names as All Events does, once each, and drops what is not a city', () => {
    const known = knownValues('city', inCity('New York', 2), [
      { name: 'new york', count: 24 },
      { name: 'lisbon', count: 3 },
      { name: 'Lisbon, Portugal', count: 2 },
      { name: 'san-sebastian', count: 1 },
      { name: 'Online', count: 9 },
      { name: 'others', count: 9 },
    ]);
    expect(known.map((c) => [c.name, c.upcoming, c.total])).toEqual([
      ['New York', 2, 24],
      ['Lisbon', 0, 5],
      ['San-Sebastian', 0, 1],
    ]);
  });

  it('says how many are upcoming, else how many are past', () => {
    const known = knownValues('city', inCity('Berlin', 3), [
      { name: 'Berlin', count: 10 },
      { name: 'Bergen', count: 12 },
      { name: 'Bern', count: 1 },
    ]);
    expect(lines(cityRows(known, 'ber'))).toEqual([
      'Berlin | 3 upcoming',
      'Bergen | 12 past events',
      'Bern | 1 past event',
    ]);
  });

  it('ranks the same name, then a start, then a word start, then the rest; ties by upcoming, total, name', () => {
    const known = knownValues(
      'city',
      [...inCity('Yorkton', 1), ...inCity('Yorkville', 2)],
      [
        { name: 'Bayorka', count: 99 },
        { name: 'New York', count: 50 },
        { name: 'Yorba', count: 4 },
        { name: 'Yorka', count: 4 },
        { name: 'Yorkshire', count: 9 },
        { name: 'York', count: 1 },
        { name: 'Paris', count: 80 },
      ],
    );
    expect(names(cityRows(known, ' york '))).toEqual([
      'York',
      'Yorkville',
      'Yorkton',
      'Yorkshire',
      'Yorka',
      'New York',
      'Bayorka',
    ]);
    expect(names(cityRows(known, 'yorb'))).toEqual(['Yorba']);
    // One letter is enough, and no text finds nothing.
    expect(names(cityRows(known, 'p'))).toEqual(['Paris']);
    expect(cityRows(known, '  ')).toEqual([]);
  });

  it('takes a later word start over an earlier middle, and A to Z when all else is equal', () => {
    const known = knownValues(
      'city',
      [],
      [
        { name: 'Banana Nab', count: 1 },
        { name: 'Anab', count: 7 },
        { name: 'Beta', count: 1 },
        { name: 'Bern', count: 1 },
      ],
    );
    expect(names(cityRows(known, 'nab'))).toEqual(['Banana Nab', 'Anab']);
    expect(names(cityRows(known, 'be'))).toEqual(['Bern', 'Beta']);
  });

  it('finds an accented name by plain letters, and has no row limit', () => {
    const known = knownValues(
      'city',
      [],
      [{ name: 'São Paulo', count: 1 }, ...Array.from({ length: 30 }, (_, i) => ({ name: `Saint ${i}`, count: 1 }))],
    );
    expect(names(cityRows(known, 'sao'))).toEqual(['São Paulo']);
    expect(cityRows(known, 's')).toHaveLength(31);
  });
});

describe('hosts', () => {
  const known = knownValues(
    'host',
    [...by('Protocol Labs', 14), ...by('Annex', 1)],
    [
      { name: 'protocol labs', count: 40 },
      { name: 'Protocol Berg', count: 3 },
    ],
  );

  it('lists event hosts first, then the directory in its order; a name in both is one row', () => {
    const rows = hostRows(known, [team('Protocol VC'), team('PROTOCOL LABS '), person('Maria Protocolova')], 'proto');
    expect(lines(rows)).toEqual([
      'Protocol Labs | Team · 14 upcoming',
      'Protocol Berg | 3 past events',
      'Protocol VC | Team',
      'Maria Protocolova | Member',
    ]);
  });

  it('a late directory answer moves no event host', () => {
    const before = names(hostRows(known, [], 'proto'));
    const after = names(hostRows(known, [team('Protocol'), team('Protocol Berg')], 'proto'));
    expect(after.slice(0, before.length)).toEqual(before);
    expect(after).toEqual([...before, 'Protocol']);
  });

  it("says a member's team, and pictures: a team square, a member round, none generated", () => {
    const rows = hostRows(
      [],
      [person('Ada', { team: 'Acme', image: 'ada.png' }), team('Adax', { image: 'x.png' }), person('Adam')],
      'ada',
    );
    expect(lines(rows)).toEqual(['Ada | Acme', 'Adax | Team', 'Adam | Member']);
    expect(rows.map((r) => [r.picture?.src, r.picture?.round])).toEqual([
      ['ada.png', true],
      ['x.png', false],
      [getDefaultAvatar('Adam'), true],
    ]);
  });

  it('several profiles with one name are one row, "2 profiles", with no one\'s picture', () => {
    const twins = [person('Sam Lee', { image: 'a.png' }), person('sam lee', { uid: 'm2', image: 'b.png' })];
    const [alone] = hostRows([], twins, 'sam');
    expect([alone.name, alone.detail, alone.picture?.round]).toEqual(['Sam Lee', '2 profiles', false]);
    expect(alone.picture?.src).toBe(getDefaultAvatar('Sam Lee'));
    const hosted = knownValues('host', [], [{ name: 'SAM LEE', count: 2 }]);
    expect(lines(hostRows(hosted, twins, 'sam'))).toEqual(['SAM LEE | 2 profiles · 2 past events']);
  });

  it("has an event host's picture before the directory answers", () => {
    const match = { kind: 'member' as const, uid: 'm9', image: 'nia.png' };
    const events = knownValues('host', [item({ hosts: [{ name: 'Nia', match }] })], []);
    expect(hostRows(events, [], 'nia')[0].picture).toEqual({ src: 'nia.png', round: true });
  });

  it('shows at most 8 of each, and one past the 8 still has its count', () => {
    const many = knownValues(
      'host',
      [],
      Array.from({ length: 12 }, (_, i) => ({ name: `Lab ${i}`, count: 20 - i })),
    );
    const directory = Array.from({ length: 10 }, (_, i) => team(`Lab x${i}`));
    const rows = hostRows(many, [team('Lab 11'), ...directory], 'lab');
    expect(names(rows).slice(0, 8)).toEqual(['Lab 0', 'Lab 1', 'Lab 2', 'Lab 3', 'Lab 4', 'Lab 5', 'Lab 6', 'Lab 7']);
    expect(rows).toHaveLength(16);
    expect(lines(rows)[8]).toBe('Lab 11 | Team · 9 past events');
  });

  it('counts an event once for a host whatever the spelling, and leaves out a name the API would refuse', () => {
    const both = knownValues('host', [item({ hosts: namedHosts('Lab', 'LAB') })], []);
    expect(lines(hostRows(both, [], 'lab'))).toEqual(['Lab | 1 upcoming']);
    const [ok, long] = ['L'.repeat(120), 'L'.repeat(121)];
    expect(names(hostRows([], [team(ok), team(long)], 'l'))).toEqual([ok]);
    const events = knownValues(
      'host',
      [],
      [
        { name: ok, count: 1 },
        { name: long, count: 1 },
      ],
    );
    expect(names(hostRows(events, [], 'l'))).toEqual([ok]);
  });
});

describe('the status line', () => {
  const line = (
    facet: 'city' | 'host',
    rows: number,
    facets: 'loading' | 'failed' | 'ready',
    directory: 'off' | 'loading' | 'failed' | 'ready' = 'off',
  ) => searchStatus(facet, { text: ' xyz ', rows, facets, directory });

  it.each([
    ['city', 2, 'loading', 'off', 'Searching…'],
    ['city', 0, 'loading', 'off', 'Searching…'],
    ['host', 2, 'ready', 'loading', 'Searching members and teams…'],
    ['host', 0, 'ready', 'loading', 'Searching…'],
    ['host', 0, 'loading', 'ready', 'Searching…'],
    ['host', 0, 'failed', 'loading', 'Searching…'],
    ['host', 0, 'ready', 'off', 'Type 2 or more letters to search members and teams.'],
    ['host', 0, 'loading', 'off', 'Searching…'],
  ] as const)('%s, %i rows, facets %s, directory %s: %s', (facet, rows, facets, directory, expected) => {
    expect(line(facet, rows, facets, directory)).toEqual({ line: expected });
  });

  it('says no results only once every lookup answered, and nothing with rows', () => {
    expect(line('city', 0, 'ready')).toEqual({
      line: 'No results for “xyz”',
      hint: 'You can pick any city that has had an event.',
    });
    expect(line('host', 0, 'ready', 'ready')).toEqual({
      line: 'No results for “xyz”',
      hint: 'You can pick past hosts, members and teams.',
    });
    expect(line('city', 3, 'ready')).toBeNull();
    expect(line('host', 3, 'ready', 'ready')).toBeNull();
    expect(line('host', 3, 'ready', 'off')).toBeNull();
  });

  it('says what failed, with or without rows, and what to ask again', () => {
    expect(line('city', 1, 'failed')).toEqual({
      line: 'Could not load past cities.',
      retry: { facets: true, directory: false },
    });
    expect(line('host', 0, 'failed', 'ready')?.line).toBe('Could not load past hosts.');
    expect(line('host', 1, 'ready', 'failed')).toEqual({
      line: 'Could not search members and teams.',
      retry: { facets: false, directory: true },
    });
    expect(line('host', 0, 'failed', 'failed')).toEqual({
      line: 'Could not load all hosts.',
      retry: { facets: true, directory: true },
    });
  });
});

it('compares values trimmed and ignoring case; the first spelling wins', () => {
  expect(uniqueIgnoringCase(['Berlin', ' berlin', 'Paris'])).toEqual(['Berlin', 'Paris']);
  expect(includesIgnoringCase(['Berlin '], 'BERLIN')).toBe(true);
  expect(includesIgnoringCase(['Berlin'], 'Bern')).toBe(false);
});
