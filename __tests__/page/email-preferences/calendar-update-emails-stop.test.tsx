import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';

import { CalendarUpdateEmailsStop } from '@/components/page/email-preferences/components/CalendarUpdateEmailsStop';
import CalendarUpdateEmailsStopPage from '@/app/settings/email/calendar-updates/stop/page';

let mockSearch = '';
jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(mockSearch),
}));

// customFetch must not be involved: it reloads the page when there is no session.
const mockCustomFetch = jest.fn();
jest.mock('@/utils/fetch-wrapper', () => ({
  customFetch: (...args: unknown[]) => mockCustomFetch(...args),
}));

const fetchMock = jest.fn();
const realFetch = global.fetch;

const STOPPED_TITLE = 'You won’t get these emails anymore';
const STOPPED_TEXT =
  'We stopped calendar update emails to alex@example.com. Your calendars and the other emails you chose stay as they are.';
const RESUMED_TITLE = 'These emails are back on';
const RESUMED_TEXT = 'We’ll send calendar update emails to alex@example.com again.';
const INVALID_TITLE = 'This link doesn’t work anymore';
const FAILED_TITLE = 'Something went wrong';

function jsonResponse(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

const stopped = () => jsonResponse(200, { email: 'alex@example.com', calendarUpdateEmailsEnabled: false });
const resumed = () => jsonResponse(200, { email: 'alex@example.com', calendarUpdateEmailsEnabled: true });

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function calls() {
  return fetchMock.mock.calls.map(([url, init]) => ({
    path: String(url).replace(/^.*\/v1\//, '/v1/'),
    method: init.method,
    body: JSON.parse(init.body),
  }));
}

function manageLink() {
  return screen.getByRole('link', { name: 'Manage all email preferences' });
}

describe('CalendarUpdateEmailsStop (LAB-3751)', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    mockCustomFetch.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
    mockSearch = '?token=tok-123';
  });

  afterAll(() => {
    global.fetch = realFetch;
  });

  it('stops the emails once on load (even under StrictMode), without auth, then shows the confirmation', async () => {
    const res = deferred<Response>();
    fetchMock.mockReturnValue(res.promise);

    render(
      <StrictMode>
        <CalendarUpdateEmailsStop />
      </StrictMode>,
    );

    expect(screen.getByRole('heading', { name: 'Stopping these emails…' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/v1\/calendar-update-emails\/stop$/);
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(init.body)).toEqual({ token: 'tok-123' });
    expect(mockCustomFetch).not.toHaveBeenCalled();

    await act(async () => {
      res.resolve(stopped());
    });

    expect(screen.getByText('Email preferences')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: STOPPED_TITLE })).toBeInTheDocument();
    expect(screen.getByText(STOPPED_TEXT)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Turn them back on' })).toBeEnabled();
    expect(manageLink()).toHaveAttribute('href', '/settings/email');
    expect(screen.getByRole('img', { name: 'Protocol Labs' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('"Turn them back on" resumes with the same token, then "Stop these emails" stops them again', async () => {
    fetchMock.mockResolvedValueOnce(stopped());
    render(<CalendarUpdateEmailsStop />);
    await screen.findByRole('heading', { name: STOPPED_TITLE });

    const resume = deferred<Response>();
    fetchMock.mockReturnValueOnce(resume.promise);
    fireEvent.click(screen.getByRole('button', { name: 'Turn them back on' }));

    // In flight: a second press sends nothing.
    expect(screen.getByRole('button', { name: 'Turn them back on' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Turn them back on' }));
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await act(async () => {
      resume.resolve(resumed());
    });

    expect(screen.getByRole('heading', { name: RESUMED_TITLE })).toBeInTheDocument();
    expect(screen.getByText(RESUMED_TEXT)).toBeInTheDocument();
    expect(manageLink()).toHaveAttribute('href', '/settings/email');

    fetchMock.mockResolvedValueOnce(stopped());
    fireEvent.click(screen.getByRole('button', { name: 'Stop these emails' }));
    expect(await screen.findByRole('heading', { name: STOPPED_TITLE })).toBeInTheDocument();

    expect(calls()).toEqual([
      { path: '/v1/calendar-update-emails/stop', method: 'POST', body: { token: 'tok-123' } },
      { path: '/v1/calendar-update-emails/resume', method: 'POST', body: { token: 'tok-123' } },
      { path: '/v1/calendar-update-emails/stop', method: 'POST', body: { token: 'tok-123' } },
    ]);
  });

  it.each([400, 401, 404])('shows the invalid-link state, not the server text, for a %s', async (status) => {
    fetchMock.mockResolvedValue(jsonResponse(status, { message: 'Invalid token signature' }));

    render(<CalendarUpdateEmailsStop />);

    expect(await screen.findByRole('heading', { name: INVALID_TITLE })).toBeInTheDocument();
    expect(manageLink()).toHaveAttribute('href', '/settings/email');
    expect(screen.queryByText(/Invalid token signature/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows the invalid-link state without calling the API when the token is missing', async () => {
    mockSearch = '';

    render(<CalendarUpdateEmailsStop />);

    expect(screen.getByRole('heading', { name: INVALID_TITLE })).toBeInTheDocument();
    expect(manageLink()).toHaveAttribute('href', '/settings/email');
    await act(async () => {});
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['a server error', () => Promise.resolve(jsonResponse(500, { message: 'Internal server error' }))],
    ['a network failure', () => Promise.reject(new TypeError('Failed to fetch'))],
  ])('shows "Something went wrong" for %s, and "Try again" repeats the stop', async (_name, failure) => {
    fetchMock.mockImplementationOnce(failure);

    render(<CalendarUpdateEmailsStop />);

    expect(await screen.findByRole('heading', { name: FAILED_TITLE })).toBeInTheDocument();
    expect(screen.queryByText(/Internal server error|Failed to fetch/)).not.toBeInTheDocument();

    fetchMock.mockResolvedValueOnce(stopped());
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: STOPPED_TITLE })).toBeInTheDocument();
    expect(calls().map((c) => c.path)).toEqual(['/v1/calendar-update-emails/stop', '/v1/calendar-update-emails/stop']);
  });

  it('"Try again" after a failed undo repeats the resume, not the stop', async () => {
    fetchMock.mockResolvedValueOnce(stopped()).mockResolvedValueOnce(jsonResponse(500, {}));
    render(<CalendarUpdateEmailsStop />);
    fireEvent.click(await screen.findByRole('button', { name: 'Turn them back on' }));
    expect(await screen.findByRole('heading', { name: FAILED_TITLE })).toBeInTheDocument();

    fetchMock.mockResolvedValueOnce(resumed());
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: RESUMED_TITLE })).toBeInTheDocument();
    expect(calls().map((c) => c.path)).toEqual([
      '/v1/calendar-update-emails/stop',
      '/v1/calendar-update-emails/resume',
      '/v1/calendar-update-emails/resume',
    ]);
  });

  it('shows the invalid-link state when the undo is refused', async () => {
    fetchMock.mockResolvedValueOnce(stopped()).mockResolvedValueOnce(jsonResponse(401, {}));
    render(<CalendarUpdateEmailsStop />);
    fireEvent.click(await screen.findByRole('button', { name: 'Turn them back on' }));

    expect(await screen.findByRole('heading', { name: INVALID_TITLE })).toBeInTheDocument();
  });

  it('is the page at /settings/email/calendar-updates/stop', async () => {
    fetchMock.mockResolvedValueOnce(stopped());
    render(<CalendarUpdateEmailsStopPage />);
    expect(await screen.findByRole('heading', { name: STOPPED_TITLE })).toBeInTheDocument();
    expect(calls()).toEqual([{ path: '/v1/calendar-update-emails/stop', method: 'POST', body: { token: 'tok-123' } }]);
  });

  it('works with a null email from the API', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { email: null, calendarUpdateEmailsEnabled: false }));
    render(<CalendarUpdateEmailsStop />);
    expect(await screen.findByRole('heading', { name: STOPPED_TITLE })).toBeInTheDocument();
    expect(
      screen.getByText(
        'We stopped calendar update emails. Your calendars and the other emails you chose stay as they are.',
      ),
    ).toBeInTheDocument();
  });
});
