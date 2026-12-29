import {
  CalendarApiError,
  createEventCalendar,
  deleteEventCalendar,
  followCalendarTarget,
  getEventCalendar,
  getEventFacets,
  getMyEventCalendars,
  unfollowCalendarTarget,
  updateEventCalendar,
} from '@/services/events/calendars.service';
import { customFetch } from '@/utils/fetch-wrapper';

jest.mock('@/utils/fetch-wrapper', () => ({ customFetch: jest.fn() }));

/* LAB-3663: the calendars API of LAB-3664, as the frontend calls it. */

const fetchMock = customFetch as jest.Mock;
const respond = (body: unknown, init: { ok?: boolean; status?: number } = {}) =>
  fetchMock.mockResolvedValue({ ok: init.ok ?? true, status: init.status ?? 200, json: async () => body });

const call = (i = 0) => {
  const [url, init, withToken] = fetchMock.mock.calls[i];
  return {
    url: String(url).replace(String(process.env.DIRECTORY_API_URL), ''),
    method: init.method,
    headers: init.headers,
    body: init.body === undefined ? undefined : JSON.parse(init.body),
    withToken,
  };
};

const FILTERS = { focus: ['FA3'], city: ['Berlin'], host: [], topic: [] };

describe('calendars service', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    respond({});
  });

  it('reads "mine" with the token', async () => {
    respond({ created: [], followed: { focusAreas: [], cities: [], calendars: [] } });
    await getMyEventCalendars();
    expect(call()).toEqual({
      url: '/v1/irl/calendars/mine',
      method: 'GET',
      headers: undefined,
      body: undefined,
      withToken: true,
    });
  });

  it('reads one calendar with the token only when signed in', async () => {
    await getEventCalendar('c/1', { signedIn: false });
    await getEventCalendar('c1', { signedIn: true });
    expect(call(0)).toMatchObject({ url: '/v1/irl/calendars/c%2F1', method: 'GET', withToken: false });
    expect(call(1)).toMatchObject({ url: '/v1/irl/calendars/c1', method: 'GET', withToken: true });
  });

  describe('the cities and hosts for the calendar modal (LAB-3713)', () => {
    it('reads them with the token, and drops what is not a name with a count', async () => {
      respond({
        cities: [{ name: ' lisbon ', count: 4 }, { name: '', count: 1 }, { name: 'Oslo' }, null, 'Rome'],
        hosts: [{ name: 'Annex Labs', count: 1, extra: true }],
      });
      await expect(getEventFacets()).resolves.toEqual({
        cities: [{ name: 'lisbon', count: 4 }],
        hosts: [{ name: 'Annex Labs', count: 1 }],
      });
      expect(call()).toMatchObject({ url: '/v1/irl/events/facets', method: 'GET', withToken: true });
    });

    it('fails on a backend without the endpoint, which answers 404', async () => {
      respond({ message: 'Event not found' }, { ok: false, status: 404 });
      await expect(getEventFacets()).rejects.toMatchObject({ status: 404 });
    });

    it.each([
      ['an event', { uid: 'facets', name: 'An event' }],
      ['one list', { cities: [] }],
      ['no body', null],
    ])('fails on an answer of another shape: %s', async (_name, body) => {
      respond(body);
      await expect(getEventFacets()).rejects.toBeInstanceOf(CalendarApiError);
    });
  });

  it('creates with POST and a JSON body and content type', async () => {
    await createEventCalendar({ name: 'Berlin AI', description: null, filters: FILTERS, visibility: 'MEMBERS' });
    expect(call()).toEqual({
      url: '/v1/irl/calendars',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { name: 'Berlin AI', description: null, filters: FILTERS, visibility: 'MEMBERS' },
      withToken: true,
    });
  });

  it('edits with PATCH, sending only the given fields', async () => {
    await updateEventCalendar('c1', { name: 'New' });
    expect(call()).toEqual({
      url: '/v1/irl/calendars/c1',
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: { name: 'New' },
      withToken: true,
    });
  });

  it('deletes with DELETE', async () => {
    respond({ uid: 'c1', deleted: true });
    await expect(deleteEventCalendar('c1')).resolves.toEqual({ uid: 'c1', deleted: true });
    expect(call()).toMatchObject({ url: '/v1/irl/calendars/c1', method: 'DELETE', withToken: true, body: undefined });
  });

  it('follows with a JSON body, unfollows with the query', async () => {
    await followCalendarTarget({ type: 'CITY', value: 'São Paulo' });
    await unfollowCalendarTarget({ type: 'CITY', value: 'São Paulo' });
    expect(call(0)).toEqual({
      url: '/v1/irl/calendar-follows',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: { type: 'CITY', value: 'São Paulo' },
      withToken: true,
    });
    expect(call(1)).toMatchObject({
      url: '/v1/irl/calendar-follows?type=CITY&value=S%C3%A3o+Paulo',
      method: 'DELETE',
      withToken: true,
      body: undefined,
    });
  });

  it("throws the API's one-line message with the status", async () => {
    respond(
      { statusCode: 400, message: 'name is required; add at least one focus area, city, host or topic' },
      { ok: false, status: 400 },
    );
    const error = await createEventCalendar({ name: '', filters: FILTERS }).catch((e) => e);
    expect(error).toBeInstanceOf(CalendarApiError);
    expect(error.status).toBe(400);
    expect(error.apiMessage).toBe('name is required; add at least one focus area, city, host or topic');
  });

  it('joins a list message, and has no message for a body without one', async () => {
    respond({ message: ['a', 'b'] }, { ok: false, status: 400 });
    expect((await getMyEventCalendars().catch((e) => e)).apiMessage).toBe('a; b');
    fetchMock.mockResolvedValue({ ok: false, status: 500, json: async () => Promise.reject(new Error('html')) });
    const error = await getMyEventCalendars().catch((e) => e);
    expect([error.status, error.apiMessage]).toEqual([500, null]);
  });

  it('throws when customFetch gives no response (signed out mid-request)', async () => {
    fetchMock.mockResolvedValue(undefined);
    await expect(getMyEventCalendars()).rejects.toBeInstanceOf(CalendarApiError);
  });
});
