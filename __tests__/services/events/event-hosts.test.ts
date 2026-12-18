import { eventResponse } from '@/components/page/events/EventDrawer/EventDrawer.fixtures';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';
import { toAllEventsItem } from '@/services/events/all-events.service';
import type { EventListItemResponse } from '@/services/events/all-events.types';
import { toEventDetail } from '@/services/events/event-drawer.mappers';
import type { EventDetailResponse } from '@/services/events/event-drawer.types';
import { hostHref, hostImage, toHostLink, toHostMatch, uniqueHosts } from '@/services/events/event-hosts';
import { toPastEventItem } from '@/services/events/past-events.mapper';

/* LAB-3639: hosts with the directory match the events API sends (BE LAB-3637), in the drawer and the All Events lists. */

const team = { kind: 'team', uid: 'cmteam1', image: 'https://img.test/pl.png' } as const;
const member = { kind: 'member', uid: 'cmmem7', image: null } as const;

describe('toHostMatch', () => {
  it('keeps a member or a team with a uid, and an image only when it is a non-empty string', () => {
    expect(toHostMatch(team)).toEqual(team);
    expect(toHostMatch(member)).toEqual(member);
    expect(toHostMatch({ kind: 'team', uid: ' cmteam1 ', image: '  ' })).toEqual({
      kind: 'team',
      uid: 'cmteam1',
      image: null,
    });
    expect(toHostMatch({ kind: 'member', uid: 'm1' })).toEqual({ kind: 'member', uid: 'm1', image: null });
  });

  it.each([
    ['missing', undefined],
    ['null', null],
    ['a string', 'cmteam1'],
    ['an unknown kind', { kind: 'project', uid: 'p1', image: null }],
    ['no uid', { kind: 'team', image: 'https://img.test/x.png' }],
    ['an empty uid', { kind: 'member', uid: ' ', image: null }],
    ['a number uid', { kind: 'member', uid: 7, image: null }],
  ])('reads %s as no match', (_label, value) => {
    expect(toHostMatch(value)).toBeNull();
  });
});

describe('toHostLink (LAB-3655)', () => {
  it('keeps a member or a team with a trimmed uid, and nothing else', () => {
    expect(toHostLink({ kind: 'member', uid: ' m1 ', image: 'x' })).toEqual({ kind: 'member', uid: 'm1' });
    expect(toHostLink({ kind: 'team', uid: 't1' })).toEqual({ kind: 'team', uid: 't1' });
  });

  it.each([
    ['missing', undefined],
    ['null', null],
    ['an unknown kind', { kind: 'project', uid: 'p1' }],
    ['an empty uid', { kind: 'team', uid: ' ' }],
    ['a number uid', { kind: 'member', uid: 7 }],
  ])('reads %s as no link', (_label, value) => {
    expect(toHostLink(value)).toBeNull();
  });
});

describe('uniqueHosts', () => {
  it('keeps the order, drops empty names and keeps the first of a name', () => {
    const entries = [
      { name: 'Protocol Labs', match: team },
      { name: ' ' },
      null,
      { name: 'Jane Doe', match: member },
      { name: 'Protocol Labs', match: null },
    ];
    expect(uniqueHosts(entries, { ignoreCase: false })).toEqual([
      { name: 'Protocol Labs', match: team },
      { name: 'Jane Doe', match: member },
    ]);
  });

  it('dedupes names whatever their case only when asked', () => {
    const entries = [{ name: 'Protocol Labs' }, { name: 'protocol labs' }];
    expect(uniqueHosts(entries, { ignoreCase: true }).map((h) => h.name)).toEqual(['Protocol Labs']);
    expect(uniqueHosts(entries, { ignoreCase: false }).map((h) => h.name)).toEqual(['Protocol Labs', 'protocol labs']);
  });
});

describe('hostHref and hostImage', () => {
  it('links a member to /members/<uid> and a team to /teams/<uid>', () => {
    expect(hostHref(member)).toBe('/members/cmmem7');
    expect(hostHref(team)).toBe('/teams/cmteam1');
    expect(hostHref({ kind: 'team', uid: 'a/b', image: null })).toBe('/teams/a%2Fb');
  });

  it("uses the match's image, else the generated mark for the name", () => {
    expect(hostImage({ name: 'Protocol Labs', match: team })).toBe('https://img.test/pl.png');
    expect(hostImage({ name: 'Jane Doe', match: member })).toBe(getDefaultAvatar('Jane Doe'));
  });
});

describe('toEventDetail hosts (detail API)', () => {
  const detail = (details: Partial<NonNullable<EventDetailResponse['details']>>) => {
    const base = eventResponse();
    return toEventDetail({ ...base, details: { ...base.details!, ...details } });
  };

  it('keeps the host and co-host matches in order', () => {
    const event = detail({
      host: { name: 'Protocol Labs', logo: null, match: team },
      coHosts: [
        { name: 'Jane Doe', logo: null, match: member },
        { name: 'PL', logo: null, match: null },
      ],
    });
    expect(event.hosts).toEqual([
      { name: 'Protocol Labs', match: team },
      { name: 'Jane Doe', match: member },
      { name: 'PL', match: null },
    ]);
  });

  it('reads an API without match, and a malformed match, as no match', () => {
    const event = detail({
      host: { name: 'Protocol Labs', logo: null },
      coHosts: [{ name: 'Jane Doe', logo: null, match: { kind: 'person', uid: 'x' } as never }],
    });
    expect(event.hosts).toEqual([
      { name: 'Protocol Labs', match: null },
      { name: 'Jane Doe', match: null },
    ]);
  });

  it('LAB-3655: shows namesakes matched to two people, and one person named twice once', () => {
    const ada = { kind: 'member', uid: 'm1', image: null } as const;
    const otherAda = { kind: 'member', uid: 'm3', image: null } as const;
    const event = detail({
      host: { name: 'Ada Lovelace', logo: null, match: ada },
      coHosts: [
        { name: 'Ada Lovelace', logo: null, match: otherAda },
        { name: 'ada lovelace', logo: null, match: ada },
        { name: 'ADA LOVELACE', logo: null, match: null },
      ],
    });
    expect(event.hosts).toEqual([
      { name: 'Ada Lovelace', match: ada },
      { name: 'Ada Lovelace', match: otherAda },
    ]);
  });

  it('LAB-3655: drops an unmatched host named like a matched one, in either order', () => {
    const ada = { kind: 'member', uid: 'm1', image: null } as const;
    const otherAda = { kind: 'member', uid: 'm3', image: null } as const;
    const matched = { name: 'Ada Lovelace', match: ada };
    const unmatched = { name: 'ada lovelace', match: null };
    const opts = { ignoreCase: true, byMatch: true };
    expect(uniqueHosts([unmatched, matched], opts)).toEqual([{ name: 'Ada Lovelace', match: ada }]);
    expect(uniqueHosts([matched, unmatched], opts)).toEqual([{ name: 'Ada Lovelace', match: ada }]);
    // Two matched namesakes both stay, wherever the unmatched one sits.
    expect(uniqueHosts([unmatched, matched, { name: 'Ada Lovelace', match: otherAda }], opts)).toEqual([
      { name: 'Ada Lovelace', match: ada },
      { name: 'Ada Lovelace', match: otherAda },
    ]);
    // Through the drawer mapper too.
    expect(
      detail({
        host: { name: 'Ada Lovelace', logo: null, match: null },
        coHosts: [{ name: 'Ada Lovelace', logo: null, match: ada }],
      }).hosts,
    ).toEqual([{ name: 'Ada Lovelace', match: ada }]);
  });

  it('LAB-3655: keeps the All Events lists by name, as before', () => {
    const ada = { kind: 'member', uid: 'm1', image: null } as const;
    const otherAda = { kind: 'member', uid: 'm3', image: null } as const;
    const entries = [
      { name: 'Ada Lovelace', match: ada },
      { name: 'Ada Lovelace', match: otherAda },
    ];
    expect(uniqueHosts(entries, { ignoreCase: false })).toEqual([{ name: 'Ada Lovelace', match: ada }]);
  });

  it('keeps the first of a name whatever its case', () => {
    const event = detail({
      host: { name: 'Protocol Labs', logo: null, match: team },
      coHosts: [{ name: 'protocol labs', logo: null, match: null }],
    });
    expect(event.hosts).toEqual([{ name: 'Protocol Labs', match: team }]);
  });
});

describe('All Events hosts (list API)', () => {
  const listRow = (over: Partial<EventListItemResponse>): EventListItemResponse => ({
    uid: 'e1',
    name: 'Lisbon Builders Night',
    startDate: '2030-12-03T18:00:00.000Z',
    endDate: '2030-12-03T21:00:00.000Z',
    allDay: false,
    timezone: 'UTC',
    format: 'IN_PERSON',
    accessOption: null,
    tags: [],
    isFeatured: false,
    logo: null,
    banner: null,
    host: null,
    coHosts: [],
    gathering: null,
    venue: null,
    goingCount: 0,
    faces: [],
    ...over,
  });

  it('upcoming: keeps the host and co-host matches; a missing match is none', () => {
    const item = toAllEventsItem(
      listRow({
        host: { name: 'Protocol Labs', logo: 'https://img.test/events-app.png', match: team },
        coHosts: [{ name: 'Jane Doe', match: member }, { name: 'PL' }],
      }),
    );
    expect(item.hosts).toEqual([
      { name: 'Protocol Labs', match: team },
      { name: 'Jane Doe', match: member },
      { name: 'PL', match: null },
    ]);
    expect(item.hostLogo).toBe('https://img.test/events-app.png');
  });

  it('upcoming: compares names as written, as before (the drawer ignores case)', () => {
    const item = toAllEventsItem(
      listRow({
        host: { name: 'Protocol Labs', logo: null },
        coHosts: [{ name: 'protocol labs' }, { name: 'Protocol Labs' }],
      }),
    );
    expect(item.hosts.map((h) => h.name)).toEqual(['Protocol Labs', 'protocol labs']);
  });

  it('past: keeps the matches and skips a malformed one', () => {
    const item = toPastEventItem(
      listRow({
        startDate: '2029-05-01T18:00:00.000Z',
        endDate: '2029-05-01T21:00:00.000Z',
        host: { name: 'Protocol Labs', logo: null, match: team },
        coHosts: [
          { name: 'Jane Doe', match: { kind: 'member', uid: '' } as never },
          { name: 'Ann', match: member },
        ],
      }),
    );
    expect(item?.hosts).toEqual([
      { name: 'Protocol Labs', match: team },
      { name: 'Jane Doe', match: null },
      { name: 'Ann', match: member },
    ]);
  });
});
