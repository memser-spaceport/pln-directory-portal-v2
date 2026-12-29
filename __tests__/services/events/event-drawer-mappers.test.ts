import {
  formatEventDateLine,
  tagColorIndex,
  toAgendaDays,
  toEventAccess,
  toEventAttendee,
  toEventDetail,
  toEventLinks,
  toEventUrl,
  toEventMode,
  toEventSocials,
  toEventTag,
  toMyGatheringPlans,
} from '@/services/events/event-drawer.mappers';
import { bareEventResponse, eventResponse } from '@/components/page/events/EventDrawer/EventDrawer.fixtures';

describe('event drawer mappers (LAB-3216)', () => {
  describe('tag colours, as the PL events app derives them', () => {
    it('uses the fixed pairs for the default tags, case-insensitively', () => {
      expect(toEventTag('Workshop')).toEqual({ name: 'Workshop', icon: '#FF1493', background: '#FFD9EB' });
      expect(toEventTag('pl event')).toEqual({ name: 'pl event', icon: '#FFB800', background: '#FEF3C7' });
    });

    it('hashes any other tag to a pair 1..15', () => {
      for (const name of ['AI', 'Conference', 'Talks & Presentation', '', 'x'.repeat(200)]) {
        const index = tagColorIndex(name);
        expect(index).toBeGreaterThanOrEqual(1);
        expect(index).toBeLessThanOrEqual(15);
      }
      // (hash << 5) - hash + charCode: "AI" = 65*31 + 73 = 2088; 2088 % 15 = 3; + 1 = 4
      expect(tagColorIndex('AI')).toBe(4);
      expect(toEventTag('AI')).toEqual({ name: 'AI', icon: '#00897B', background: '#00897B1F' });
    });
  });

  describe('mode and access', () => {
    it.each([
      ['IN-PERSON', 'In-Person'],
      ['IN_PERSON', 'In-Person'],
      ['in person', 'In-Person'],
      ['VIRTUAL', 'Virtual'],
      ['Hybrid', 'Hybrid'],
    ])('reads format %s as %s', (format, mode) => {
      expect(toEventMode(format)).toBe(mode);
    });

    it('falls back to the event type, and hides an unknown mode', () => {
      expect(toEventMode(null, 'VIRTUAL')).toBe('Virtual');
      expect(toEventMode('SOMETHING', 'INVITE_ONLY')).toBeNull();
    });

    it.each([
      ['PAID', 'PAID'],
      ['OPEN', 'FREE w/ RSVP'],
      ['Free w/ RSVP', 'FREE w/ RSVP'],
      ['FREE_WITH_RSVP', 'FREE w/ RSVP'],
      ['INVITE ONLY', 'INVITE ONLY'],
      ['invite_only', 'INVITE ONLY'],
    ])('reads access %s as %s', (option, access) => {
      expect(toEventAccess(option)).toBe(access);
    });

    it('hides an unknown access, unless the event itself is invite-only', () => {
      expect(toEventAccess('???')).toBeNull();
      expect(toEventAccess(null, null, 'INVITE_ONLY')).toBe('INVITE ONLY');
    });
  });

  describe('dates', () => {
    it('prints the date line in the gathering timezone with its UTC offset', () => {
      expect(formatEventDateLine('2026-11-19T23:00:00.000Z', '2026-11-20T02:00:00.000Z', 'America/New_York')).toBe(
        '19th Nov 2026, 18:00 - 19th Nov 2026, 21:00 (UTC -5:00)',
      );
      expect(formatEventDateLine('2030-12-01T09:00:00.000Z', '2030-12-05T18:00:00.000Z', 'Europe/Lisbon')).toBe(
        '1st Dec 2030, 09:00 - 5th Dec 2030, 18:00 (UTC +0:00)',
      );
    });

    it('falls back to UTC for an unknown timezone', () => {
      expect(formatEventDateLine('2030-12-01T09:00:00.000Z', '2030-12-01T10:00:00.000Z', 'Mars/Base')).toContain(
        '(UTC +0:00)',
      );
    });

    it('groups agenda sessions by day and skips unreadable ones', () => {
      const days = toAgendaDays(
        {
          sessions: [
            { name: 'Late', start_date: '2030-12-02T10:00:00.000Z', end_date: '2030-12-02T11:00:00.000Z' },
            {
              name: 'Early',
              startDate: '2030-12-01T09:00:00.000Z',
              endDate: '2030-12-01T10:00:00.000Z',
              description: 'Coffee',
            },
            { name: '', start_date: '2030-12-01T09:00:00.000Z' },
            { name: 'No date' },
            'nonsense',
          ],
        },
        'UTC',
      );
      expect(days).toEqual([
        { day: 'Day 1 - 1st Dec Sun', items: [{ time: '9:00 AM - 10:00 AM', title: 'Early', about: 'Coffee' }] },
        { day: 'Day 2 - 2nd Dec Mon', items: [{ time: '10:00 AM - 11:00 AM', title: 'Late' }] },
      ]);
      expect(toAgendaDays(null, 'UTC')).toEqual([]);
    });
  });

  describe('toEventDetail', () => {
    it('maps a full event', () => {
      const event = toEventDetail(eventResponse());
      expect(event.mode).toBe('In-Person');
      expect(event.access).toBe('FREE w/ RSVP');
      expect(event.tags.map((t) => t.name)).toEqual(['Conference', 'AI']);
      expect(event.hosts).toEqual([{ name: 'Protocol Labs', match: null }]);
      expect(event.agenda).toHaveLength(2);
      expect(event.address).toBe('Lisbon, Portugal');
      expect(event.gathering?.city).toBe('Lisbon');
      expect(event.gathering?.resources.map((r) => r.name)).toEqual(['Telegram', 'Shared notes']);
      expect(event.gathering?.events).toHaveLength(3);
      expect(event.viewer).toBeNull();
    });

    it('splits focus areas from topics, once each, in any spelling (LAB-3404)', () => {
      const base = eventResponse();
      const tags = ['FA4', 'Talks', ' fa4 ', 'FA1', 'FA5'].map((name) => ({ name, color: null }));
      const event = toEventDetail(eventResponse({ details: { ...base.details!, tags } }));
      expect(event.focusAreas).toEqual(['FA4', 'FA1']);
      expect(event.tags.map((t) => t.name)).toEqual(['Talks', 'FA5']);
    });

    it('prints the event in its own time zone, else the gathering’s, else UTC (LAB-3404)', () => {
      const own = toEventDetail(eventResponse({ timezone: 'America/Chicago' }));
      expect(own.timezone).toBe('America/Chicago');
      expect(own.dateLine).toContain('(UTC -6:00)');
      expect(own.agenda[0].items[0].time).toBe('3:00 AM - 4:00 AM');
      expect(own.gathering?.timezone).toBe('Europe/Lisbon');
      expect(toEventDetail(eventResponse()).timezone).toBe('Europe/Lisbon');
      expect(toEventDetail(eventResponse({ timezone: null })).timezone).toBe('Europe/Lisbon');
      expect(toEventDetail(eventResponse({ timezone: null, location: null })).timezone).toBe('UTC');
      expect(toEventDetail(eventResponse({ timezone: 'America/Chicago', location: null })).timezone).toBe(
        'America/Chicago',
      );
    });

    it('leaves empty tags, agenda and hosts empty', () => {
      const event = toEventDetail(bareEventResponse());
      expect(event.tags).toEqual([]);
      expect(event.agenda).toEqual([]);
      expect(event.hosts).toEqual([]);
      expect(event.description).toBeNull();
      expect(event.mode).toBe('In-Person'); // from PLEvent.type
      expect(event.access).toBeNull();
    });

    it('LAB-3324 R1: maps the location link from the details, and null when there is none', () => {
      const base = eventResponse();
      const url = 'https://www.google.com/maps/search/?api=1&query=Lisbon';
      expect(toEventDetail(eventResponse({ details: { ...base.details!, locationUrl: ` ${url} ` } })).locationUrl).toBe(
        url,
      );
      expect(toEventDetail(base).locationUrl).toBeNull();
      expect(toEventDetail(eventResponse({ details: null })).locationUrl).toBeNull();
    });

    it('LAB-3458: shows the event’s own venue address before its gathering, and never "Others"', () => {
      const venue = { address: 'Zhytomyr, Zhytomyr Oblast, Ukraine, 10000', latitude: 50.26, longitude: 28.67 };
      const others = { ...eventResponse().location!, location: 'Others' };
      expect(toEventDetail(eventResponse({ venue })).address).toBe('Zhytomyr, Zhytomyr Oblast, Ukraine, 10000');
      expect(toEventDetail(eventResponse({ venue, location: others })).address).toBe(
        'Zhytomyr, Zhytomyr Oblast, Ukraine, 10000',
      );
      expect(toEventDetail(eventResponse({ venue: null, location: others })).address).toBeNull();
      const online = { ...eventResponse().location!, location: 'Online', city: 'Online' };
      expect(toEventDetail(eventResponse({ venue: null, location: online })).address).toBeNull();
      expect(toEventDetail(eventResponse({ venue: null, location: online })).gathering?.city).toBe('');
      expect(toEventDetail(eventResponse({ venue: { address: '  ', latitude: 1, longitude: 2 } })).address).toBe(
        'Lisbon, Portugal',
      );
    });

    it('survives an event with no details and no location', () => {
      const event = toEventDetail(eventResponse({ details: null, location: null }));
      expect(event.gathering).toBeNull();
      expect(event.address).toBeNull();
      expect(event.timezone).toBe('UTC');
    });

    it("uses the event's logo as its picture, then its banner", () => {
      expect(
        toEventDetail(eventResponse({ logo: 'https://cdn.test/logo.png', banner: 'https://cdn.test/banner.png' }))
          .image,
      ).toBe('https://cdn.test/logo.png');
      expect(toEventDetail(eventResponse({ logo: null, banner: 'https://cdn.test/banner.png' })).image).toBe(
        'https://cdn.test/banner.png',
      );
      expect(toEventDetail(eventResponse({ logo: null, banner: null })).image).toBeNull();
    });

    it('falls back to the member hosts when the sync sent none', () => {
      const event = toEventDetail(bareEventResponse({ hosts: [{ uid: 'm-9', name: 'Iris Host', image: null }] }));
      expect(event.hosts).toEqual([{ name: 'Iris Host', match: null }]);
    });

    it('keeps the viewer only when they are going', () => {
      expect(
        toEventDetail(eventResponse({ viewerGoing: true, viewer: { showOnProfile: false, roles: [] } })).viewer,
      ).toEqual({
        showOnProfile: false,
        roles: [],
      });
      expect(toEventDetail(eventResponse({ viewerGoing: false, viewer: null })).viewer).toBeNull();
    });
  });

  it('maps a guests-list row with its team role and event roles', () => {
    const row = {
      memberUid: 'm-1',
      member: {
        name: 'Ana',
        image: { url: 'https://img/ana.png' },
        teamMemberRoles: [{ role: 'CEO', team: { uid: 't-1', name: 'Lighthouse' } }],
      },
      team: { uid: 't-1', name: 'Lighthouse', logo: null },
      events: [
        { uid: 'other', isHost: true },
        { uid: 'ev-1', isHost: false, isSpeaker: true, isSponsor: true },
      ],
      count: 12,
    };
    expect(toEventAttendee(row, 'ev-1')).toEqual({
      memberUid: 'm-1',
      name: 'Ana',
      image: 'https://img/ana.png',
      role: 'CEO',
      teamName: 'Lighthouse',
      roles: ['Speaker', 'Sponsor'],
    });
  });

  it('folds the caller rows at a gathering into plans', () => {
    const plans = toMyGatheringPlans([
      {
        event: { uid: 'a' },
        isSpeaker: true,
        topics: ['AI'],
        reason: 'hi',
        teamUid: 't-1',
        additionalInfo: { checkInDate: '2030-12-01', checkOutDate: '2030-12-03' },
        telegramId: '@me',
        officeHours: 'https://cal',
      },
      { event: { uid: 'b' } },
      { event: null },
    ]);
    expect(plans).toEqual({
      eventUids: ['a', 'b'],
      eventRoles: [
        { eventUid: 'a', roles: ['Speaker'] },
        { eventUid: 'b', roles: ['Attendee'] },
      ],
      topics: ['AI'],
      reason: 'hi',
      teamUid: 't-1',
      checkInDate: '2030-12-01',
      checkOutDate: '2030-12-03',
      telegramId: '@me',
      officeHours: 'https://cal',
    });
    expect(toMyGatheringPlans([]).eventUids).toEqual([]);
    expect(toMyGatheringPlans(undefined).eventUids).toEqual([]);
  });

  describe('LAB-3334: the event link (eventUrl)', () => {
    const REG = 'https://luma.com/n4ad0k9m';
    const registration = (name = 'Registration', link: unknown = REG) => ({
      name,
      link,
      description: 'Registration URL',
    });

    it('LAB-3334 R1: uses websiteUrl when it is a web address, even with a Registration resource', () => {
      const event = toEventDetail(eventResponse({ websiteUrl: 'https://lu.ma/labweek', resources: [registration()] }));
      expect(event.eventUrl).toBe('https://lu.ma/labweek');
      expect(event.websiteUrl).toBe('https://lu.ma/labweek');
    });

    it('LAB-3456: keeps both links: the website as the page, the registration for Register', () => {
      const site = 'https://lu.ma/labweek';
      for (const raw of [
        eventResponse({ websiteUrl: site, resources: [registration()] }),
        eventResponse({ websiteUrl: site, registrationUrl: REG }),
      ]) {
        expect(toEventDetail(raw)).toMatchObject({ eventUrl: site, registrationUrl: REG, registerUrl: REG });
      }
      // The stored registration link wins over the resource; unsafe links never count.
      expect(toEventLinks(site, 'https://reg.test/a', [registration()])).toEqual({
        eventUrl: site,
        registrationUrl: 'https://reg.test/a',
        registerUrl: 'https://reg.test/a',
      });
      expect(toEventLinks('javascript:alert(1)', 'javascript:alert(2)', [])).toEqual({
        eventUrl: null,
        registrationUrl: null,
        registerUrl: null,
      });
      expect(toEventLinks(site, null, [])).toEqual({ eventUrl: site, registrationUrl: null, registerUrl: site });
      expect(toEventLinks(null, null, [registration()])).toEqual({
        eventUrl: REG,
        registrationUrl: REG,
        registerUrl: REG,
      });
    });

    it('LAB-3334 R2: falls back to the Registration resource when websiteUrl is empty or not a web address', () => {
      for (const websiteUrl of [null, '', '   ', 'javascript:alert(1)', 'not a url']) {
        expect(toEventDetail(eventResponse({ websiteUrl, resources: [registration()] })).eventUrl).toBe(REG);
      }
    });

    it('LAB-3334 R2: skips other resources and a Registration resource with a bad link', () => {
      expect(
        toEventUrl('', [
          { name: 'Telegram', link: 'https://t.me/x' },
          registration('Registration', 'javascript:alert(1)'),
          registration('Registration', 42),
          registration('Registration', 'https://luma.com/second'),
        ]),
      ).toBe('https://luma.com/second');
    });

    it('LAB-3334 R3: null when neither link is a web address', () => {
      expect(toEventDetail(eventResponse({ websiteUrl: '', resources: [] })).eventUrl).toBeNull();
      expect(toEventUrl(null, [registration('Registration', 'ftp://x.test/a')])).toBeNull();
      expect(toEventUrl('', [registration('Registration', '')])).toBeNull();
      expect(toEventUrl('', [null, 'x', { link: REG }])).toBeNull();
      expect(toEventUrl('', undefined)).toBeNull();
    });

    it('LAB-3334 R4: the name match ignores case and spaces at the ends', () => {
      for (const name of ['registration', 'REGISTRATION', '  Registration  ', ' rEgIsTrAtIoN']) {
        expect(toEventUrl('', [registration(name)])).toBe(REG);
      }
      expect(toEventUrl('', [registration('Registration link')])).toBeNull();
    });
  });

  describe('LAB-3451: the social handles', () => {
    it('links each handle by the form rule, with the form label, and an email as mailto', () => {
      expect(
        toEventSocials({
          twitter: ['@plabs'],
          discord: ['https://discord.gg/abc'],
          telegram: ['labweek'],
          email: ['team@pl.xyz'],
        }),
      ).toEqual([
        { platform: expect.stringMatching(/Twitter/), href: 'https://x.com/plabs', label: 'x.com/plabs' },
        { platform: 'Discord', href: 'https://discord.gg/abc', label: 'discord.gg/abc' },
        { platform: 'Telegram', href: 'https://t.me/labweek', label: 't.me/labweek' },
        { platform: 'Email', href: 'mailto:team@pl.xyz', label: 'team@pl.xyz' },
      ]);
    });

    it('leaves out unsafe or empty handles, duplicates and bad input', () => {
      expect(
        toEventSocials({
          twitter: ['', '  ', 'plabs', 'https://x.com/plabs'],
          email: ['not an email', 'a@b.co?subject=x', 'javascript:alert(1)'],
          other: ['ftp://x.test', 'javascript:alert(1)'],
          bluesky: [42 as unknown as string],
        }),
      ).toEqual([{ platform: expect.stringMatching(/Twitter/), href: 'https://x.com/plabs', label: 'x.com/plabs' }]);
      for (const bad of [null, undefined, 'x', [], 1]) expect(toEventSocials(bad)).toEqual([]);
    });

    it('reads them from details.contactInfos of the event read; none when absent', () => {
      const base = eventResponse();
      const event = toEventDetail({
        ...base,
        details: { ...base.details!, contactInfos: { bluesky: ['pl.bsky.social'] } },
      });
      expect(event.socials).toEqual([
        {
          platform: 'Bluesky',
          href: 'https://bsky.app/profile/pl.bsky.social',
          label: 'bsky.app/profile/pl.bsky.social',
        },
      ]);
      expect(toEventDetail(eventResponse()).socials).toEqual([]);
      expect(toEventDetail(bareEventResponse()).socials).toEqual([]);
    });
  });
});
