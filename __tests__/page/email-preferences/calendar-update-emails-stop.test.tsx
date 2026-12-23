import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';

import { CalendarUpdateEmailsStop } from '@/components/page/email-preferences/components/CalendarUpdateEmailsStop';
import CalendarUpdateEmailsStopPage, { metadata } from '@/app/settings/email/calendar-updates/stop/page';
import {
  calendarEmailsLink,
  type CalendarEmailsLink,
  type CalendarEmailsLinkResult,
} from '@/services/members/calendar-update-emails.service';

const mockRefresh = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mockRefresh }) }));

// customFetch must not be involved: it reloads the page when there is no session.
const mockCustomFetch = jest.fn();
jest.mock('@/utils/fetch-wrapper', () => ({
  customFetch: (...args: unknown[]) => mockCustomFetch(...args),
}));

const fetchMock = jest.fn();
const realFetch = global.fetch;

const INVALID_TITLE = 'This link doesn’t work anymore';
const FAILED_TITLE = 'Something went wrong';

function jsonResponse(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

const calendarLink = (over: Partial<CalendarEmailsLink> = {}): CalendarEmailsLink => ({
  email: 'alex@example.com',
  scope: 'calendar',
  calendarName: 'Neurotech',
  calendarUpdateEmailsEnabled: true,
  frequency: 'WEEKLY',
  ...over,
});
const allLink = (over: Partial<CalendarEmailsLink> = {}): CalendarEmailsLink => ({
  email: 'alex@example.com',
  scope: 'all',
  calendarName: null,
  calendarUpdateEmailsEnabled: true,
  frequency: null,
  ...over,
});
const ok = (link: CalendarEmailsLink): CalendarEmailsLinkResult => ({ ok: true, link });
const answer = (link: CalendarEmailsLink) => jsonResponse(200, link);

function calls() {
  return fetchMock.mock.calls.map(([url, init]) => ({
    path: String(url).replace(/^.*\/v1\//, '/v1/'),
    method: init.method,
    body: JSON.parse(init.body),
  }));
}

const heading = (name: string) => screen.getByRole('heading', { name });
const button = (name: string) => screen.getByRole('button', { name });
const textOf = () => document.querySelector('p')?.textContent;

function open(initial: CalendarEmailsLinkResult, token: string | null = 'tok-123') {
  return render(
    <StrictMode>
      <CalendarUpdateEmailsStop token={token} initial={initial} />
    </StrictMode>,
  );
}

describe('Calendar email unsubscribe page (LAB-3751 v2)', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    mockCustomFetch.mockReset();
    mockRefresh.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  afterAll(() => {
    global.fetch = realFetch;
  });

  describe('one calendar ("Unsubscribe from Neurotech")', () => {
    it('opening the page changes nothing: it asks, with what stays', async () => {
      open(ok(calendarLink()));
      await act(async () => {});
      expect(fetchMock).not.toHaveBeenCalled();
      expect(screen.getByText('Email preferences')).toBeInTheDocument();
      expect(heading('Stop emails from Neurotech?')).toBeInTheDocument();
      expect(textOf()).toBe(
        'You’ll still be subscribed: it stays in Your calendars and you still get its notices in the directory.',
      );
      expect(button('Unsubscribe from Neurotech')).toBeEnabled();
      expect(screen.getByRole('link', { name: 'Change how often' })).toHaveAttribute(
        'href',
        '/settings/email#event-calendars',
      );
      expect(screen.getByRole('link', { name: 'Manage all email preferences' })).toHaveAttribute(
        'href',
        '/settings/email',
      );
    });

    it('the press stops that calendar’s emails, without auth, then offers the undo, which resumes them', async () => {
      open(ok(calendarLink()));
      fetchMock.mockResolvedValueOnce(answer(calendarLink({ frequency: 'OFF' })));
      fireEvent.click(button('Unsubscribe from Neurotech'));
      // In flight: a second press sends nothing.
      expect(button('Unsubscribe from Neurotech')).toBeDisabled();
      fireEvent.click(button('Unsubscribe from Neurotech'));
      expect(
        await screen.findByRole('heading', { name: 'You won’t get emails from Neurotech anymore' }),
      ).toBeInTheDocument();
      expect(textOf()).toBe(
        'We turned off emails from the Neurotech calendar to alex@example.com. You’re still subscribed: it stays in Your calendars and you still get its notices in the directory. Your other calendars email you as before.',
      );
      expect(mockCustomFetch).not.toHaveBeenCalled();

      fetchMock.mockResolvedValueOnce(answer(calendarLink({ frequency: 'INSTANT' })));
      fireEvent.click(button('Turn them back on'));
      expect(await screen.findByRole('heading', { name: 'Emails from Neurotech are back on' })).toBeInTheDocument();
      expect(textOf()).toBe(
        'We’ll email alex@example.com about new events and changes in the Neurotech calendar again.',
      );

      fetchMock.mockResolvedValueOnce(answer(calendarLink({ frequency: 'OFF' })));
      fireEvent.click(button('Stop these emails'));
      expect(
        await screen.findByRole('heading', { name: 'You won’t get emails from Neurotech anymore' }),
      ).toBeInTheDocument();

      expect(calls()).toEqual([
        { path: '/v1/calendar-update-emails/stop', method: 'POST', body: { token: 'tok-123' } },
        { path: '/v1/calendar-update-emails/resume', method: 'POST', body: { token: 'tok-123' } },
        { path: '/v1/calendar-update-emails/stop', method: 'POST', body: { token: 'tok-123' } },
      ]);
      expect(fetchMock.mock.calls[0][1].headers).toEqual({ 'Content-Type': 'application/json' });
    });

    it('a calendar already off: says so and offers to turn it back on', async () => {
      open(ok(calendarLink({ frequency: 'OFF' })));
      expect(heading('You don’t get emails from Neurotech')).toBeInTheDocument();
      fetchMock.mockResolvedValueOnce(answer(calendarLink({ frequency: 'WEEKLY' })));
      fireEvent.click(button('Turn them back on'));
      expect(await screen.findByRole('heading', { name: 'Emails from Neurotech are back on' })).toBeInTheDocument();
      expect(calls().map((c) => c.path)).toEqual(['/v1/calendar-update-emails/resume']);
    });

    it('a calendar the member may no longer see is "this calendar"', async () => {
      open(ok(calendarLink({ calendarName: null })));
      expect(heading('Stop emails from this calendar?')).toBeInTheDocument();
      fetchMock.mockResolvedValueOnce(answer(calendarLink({ calendarName: null, frequency: 'OFF' })));
      fireEvent.click(button('Unsubscribe from this calendar'));
      expect(
        await screen.findByRole('heading', { name: 'You won’t get emails from this calendar anymore' }),
      ).toBeInTheDocument();
      expect(textOf()).toMatch(/^We turned off emails from this calendar to alex@example.com\./);
    });

    it.each([
      ['Weekly', 'WEEKLY', 'Neurotech'],
      ['Off', 'OFF', 'Neurotech'],
      ['Off, no name', 'OFF', null],
    ] as const)(
      'all event emails off (%s): says so, promises nothing, links to the settings card',
      async (_name, frequency, calendarName) => {
        open(ok(calendarLink({ calendarUpdateEmailsEnabled: false, frequency, calendarName })));
        expect(heading('All your event emails are off')).toBeInTheDocument();
        expect(textOf()).toBe(
          `You turned off all emails about your calendars, so ${calendarName ?? 'this calendar'} doesn’t email you either. Turn event emails back on in your email settings to get them again.`,
        );
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Turn on event emails' })).toHaveAttribute(
          'href',
          '/settings/email#event-calendars',
        );
        await act(async () => {});
        expect(fetchMock).not.toHaveBeenCalled();
      },
    );

    it('a calendar the member no longer follows, while all event emails are off: still says it is not followed', () => {
      open(ok(calendarLink({ calendarName: null, frequency: null, calendarUpdateEmailsEnabled: false })));
      expect(heading('You don’t get emails from this calendar')).toBeInTheDocument();
    });

    it('a calendar the member no longer follows: says so, with no button', async () => {
      open(ok(calendarLink({ calendarName: null, frequency: null })));
      expect(heading('You don’t get emails from this calendar')).toBeInTheDocument();
      expect(textOf()).toBe('You’re no longer subscribed to it, so it doesn’t email you.');
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Change how often' })).toBeInTheDocument();
      await act(async () => {});
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('resumed with no email from the API: "We’ll email you"', async () => {
      open(ok(calendarLink({ email: '', frequency: 'OFF' })));
      fetchMock.mockResolvedValueOnce(answer(calendarLink({ email: null as never, frequency: 'WEEKLY' })));
      fireEvent.click(button('Turn them back on'));
      await screen.findByRole('heading', { name: 'Emails from Neurotech are back on' });
      expect(textOf()).toBe('We’ll email you about new events and changes in the Neurotech calendar again.');
    });

    it('with no email from the API, no "to …"', async () => {
      open(ok(calendarLink({ email: '' })));
      fetchMock.mockResolvedValueOnce(answer(calendarLink({ email: null as never, frequency: 'OFF' })));
      fireEvent.click(button('Unsubscribe from Neurotech'));
      await screen.findByRole('heading', { name: 'You won’t get emails from Neurotech anymore' });
      expect(textOf()).toMatch(/^We turned off emails from the Neurotech calendar\. You’re still subscribed/);
    });
  });

  describe('all event emails (the footer’s Unsubscribe)', () => {
    it('asks, then stops all of them and offers the undo', async () => {
      open(ok(allLink()));
      expect(heading('Stop all event emails?')).toBeInTheDocument();
      expect(textOf()).toBe(
        'You’ll stay subscribed to your calendars, and we’ll keep your choice for each one for when you turn them back on.',
      );
      fetchMock.mockResolvedValueOnce(answer(allLink({ calendarUpdateEmailsEnabled: false })));
      fireEvent.click(button('Unsubscribe from all event emails'));
      expect(await screen.findByRole('heading', { name: 'You won’t get event emails anymore' })).toBeInTheDocument();
      expect(textOf()).toBe(
        'We stopped all emails about your calendars to alex@example.com. You’re still subscribed to them, and we kept your choice for each calendar for when you turn them back on.',
      );
      fetchMock.mockResolvedValueOnce(answer(allLink()));
      fireEvent.click(button('Turn them back on'));
      expect(await screen.findByRole('heading', { name: 'Event emails are back on' })).toBeInTheDocument();
      expect(textOf()).toBe('We’ll send emails about your calendars to alex@example.com again, as you set each one.');
      expect(calls().map((c) => c.path)).toEqual([
        '/v1/calendar-update-emails/stop',
        '/v1/calendar-update-emails/resume',
      ]);
    });

    it('already off: says so and offers to turn them back on', () => {
      open(ok(allLink({ calendarUpdateEmailsEnabled: false })));
      expect(heading('You don’t get event emails')).toBeInTheDocument();
      expect(button('Turn them back on')).toBeEnabled();
    });
  });

  describe('links that fail', () => {
    it.each([
      ['a refused link', { ok: false, reason: 'invalid' } as const, 'tok-123'],
      ['no token', { ok: false, reason: 'invalid' } as const, null],
    ])('%s: the invalid-link state, no button', (_name, initial, token) => {
      open(initial, token);
      expect(heading(INVALID_TITLE)).toBeInTheDocument();
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Manage all email preferences' })).toHaveAttribute(
        'href',
        '/settings/email',
      );
    });

    it('a failed read: "Something went wrong", and Try again reads the link again and shows the page', async () => {
      open({ ok: false, reason: 'failed' });
      expect(heading(FAILED_TITLE)).toBeInTheDocument();
      fetchMock.mockResolvedValueOnce(answer(calendarLink()));
      fireEvent.click(button('Try again'));
      expect(await screen.findByRole('heading', { name: 'Stop emails from Neurotech?' })).toBeInTheDocument();
      expect(calls()).toEqual([
        { path: '/v1/calendar-update-emails/read', method: 'POST', body: { token: 'tok-123' } },
      ]);
      // The read changed nothing; the press still stops.
      fetchMock.mockResolvedValueOnce(answer(calendarLink({ frequency: 'OFF' })));
      fireEvent.click(button('Unsubscribe from Neurotech'));
      expect(
        await screen.findByRole('heading', { name: 'You won’t get emails from Neurotech anymore' }),
      ).toBeInTheDocument();
    });

    it('a failed read that fails again stays on "Something went wrong"', async () => {
      open({ ok: false, reason: 'failed' });
      fetchMock.mockResolvedValueOnce(jsonResponse(503, {}));
      fireEvent.click(button('Try again'));
      await act(async () => {});
      expect(heading(FAILED_TITLE)).toBeInTheDocument();
      expect(button('Try again')).toBeEnabled();
    });

    it.each([
      ['a server error', () => Promise.resolve(jsonResponse(500, { message: 'Internal server error' }))],
      ['a network failure', () => Promise.reject(new TypeError('Failed to fetch'))],
    ])('a press that fails with %s: Try again repeats the press', async (_name, failure) => {
      open(ok(calendarLink()));
      fetchMock.mockImplementationOnce(failure);
      fireEvent.click(button('Unsubscribe from Neurotech'));
      expect(await screen.findByRole('heading', { name: FAILED_TITLE })).toBeInTheDocument();
      expect(screen.queryByText(/Internal server error|Failed to fetch/)).not.toBeInTheDocument();

      fetchMock.mockResolvedValueOnce(answer(calendarLink({ frequency: 'OFF' })));
      fireEvent.click(button('Try again'));
      expect(
        await screen.findByRole('heading', { name: 'You won’t get emails from Neurotech anymore' }),
      ).toBeInTheDocument();
      expect(calls().map((c) => c.path)).toEqual([
        '/v1/calendar-update-emails/stop',
        '/v1/calendar-update-emails/stop',
      ]);
      expect(mockRefresh).not.toHaveBeenCalled();
    });

    it.each([400, 401, 404])('a press refused with %s: the invalid-link state', async (status) => {
      open(ok(calendarLink()));
      fetchMock.mockResolvedValueOnce(jsonResponse(status, { message: 'Invalid token' }));
      fireEvent.click(button('Unsubscribe from Neurotech'));
      expect(await screen.findByRole('heading', { name: INVALID_TITLE })).toBeInTheDocument();
      expect(screen.queryByText(/Invalid token/)).not.toBeInTheDocument();
    });
  });

  describe('the route', () => {
    it('reads the link once with the token, changes nothing, and renders what it read', async () => {
      fetchMock.mockResolvedValueOnce(answer(calendarLink()));
      render(await CalendarUpdateEmailsStopPage({ searchParams: Promise.resolve({ token: 'tok-123' }) }));
      expect(heading('Stop emails from Neurotech?')).toBeInTheDocument();
      expect(calls()).toEqual([
        { path: '/v1/calendar-update-emails/read', method: 'POST', body: { token: 'tok-123' } },
      ]);
      expect(fetchMock.mock.calls[0][1].cache).toBe('no-store');
    });

    it('with no token: the invalid-link state, and no call', async () => {
      render(await CalendarUpdateEmailsStopPage({ searchParams: Promise.resolve({}) }));
      expect(heading(INVALID_TITLE)).toBeInTheDocument();
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('is not indexed and sends no Referer (the token is in the address)', () => {
      expect(metadata.robots).toEqual({ index: false, follow: false });
      expect(metadata.referrer).toBe('no-referrer');
    });
  });

  describe('the read', () => {
    it.each([
      [400, 'invalid'],
      [401, 'invalid'],
      [404, 'invalid'],
      [500, 'failed'],
    ])('%s is %s', async (status, reason) => {
      fetchMock.mockResolvedValueOnce(jsonResponse(status, {}));
      expect(await calendarEmailsLink('read', 't')).toEqual({ ok: false, reason });
    });

    it('a body without a scope is a failure, not a page with wrong words', async () => {
      fetchMock.mockResolvedValueOnce(jsonResponse(200, { email: 'a@b.c' }));
      expect(await calendarEmailsLink('read', 't')).toEqual({ ok: false, reason: 'failed' });
    });
  });
});
