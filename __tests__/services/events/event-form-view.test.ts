import { eventResponse } from '@/components/page/events/EventDrawer/EventDrawer.fixtures';
import { defaultEventFormValues, toEventBody } from '@/services/events/event-form';
import { toEditableEvent, toPreviewEvent, type EventEditResponse } from '@/services/events/event-form-view';

/* The form filled from a stored event (edit page), and the event drawn from form values (Preview, read-only view). */

const stored = (over: Partial<EventEditResponse> = {}): EventEditResponse => ({
  ...eventResponse({
    uid: 'e1',
    name: 'Lisbon Meetup',
    startDate: '2030-01-28T09:00:00.000Z',
    endDate: '2030-01-29T18:00:00.000Z',
    logo: 'https://img/logo.png',
    websiteUrl: 'https://example.com',
  }),
  ...over,
});

describe('toEditableEvent', () => {
  it('fills the form from the event’s own fields, with clock times in its time zone', () => {
    const event = toEditableEvent(
      stored({
        status: 'DRAFT',
        timezone: 'Asia/Tokyo',
        logoUid: 'img-1',
        format: 'HYBRID',
        accessOption: 'INVITE',
        tags: ['Workshop', 'Workshop', 'Demo Day'],
        hostName: 'Protocol Labs',
        hostEmail: 'host@pl.xyz',
        coHosts: [{ name: 'Ann', email: 'ann@pl.xyz', link: null }, { name: 'Bo' }],
        registrationUrl: 'https://lu.ma/abc',
        meetingUrl: 'https://meet.x/y',
        contactInfos: { twitter: ['https://x.com/pl'] },
        agenda: {
          sessions: [{ name: 'Opening', start_date: '2030-01-28T10:00:00.000Z', end_date: '2030-01-28T10:30:00.000Z' }],
          agendaSummary: '10:00 Opening',
        },
        address: {
          address: 'Shibuya 1-1',
          city: 'Tokyo',
          country: 'Japan',
          latitude: 35.6,
          longitude: 139.7,
          locationUrl: 'https://maps.test/x',
          locationInstructions: '8th Floor',
        },
        updatedAt: '2030-01-01T00:00:00.000Z',
      }),
    );
    expect(event).toMatchObject({ uid: 'e1', status: 'DRAFT', logoUrl: 'https://img/logo.png' });
    expect(event.values).toMatchObject({
      name: 'Lisbon Meetup',
      timezone: 'Asia/Tokyo',
      startDay: '2030-01-28',
      startTime: '18:00',
      endDay: '2030-01-30',
      endTime: '03:00',
      chosenStartTime: '18:00',
      chosenEndTime: '03:00',
      format: 'HYBRID',
      accessOption: 'INVITE',
      tags: ['Workshop', 'Demo Day'],
      hostName: 'Protocol Labs',
      hostEmail: 'host@pl.xyz',
      coHosts: [
        { name: 'Ann', email: 'ann@pl.xyz' },
        { name: 'Bo', email: '' },
      ],
      registrationUrl: 'https://lu.ma/abc',
      meetingUrl: 'https://meet.x/y',
      websiteUrl: 'https://example.com',
      socialHandles: [{ platform: 'twitter', handle: 'https://x.com/pl' }],
      venue: 'Shibuya 1-1',
      place: { city: 'Tokyo', country: 'Japan', latitude: 35.6, longitude: 139.7, locationUrl: 'https://maps.test/x' },
      instruction: '8th Floor',
      logo: { kind: 'stored', uid: 'img-1', url: 'https://img/logo.png' },
    });
    expect(event.values.agenda).toEqual({
      sessions: [{ name: 'Opening', start_date: '2030-01-28T10:00:00.000Z', end_date: '2030-01-28T10:30:00.000Z' }],
      agendaSummary: '10:00 Opening',
    });
  });

  it('falls back to the event details and reads an event with no status as approved', () => {
    const raw = stored();
    const event = toEditableEvent(raw);
    expect(event.status).toBe('APPROVED');
    expect(event.values.hostName).toBe(raw.details?.host?.name ?? '');
    expect(event.values.tags).toEqual((raw.details?.tags ?? []).map((tag) => tag.name));
    expect(event.values.timezone).toBe(raw.location?.timezone);
    expect(event.values.venue).toBe('');
    expect(event.values.place).toBeNull();
  });

  it('keeps free text as the venue with no resolved place, and no logo as none', () => {
    const event = toEditableEvent(stored({ logo: null, address: { address: "My friend's garage" } }));
    expect(event.values.venue).toBe("My friend's garage");
    expect(event.values.place).toBeNull();
    expect(event.values.logo).toBeNull();
  });
});

/* LAB-3655: the saved host and co-host links, read from `details` so an edit sends them back as they are. */
describe('toEditableEvent: host links', () => {
  const adaMatch = { kind: 'member', uid: 'm1', image: 'https://img.test/ada.png' } as const;
  const linked = (over: Partial<EventEditResponse> = {}, details: Record<string, unknown> = {}) => {
    const base = stored(over);
    return { ...base, details: { ...base.details!, ...details } } as EventEditResponse;
  };

  it('reads the host link with the picture of the profile it matches', () => {
    const event = toEditableEvent(
      linked(
        { hostName: 'Ada Lovelace' },
        { host: { name: 'Ada Lovelace', logo: null, match: adaMatch, link: { kind: 'member', uid: 'm1' } } },
      ),
    );
    expect(event.values.hostLink).toEqual({ kind: 'member', uid: 'm1', image: 'https://img.test/ada.png' });
    // What typing "Ada Lovelace" back after an edit restores.
    expect(event.values.hostLinkRestore).toEqual({ name: 'Ada Lovelace', link: event.values.hostLink });
  });

  it('keeps the generated mark (no image) for a link whose match is another profile or missing', () => {
    const other = toEditableEvent(
      linked({}, { host: { name: 'Protocol Labs', logo: null, match: adaMatch, link: { kind: 'team', uid: 't1' } } }),
    );
    expect(other.values.hostLink).toEqual({ kind: 'team', uid: 't1', image: null });
    const none = toEditableEvent(
      linked({}, { host: { name: 'Protocol Labs', logo: null, link: { kind: 'team', uid: 't1' } } }),
    );
    expect(none.values.hostLink).toEqual({ kind: 'team', uid: 't1', image: null });
  });

  it.each([
    ['an older API (no link)', { name: 'Protocol Labs', logo: null, match: adaMatch }],
    ['a null link', { name: 'Protocol Labs', logo: null, link: null }],
    ['a malformed link', { name: 'Protocol Labs', logo: null, link: { kind: 'project', uid: 'p1' } }],
  ])('reads %s as an unknown host link, which an edit leaves out', (_label, host) => {
    const values = toEditableEvent(linked({}, { host })).values;
    expect(values.hostLink).toBeUndefined();
    expect('hostLink' in toEventBody(values, null)).toBe(false);
  });

  it('takes no host link from a details host with another name', () => {
    const event = toEditableEvent(
      linked(
        { hostName: 'Someone Else' },
        { host: { name: 'Protocol Labs', logo: null, link: { kind: 'team', uid: 't1' } } },
      ),
    );
    expect(event.values.hostLink).toBeUndefined();
  });

  it('pairs each co-host row with the link of the same name, namesakes in order', () => {
    const event = toEditableEvent(
      linked(
        {
          coHosts: [
            { name: 'Ada Lovelace', email: 'a1@pl.xyz' },
            { name: 'Free Text', email: null },
            { name: 'ada lovelace', email: 'a2@pl.xyz' },
          ],
        },
        {
          coHosts: [
            { name: 'Ada Lovelace', logo: null, match: adaMatch, link: { kind: 'member', uid: 'm1' } },
            { name: 'Free Text', logo: null, match: null, link: null },
            { name: 'Ada Lovelace', logo: null, match: null, link: { kind: 'member', uid: 'm3' } },
          ],
        },
      ),
    );
    const adaLink = { kind: 'member', uid: 'm1', image: 'https://img.test/ada.png' } as const;
    const otherAda = { kind: 'member', uid: 'm3', image: null } as const;
    expect(event.values.coHosts).toEqual([
      { name: 'Ada Lovelace', email: 'a1@pl.xyz', link: adaLink, linkRestore: { name: 'Ada Lovelace', link: adaLink } },
      { name: 'Free Text', email: '', link: undefined, linkRestore: { name: 'Free Text', link: undefined } },
      {
        name: 'ada lovelace',
        email: 'a2@pl.xyz',
        link: otherAda,
        linkRestore: { name: 'ada lovelace', link: otherAda },
      },
    ]);
  });

  it('takes a co-host link by name, never by place: another order, or a name the details lack', () => {
    const event = toEditableEvent(
      linked(
        {
          coHosts: [
            { name: 'Grace Hopper', email: null },
            { name: 'Renamed Later', email: null },
            { name: 'Protocol Labs', email: null },
          ],
        },
        {
          coHosts: [
            { name: 'Protocol Labs', logo: null, link: { kind: 'team', uid: 't1' } },
            { name: 'Old Name', logo: null, link: { kind: 'member', uid: 'm9' } },
            { name: 'Grace Hopper', logo: null, link: { kind: 'member', uid: 'm2' } },
          ],
        },
      ),
    );
    expect(event.values.coHosts.map((row) => row.link?.uid ?? null)).toEqual(['m2', null, 't1']);
    // A row with no co-host of its name in the read is unknown, not unlinked: an edit sends no link for it.
    expect(event.values.coHosts[1].link).toBeUndefined();
    expect('link' in toEventBody(event.values, null).coHosts![1]).toBe(false);
  });

  it('reads the links of co-host rows that come from the details alone', () => {
    const event = toEditableEvent(
      linked(
        { coHosts: undefined },
        { coHosts: [{ name: 'Grace Hopper', logo: null, link: { kind: 'member', uid: 'm2' } }] },
      ),
    );
    expect(event.values.coHosts).toMatchObject([
      { name: 'Grace Hopper', email: '', link: { kind: 'member', uid: 'm2', image: null } },
    ]);
  });

  it('sends the saved links back unchanged on an edit, without their pictures', () => {
    const event = toEditableEvent(
      linked(
        {
          hostName: 'Ada Lovelace',
          coHosts: [
            { name: 'Protocol Labs', email: null },
            { name: 'Bo', email: null },
          ],
        },
        {
          host: { name: 'Ada Lovelace', logo: null, match: adaMatch, link: { kind: 'member', uid: 'm1' } },
          coHosts: [
            { name: 'Protocol Labs', logo: null, link: { kind: 'team', uid: 't1' } },
            { name: 'Bo', logo: null },
          ],
        },
      ),
    );
    const body = toEventBody(event.values, null);
    expect(body.hostLink).toEqual({ kind: 'member', uid: 'm1' });
    expect(body.coHosts).toEqual([
      { name: 'Protocol Labs', email: null, link: { kind: 'team', uid: 't1' } },
      { name: 'Bo', email: null },
    ]);
    // Bo has no link the form could read (none, or a hidden profile): the key is left out, so the backend keeps it.
    expect('link' in body.coHosts![1]).toBe(false);
  });

  it('sends null, which clears the stored link, once the visitor edits a loaded linked name', () => {
    const { values } = toEditableEvent(
      linked(
        { hostName: 'Ada Lovelace' },
        { host: { name: 'Ada Lovelace', logo: null, match: adaMatch, link: { kind: 'member', uid: 'm1' } } },
      ),
    );
    // What HostSection writes on a typed change.
    const body = toEventBody({ ...values, hostName: 'Ada L.', hostLink: null }, null);
    expect(body).toMatchObject({ hostName: 'Ada L.', hostLink: null });
  });
});

describe('toPreviewEvent', () => {
  const values = {
    ...defaultEventFormValues('Europe/Lisbon'),
    name: 'Lisbon Meetup',
    startDay: '2030-01-28',
    startTime: '09:00',
    endDay: '2030-01-28',
    endTime: '18:00',
  };

  it('draws a half-filled form: name and dates, nothing invented', () => {
    expect(toPreviewEvent(values)).toMatchObject({
      name: 'Lisbon Meetup',
      dateLine: '28th Jan 2030, 09:00 - 28th Jan 2030, 18:00 (UTC +0:00)',
      mode: 'In-Person',
      access: 'FREE w/ RSVP',
      address: null,
      image: null,
      hosts: [],
      description: null,
      agenda: [],
      eventUrl: null,
      status: null,
    });
  });

  it('draws the venue, hosts, links, logo and description of a filled form', () => {
    const event = toPreviewEvent({
      ...values,
      format: 'HYBRID',
      venue: 'Avenida da Liberdade 10',
      place: {
        city: 'Lisbon',
        state: null,
        country: 'Portugal',
        latitude: 1,
        longitude: 2,
        locationUrl: 'https://maps.test/x',
      },
      hostName: 'Protocol Labs',
      coHosts: [{ name: 'Ann', email: '', link: null }],
      registrationUrl: 'lu.ma/abc',
      description: '<h1>Hello</h1>',
      logo: { kind: 'stored', uid: 'img-1', url: 'https://img/logo.png' },
    });
    expect(event).toMatchObject({
      mode: 'Hybrid',
      address: 'Avenida da Liberdade 10',
      locationUrl: 'https://maps.test/x',
      hosts: [
        { name: 'Protocol Labs', match: null },
        { name: 'Ann', match: null },
      ],
      eventUrl: 'https://lu.ma/abc',
      description: '<h1>Hello</h1>',
      image: 'https://img/logo.png',
    });
  });

  it('LAB-3655: draws linked hosts with their profile and picked picture, namesakes apart, once per profile', () => {
    const ada = { kind: 'member', uid: 'm1', image: 'https://img.test/ada.png' } as const;
    const otherAda = { kind: 'member', uid: 'm3', image: null } as const;
    const pl = { kind: 'team', uid: 't1', image: 'https://img.test/pl.png' } as const;
    const event = toPreviewEvent({
      ...values,
      hostName: ' Ada Lovelace ',
      hostLink: ada,
      coHosts: [
        { name: 'Ada Lovelace', email: '', link: otherAda },
        { name: 'ada lovelace', email: '', link: null },
        { name: 'Protocol Labs', email: '', link: pl },
        { name: 'PL', email: '', link: pl },
        { name: 'Hidden', email: '', link: undefined },
        { name: 'Ann', email: '', link: null },
        { name: 'ann', email: '', link: null },
      ],
    });
    expect(event.hosts).toEqual([
      { name: 'Ada Lovelace', match: ada },
      { name: 'Ada Lovelace', match: otherAda },
      { name: 'Protocol Labs', match: pl },
      // An unknown link (a hidden profile) draws as text.
      { name: 'Hidden', match: null },
      { name: 'Ann', match: null },
    ]);
  });

  it('LAB-3456: keeps the website and the registration link both, by the drawer rule', () => {
    expect(toPreviewEvent({ ...values, websiteUrl: 'example.com', registrationUrl: 'lu.ma/abc' })).toMatchObject({
      websiteUrl: 'https://example.com',
      eventUrl: 'https://example.com',
      registrationUrl: 'https://lu.ma/abc',
      registerUrl: 'https://lu.ma/abc',
    });
    expect(toPreviewEvent({ ...values, websiteUrl: 'example.com' })).toMatchObject({
      eventUrl: 'https://example.com',
      registrationUrl: null,
      registerUrl: 'https://example.com',
    });
  });

  it('LAB-3447: shows no location for a venue that matched no place, and the venue once it is found', () => {
    const place = { city: 'Lisbon', state: null, country: 'Portugal', latitude: 1, longitude: 2, locationUrl: null };
    for (const format of ['IN_PERSON', 'HYBRID'] as const) {
      const unresolved = toPreviewEvent({ ...values, format, venue: "My friend's garage", place: null });
      expect(unresolved).toMatchObject({ address: null, locationUrl: null });
      expect(toPreviewEvent({ ...values, format, venue: 'Avenida da Liberdade 10', place }).address).toBe(
        'Avenida da Liberdade 10',
      );
    }
    expect(
      toPreviewEvent({ ...values, format: 'VIRTUAL', venue: 'Avenida da Liberdade 10', place }).address,
    ).toBeNull();
  });

  it('leaves out the dates and an empty description, and names an untitled event', () => {
    const event = toPreviewEvent({ ...values, name: '', startDay: '', description: '<p><br></p>' });
    expect(event).toMatchObject({ name: 'Untitled event', dateLine: '', description: null });
  });
});
