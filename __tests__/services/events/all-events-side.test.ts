import { allEventsItem as item, namedHosts } from '@/services/events/all-events.fixtures';
import { goingEvents, recentPastLabel, todayRuleLabel, wentEvents, whoHosts } from '@/services/events/all-events.side';

/* LAB-3576: the List's side cards and the recent past bar. */

const TODAY = '2030-12-08';
const at = (uid: string, startDay: string, hosts: string[], hostLogo: string | null = null) =>
  item({ uid, startDay, startDate: `${startDay}T09:00:00.000Z`, hosts: namedHosts(...hosts), hostLogo });

describe('whoHosts', () => {
  it('counts hosts and co-hosts of events from a year ago on, the busiest first, then by name, top 4', () => {
    const items = [
      at('a', '2030-12-10', ['Protocol Labs', 'IPFS Foundation']),
      at('b', '2030-06-01', ['Protocol Labs']),
      at('c', '2029-12-08', ['Filecoin Foundation']), // a year ago to the day: in
      at('d', '2029-12-07', ['Filecoin Foundation', 'Old Host']), // a day earlier: out
      at('e', '2031-01-01', ['Filecoin Foundation']),
      at('f', '2030-11-01', ['Zed DAO']),
      at('g', '2030-11-02', ['Alpha Labs']),
    ];
    expect(whoHosts(items, TODAY).map((h) => [h.name, h.count])).toEqual([
      ['Filecoin Foundation', 2],
      ['Protocol Labs', 2],
      ['Alpha Labs', 1],
      ['IPFS Foundation', 1],
    ]);
  });

  it('counts an event in both lists once', () => {
    const shared = at('a', '2030-12-08', ['Protocol Labs']);
    const items = [shared, shared, at('b', '2030-12-09', ['Protocol Labs']), at('c', '2030-12-09', ['X'])];
    expect(whoHosts([...items, at('d', '2030-12-10', ['X'])], TODAY)[0]).toMatchObject({
      name: 'Protocol Labs',
      count: 2,
    });
  });

  it('is empty while fewer than two hosts have two or more events', () => {
    const items = [
      at('a', '2030-12-10', ['Protocol Labs']),
      at('b', '2030-12-11', ['Protocol Labs']),
      at('c', '2030-12-12', ['Filecoin Foundation']),
    ];
    expect(whoHosts(items, TODAY)).toEqual([]);
    expect(whoHosts([...items, at('d', '2030-12-13', ['Filecoin Foundation'])], TODAY)).toHaveLength(2);
  });

  it("takes a host's directory match from any of its events, as host or co-host; no match stays null (LAB-3639)", () => {
    const pl = { kind: 'team', uid: 'cmteam1', image: 'https://img.test/pl.png' } as const;
    const jane = { kind: 'member', uid: 'cmmem7', image: null } as const;
    const items = [
      at('a', '2030-12-10', ['Protocol Labs', 'Jane Doe']),
      item({
        uid: 'b',
        startDay: '2030-12-11',
        startDate: '2030-12-11T09:00:00.000Z',
        hosts: [
          { name: 'Filecoin Foundation', match: null },
          { name: 'Protocol Labs', match: pl },
          { name: 'Jane Doe', match: jane },
        ],
      }),
      at('c', '2030-12-12', ['Filecoin Foundation']),
    ];
    const byName = Object.fromEntries(whoHosts(items, TODAY).map((h) => [h.name, h.match]));
    expect(byName).toEqual({ 'Protocol Labs': pl, 'Jane Doe': jane, 'Filecoin Foundation': null });
  });

  it('takes the logo a host carries as the main host, never as a co-host', () => {
    const items = [
      at('a', '2030-12-10', ['Co Host', 'Protocol Labs'], 'https://logo.test/co.png'),
      at('b', '2030-12-11', ['Protocol Labs'], 'https://logo.test/pl.png'),
      at('c', '2030-12-12', ['Co Host']),
    ];
    const byName = Object.fromEntries(whoHosts(items, TODAY).map((h) => [h.name, h.logo]));
    expect(byName).toEqual({ 'Co Host': 'https://logo.test/co.png', 'Protocol Labs': 'https://logo.test/pl.png' });
  });
});

describe('goingEvents and wentEvents', () => {
  const items = [at('late', '2030-12-20', []), at('soon', '2030-12-09', []), at('other', '2030-12-10', [])];

  it('"You\'re going": the member\'s events, soonest first', () => {
    expect(goingEvents(items, new Set(['late', 'soon'])).map((i) => i.uid)).toEqual(['soon', 'late']);
  });

  it('"You went": most recent first', () => {
    expect(wentEvents(items, new Set(['late', 'soon'])).map((i) => i.uid)).toEqual(['late', 'soon']);
  });
});

describe('the recent past bar and the Today rule', () => {
  it.each([
    [1, 'Show the past event'],
    [3, 'Show the 3 past events'],
    [10, 'Show the 10 past events'],
    [37, 'Show the 10 most recent past events'],
  ])('%i past events: "%s"', (total, label) => {
    expect(recentPastLabel(total)).toBe(label);
  });

  it('reads the page\'s today as "Dec 8"', () => {
    expect(todayRuleLabel(TODAY)).toBe('Dec 8');
  });
});
