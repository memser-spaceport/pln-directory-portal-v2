import React from 'react';
import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

import CalendarsRoute, { generateMetadata as calendarsMetadata } from '@/app/events/calendars/page';
import CustomCalendarRoute, { generateMetadata as customMetadata } from '@/app/events/calendars/[uid]/page';
import FocusAreaRoute, { generateMetadata as focusMetadata } from '@/app/events/calendars/focus-areas/[slug]/page';
import { CalendarNotificationsProvider } from '@/components/page/events/calendars/CalendarNotificationsContext';
import { CalendarPage } from '@/components/page/events/calendars/CalendarPage/CalendarPage';
import { CalendarSignIn } from '@/components/page/events/calendars/CalendarPage/CalendarSignIn';
import { CalendarsPage } from '@/components/page/events/calendars/CalendarsPage/CalendarsPage';
import { readEventCalendar } from '@/services/events/calendars.server';
import type { CalendarVisibility, EventCalendar } from '@/services/events/calendars.types';

/*
 * LAB-3667: the calendars routes on the server. Flag off, all three are not found. A custom calendar is read with the
 * viewer's own token and shown as the calendars API allows: Private only to its owner, Members to signed-in members
 * (signed out: the sign-in state, nothing of the calendar), Link to anyone. Its metadata names it only for Link, for
 * every viewer, and it is never indexed. Focus area pages are open to all and indexed like All Events.
 */

const flags = { calendars: true };
jest.mock('@/utils/events-page', () => ({
  ...jest.requireActual('@/utils/events-page'),
  get SHOW_EVENT_CALENDARS() {
    return flags.calendars;
  },
}));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
const cookies = { value: {} as { userInfo?: { uid: string }; authToken?: string } };
jest.mock('@/utils/next-helpers', () => ({ getCookiesFromHeaders: async () => cookies.value }));
jest.mock('@/services/events/all-events.service', () => ({
  getAllEventsPageEvents: async () => ({ ok: true, items: [] }),
  getMemberProfileCity: async () => 'Lisbon',
}));
const mockSwitch = jest.fn();
jest.mock('@/services/events/calendar-notifications.server', () => ({
  readCalendarNotifications: () => mockSwitch(),
}));
const goToLogin = jest.fn();
jest.mock('@/components/core/login/utils/loginRedirect', () => ({ useLoginRedirect: () => goToLogin }));

const ON = { inApp: true, email: false };
/** The page a route renders, inside the provider that hands it the backend's notifications switch (LAB-3705). */
function pageIn<P>(route: React.ReactNode): React.ReactElement<P> {
  const element = route as React.ReactElement<React.ComponentProps<typeof CalendarNotificationsProvider>>;
  expect(element.type).toBe(CalendarNotificationsProvider);
  expect(element.props.value).toEqual(ON);
  return element.props.children as React.ReactElement<P>;
}

const NAME = 'Secret Rights Club';
const DESCRIPTION = 'Only the inner circle.';
type Viewer = 'owner' | 'member' | 'signed-out';
const VIEWERS: Record<Viewer, typeof cookies.value> = {
  owner: { userInfo: { uid: 'owner' }, authToken: 'owner-token' },
  member: { userInfo: { uid: 'other' }, authToken: 'member-token' },
  'signed-out': {},
};

const stored = (uid: string, visibility: CalendarVisibility, asOwner: boolean): EventCalendar => ({
  uid,
  name: NAME,
  description: DESCRIPTION,
  filters: { focus: ['FA1'], city: ['Lisbon'], host: [], topic: [] },
  visibility,
  owner: { uid: 'owner', name: 'Owner', image: null },
  isOwner: asOwner,
  isFollowed: false,
  createdAt: '2030-11-01T00:00:00.000Z',
  updatedAt: '2030-11-01T00:00:00.000Z',
});

/** The calendars API's visibility rule (LAB-3664), by the token it is sent. */
function calendarsApi(visibility: CalendarVisibility) {
  return jest.fn(async (url: string, init?: RequestInit) => {
    const auth = (init?.headers as Record<string, string> | undefined)?.Authorization;
    const viewer: Viewer =
      auth === 'Bearer owner-token' ? 'owner' : auth === 'Bearer member-token' ? 'member' : 'signed-out';
    const uid = decodeURIComponent(url.split('/').pop() as string);
    const json = (status: number, body: unknown) =>
      ({ ok: status < 300, status, json: async () => body }) as unknown as Response;
    if (visibility === 'PRIVATE' && viewer !== 'owner') return json(404, { message: 'Calendar not found' });
    if (visibility === 'MEMBERS' && viewer === 'signed-out')
      return json(401, { message: 'Sign in to see this calendar' });
    return json(200, stored(uid, visibility, viewer === 'owner'));
  });
}

/** A uid as the calendars API makes them (22 base64url characters), unique per case: React `cache` keys on it. */
const calUid = (tag: string) =>
  tag
    .replace(/[^A-Za-z0-9]/g, '')
    .padEnd(22, '0')
    .slice(0, 22);

const routeArgs = (uid: string, query: Record<string, string> = {}) => ({
  params: Promise.resolve({ uid }),
  searchParams: Promise.resolve(query),
});

/** The whole metadata as text: title, description, Open Graph and Twitter. */
const metadataText = (m: unknown) => JSON.stringify(m);

const realFetch = global.fetch;
beforeEach(() => {
  flags.calendars = true;
  cookies.value = {};
  jest.clearAllMocks();
  mockSwitch.mockResolvedValue(ON);
});
afterAll(() => {
  global.fetch = realFetch;
});

describe('flag off', () => {
  beforeEach(() => {
    flags.calendars = false;
    global.fetch = jest.fn() as unknown as typeof fetch;
  });

  it('every calendars route is not found, and has no metadata of its own', async () => {
    await expect(CalendarsRoute()).rejects.toThrow('NEXT_NOT_FOUND');
    await expect(
      FocusAreaRoute({ params: Promise.resolve({ slug: 'neurotech' }), searchParams: Promise.resolve({}) }),
    ).rejects.toThrow('NEXT_NOT_FOUND');
    await expect(CustomCalendarRoute(routeArgs(calUid('flagoff')))).rejects.toThrow('NEXT_NOT_FOUND');
    expect(calendarsMetadata()).toEqual({});
    expect(await focusMetadata({ params: Promise.resolve({ slug: 'neurotech' }) })).toEqual({});
    expect(await customMetadata({ params: Promise.resolve({ uid: calUid('flagoffmeta') }) })).toEqual({});
    expect(global.fetch).not.toHaveBeenCalled();
    expect(mockSwitch).not.toHaveBeenCalled();
  });
});

describe('the Calendars page route', () => {
  it('renders the page with the member’s profile city, and names itself', async () => {
    cookies.value = VIEWERS.member;
    const element = pageIn<React.ComponentProps<typeof CalendarsPage>>(await CalendarsRoute());
    expect(element.type).toBe(CalendarsPage);
    expect(element.props).toMatchObject({ signedIn: true, memberCity: 'Lisbon' });
    expect(calendarsMetadata()).toMatchObject({
      title: 'Calendars | Events | Protocol Labs Directory',
      description: 'Subscribe to Protocol Labs network events by focus area or city, or make your own calendar.',
    });
  });

  it('signed out: the page, with no profile city', async () => {
    const element = pageIn<React.ComponentProps<typeof CalendarsPage>>(await CalendarsRoute());
    expect(element.props).toMatchObject({ signedIn: false, memberCity: undefined });
  });
});

describe('a focus area’s route', () => {
  const args = (slug: string, query: Record<string, string> = {}) => ({
    params: Promise.resolve({ slug }),
    searchParams: Promise.resolve(query),
  });

  it('opens for everyone, on Past when the address says so', async () => {
    const element = pageIn<React.ComponentProps<typeof CalendarPage>>(
      await FocusAreaRoute(args('ai-robotics', { when: 'past' })),
    );
    expect(element.type).toBe(CalendarPage);
    expect(element.props).toMatchObject({
      subject: { type: 'focus', code: 'FA3' },
      signedIn: false,
      initialPast: true,
    });
  });

  it('an unknown slug is not found', async () => {
    await expect(FocusAreaRoute(args('crypto'))).rejects.toThrow('NEXT_NOT_FOUND');
    expect(await focusMetadata({ params: Promise.resolve({ slug: 'crypto' }) })).toEqual({});
  });

  it('is named and described, with full share cards, and indexed like All Events (no robots of its own)', async () => {
    const meta = await focusMetadata({ params: Promise.resolve({ slug: 'neurotech' }) });
    expect(meta.title).toBe('Neurotech | Events | Protocol Labs Directory');
    expect(meta.description).toMatch(/^Brain-computer interfaces/);
    expect(meta.openGraph).toMatchObject({ title: meta.title, description: meta.description, type: 'website' });
    expect((meta.openGraph as { url: string }).url).toMatch(/\/events\/calendars\/focus-areas\/neurotech$/);
    expect(meta.twitter).toMatchObject({ title: meta.title, card: 'summary_large_image' });
    expect(meta.robots).toBeUndefined();
  });
});

describe('a custom calendar’s route: the visibility matrix', () => {
  type Outcome = 'page' | 'not-found' | 'sign-in';
  const MATRIX: [CalendarVisibility, Viewer, Outcome][] = [
    ['PRIVATE', 'owner', 'page'],
    ['PRIVATE', 'member', 'not-found'],
    ['PRIVATE', 'signed-out', 'not-found'],
    ['MEMBERS', 'owner', 'page'],
    ['MEMBERS', 'member', 'page'],
    ['MEMBERS', 'signed-out', 'sign-in'],
    ['LINK', 'owner', 'page'],
    ['LINK', 'member', 'page'],
    ['LINK', 'signed-out', 'page'],
  ];

  it.each(MATRIX)('%s calendar, %s: %s', async (visibility, viewer, outcome) => {
    const uid = calUid(`${visibility}${viewer}page`);
    global.fetch = calendarsApi(visibility) as unknown as typeof fetch;
    cookies.value = VIEWERS[viewer];
    const run = CustomCalendarRoute(routeArgs(uid));

    if (outcome === 'not-found') {
      await expect(run).rejects.toThrow('NEXT_NOT_FOUND');
      return;
    }
    if (outcome === 'sign-in') {
      const element = (await run) as React.ReactElement;
      expect(element.type).toBe(CalendarSignIn);
      const { container } = render(element);
      expect(container).toHaveTextContent('Sign in to see this calendar.');
      expect(container.textContent).not.toContain(NAME);
      expect(container.textContent).not.toContain(DESCRIPTION);
      return;
    }
    const element = pageIn<React.ComponentProps<typeof CalendarPage>>(await run);
    const props = element.props;
    expect(element.type).toBe(CalendarPage);
    expect(props.subject).toEqual({ type: 'custom', calendar: stored(uid, visibility, viewer === 'owner') });
    expect(props.signedIn).toBe(viewer !== 'signed-out');
  });

  it.each(MATRIX)(
    '%s calendar, %s: the metadata names it only for Link, and is never indexed',
    async (visibility, viewer) => {
      const uid = calUid(`${visibility}${viewer}meta`);
      global.fetch = calendarsApi(visibility) as unknown as typeof fetch;
      cookies.value = VIEWERS[viewer];
      const meta = await customMetadata({ params: Promise.resolve({ uid }) });
      const text = metadataText(meta);
      if (visibility === 'LINK') {
        expect(meta.title).toBe(`${NAME} | Events | Protocol Labs Directory`);
        expect(meta.description).toBe(DESCRIPTION);
        expect(meta.openGraph).toMatchObject({ title: meta.title, description: DESCRIPTION });
        expect(meta.twitter).toMatchObject({ title: meta.title, description: DESCRIPTION });
      } else {
        expect(text).not.toContain(NAME);
        expect(text).not.toContain(DESCRIPTION);
        expect(meta.title).toBe('Calendar | Events | Protocol Labs Directory');
      }
      expect(meta.openGraph).toMatchObject({ type: 'website' });
      expect((meta.openGraph as { url: string }).url).toMatch(new RegExp(`/events/calendars/${uid}$`));
      expect(meta.robots).toEqual({ index: false, follow: false });
    },
  );

  it('a Link calendar with no description describes itself by its filters', async () => {
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ ...stored('u', 'LINK', false), description: '  ' }),
    })) as unknown as typeof fetch;
    const meta = await customMetadata({ params: Promise.resolve({ uid: calUid('nodesc') }) });
    expect(meta.description).toBe('Digital Human Rights · Lisbon');
  });

  it.each([
    ['mine', 'the API’s own list of the member’s calendars'],
    ['AbCdEf', 'too short'],
    ['AbCdEfGhIjKlMnOpQrStUv1', 'too long'],
    ['AbCdEfGhIjKlMnOpQr.tUv', 'not base64url'],
  ])('“%s” (%s) is not a calendar: not found, signed in and out, without asking the API', async (uid) => {
    const fetchMock = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ created: [], followed: [] }),
    }));
    global.fetch = fetchMock as unknown as typeof fetch;
    for (const who of ['member', 'signed-out'] as const) {
      cookies.value = VIEWERS[who];
      await expect(CustomCalendarRoute(routeArgs(uid))).rejects.toThrow('NEXT_NOT_FOUND');
      const meta = await customMetadata({ params: Promise.resolve({ uid }) });
      expect(meta.title).toBe('Calendar | Events | Protocol Labs Directory');
      expect(meta.robots).toEqual({ index: false, follow: false });
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('a failing calendars API is an error, not a not-found page', async () => {
    global.fetch = jest.fn(async () => ({ ok: false, status: 500, json: async () => ({}) })) as unknown as typeof fetch;
    await expect(CustomCalendarRoute(routeArgs(calUid('error500')))).rejects.toThrow(
      'Calendars API responded with 500',
    );
  });
});

describe('readEventCalendar', () => {
  it('asks with the viewer’s token, never from a shared cache; signed out with no token', async () => {
    const fetchMock = calendarsApi('LINK');
    global.fetch = fetchMock as unknown as typeof fetch;
    await readEventCalendar('Ab-_CdEfGhIjKlMnOpQrSt', 'member-token');
    await readEventCalendar(calUid('plain'), null);
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/v1\/irl\/calendars\/Ab-_CdEfGhIjKlMnOpQrSt$/);
    expect(fetchMock.mock.calls[0][1]).toEqual({
      cache: 'no-store',
      headers: { Authorization: 'Bearer member-token' },
    });
    expect(fetchMock.mock.calls[1][1]).toEqual({ cache: 'no-store', headers: {} });
  });

  it('a network failure is an error', async () => {
    global.fetch = jest.fn(async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch;
    expect(await readEventCalendar(calUid('net'), null)).toEqual({ kind: 'error', status: 0 });
  });
});
