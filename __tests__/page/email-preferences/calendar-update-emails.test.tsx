import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { CalendarUpdateEmails } from '@/components/page/email-preferences/components/CalendarUpdateEmails';
import type { IUserInfo } from '@/types/shared.types';

// The real React Query: the global mock in jest.setup.js would hide the
// optimistic update and the rollback.
jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));

const mockCustomFetch = jest.fn();
jest.mock('@/utils/fetch-wrapper', () => ({
  customFetch: (...args: unknown[]) => mockCustomFetch(...args),
}));

const mockToastError = jest.fn();
jest.mock('@/components/core/ToastContainer', () => ({
  toast: { error: (...a: unknown[]) => mockToastError(...a) },
}));

const mockToggleClicked = jest.fn();
jest.mock('@/analytics/settings.analytics', () => ({
  useSettingsAnalytics: () => ({
    onCalendarUpdateEmailsToggleClicked: (...a: unknown[]) => mockToggleClicked(...a),
  }),
}));

const userInfo: IUserInfo = { uid: 'member-1', leadingTeams: [] };
const SETTING_URL = /\/v1\/notification\/settings\/member-1\/calendar-update-emails$/;

function jsonResponse(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

function renderSwitch() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <CalendarUpdateEmails userInfo={userInfo} />
    </QueryClientProvider>,
  );
  return screen.getByRole('switch');
}

/** A tiny stand-in server: GET reads the stored value, PUT writes it. */
function serve(initial: boolean) {
  let stored = initial;
  mockCustomFetch.mockImplementation(async (_url: string, init: RequestInit) => {
    if (init.method === 'PUT') {
      stored = JSON.parse(String(init.body)).calendarUpdateEmailsEnabled;
    }
    return jsonResponse(200, { memberUid: 'member-1', calendarUpdateEmailsEnabled: stored });
  });
}

const puts = () => mockCustomFetch.mock.calls.filter(([, init]) => init.method === 'PUT');
const gets = () => mockCustomFetch.mock.calls.filter(([, init]) => init.method === 'GET');

describe('CalendarUpdateEmails switch (LAB-3751)', () => {
  beforeEach(() => {
    mockCustomFetch.mockReset();
    mockToastError.mockReset();
    mockToggleClicked.mockReset();
  });

  it('renders the label and text', async () => {
    serve(true);
    renderSwitch();
    expect(screen.getByText('Event Calendars')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Calendar updates' })).toBeInTheDocument();
    expect(
      screen.getByText('Daily email when events in your subscribed calendars are added, moved or removed.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true'));
  });

  it('is disabled while the setting loads, and shows the loaded value once it lands', async () => {
    const get = deferred<Response>();
    mockCustomFetch.mockReturnValueOnce(get.promise);

    const toggle = renderSwitch();
    expect(toggle).toHaveAttribute('data-disabled');

    fireEvent.click(toggle);
    expect(mockCustomFetch).toHaveBeenCalledTimes(1);
    expect(mockToggleClicked).not.toHaveBeenCalled();

    await act(async () => {
      get.resolve(jsonResponse(200, { memberUid: 'member-1', calendarUpdateEmailsEnabled: true }));
    });

    await waitFor(() => expect(screen.getByRole('switch')).not.toHaveAttribute('data-disabled'));
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
    expect(mockCustomFetch.mock.calls[0][0]).toMatch(SETTING_URL);
    expect(mockCustomFetch.mock.calls[0][2]).toBe(true);
  });

  it('stays disabled when the read fails', async () => {
    mockCustomFetch.mockResolvedValue(jsonResponse(403, { message: 'Forbidden' }));
    renderSwitch();
    await waitFor(() => expect(mockCustomFetch).toHaveBeenCalled());
    await act(async () => {});
    expect(screen.getByRole('switch')).toHaveAttribute('data-disabled');
  });

  it('is off for a member who stopped them from an email link, and turning it on saves it', async () => {
    serve(false);
    renderSwitch();
    await waitFor(() => expect(screen.getByRole('switch')).not.toHaveAttribute('data-disabled'));
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'false');

    fireEvent.click(screen.getByRole('switch'));

    await waitFor(() => expect(puts()).toHaveLength(1));
    const [url, init, withToken] = puts()[0];
    expect(url).toMatch(SETTING_URL);
    expect(withToken).toBe(true);
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(init.body)).toEqual({ calendarUpdateEmailsEnabled: true });
    expect(mockToggleClicked).toHaveBeenCalledWith({ calendarUpdateEmailsEnabled: true });

    // Settled and re-read from the server: still on, no error.
    await waitFor(() => expect(gets()).toHaveLength(2));
    await act(async () => {});
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
    expect(mockToastError).not.toHaveBeenCalled();
  });

  it('turning it off saves enabled: false', async () => {
    serve(true);
    renderSwitch();
    await waitFor(() => expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true'));

    fireEvent.click(screen.getByRole('switch'));

    await waitFor(() => expect(puts()).toHaveLength(1));
    expect(JSON.parse(puts()[0][1].body)).toEqual({ calendarUpdateEmailsEnabled: false });
    expect(mockToggleClicked).toHaveBeenCalledWith({ calendarUpdateEmailsEnabled: false });
    await waitFor(() => expect(gets()).toHaveLength(2));
    await act(async () => {});
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
  });

  it('rolls back and shows an error toast when the save fails', async () => {
    const put = deferred<Response>();
    // The re-read after the failed save never answers, so the switch can only be
    // back on because the hook restored the cached value.
    const refetch = deferred<Response>();
    mockCustomFetch
      .mockResolvedValueOnce(jsonResponse(200, { memberUid: 'member-1', calendarUpdateEmailsEnabled: true }))
      .mockImplementation((_url: string, init: RequestInit) => (init.method === 'GET' ? refetch.promise : put.promise));
    renderSwitch();
    await waitFor(() => expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true'));

    fireEvent.click(screen.getByRole('switch'));
    await waitFor(() => expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'false'));

    await act(async () => {
      put.resolve(jsonResponse(500, { message: 'boom' }));
    });

    await waitFor(() => expect(mockToastError).toHaveBeenCalledTimes(1));
    expect(mockToastError).toHaveBeenCalledWith("Couldn't update your calendar updates setting. Please try again.");
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
  });
});
