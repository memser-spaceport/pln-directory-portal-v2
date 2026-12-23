import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { CalendarUpdateEmails } from '@/components/page/email-preferences/components/CalendarUpdateEmails';
import type {
  CalendarEmailRow,
  CalendarUpdateEmailsSetting,
} from '@/services/members/hooks/useGetCalendarUpdateEmailsSetting';
import type { IUserInfo } from '@/types/shared.types';

// The real React Query: the global mock in jest.setup.js would hide the optimistic update and the rollback.
jest.mock('@tanstack/react-query', () => jest.requireActual('@tanstack/react-query'));

// react-select behind next/dynamic is a portal-rendered menu; these tests cover what each choice saves, so a stub shows
// the select's name, its value and one button per option (as in the Digest's tests).
jest.mock('next/dynamic', () => ({ __esModule: true, default: () => require('react-select').default }));
jest.mock('react-select', () => ({
  __esModule: true,
  default: (props: {
    options: { label: string; value: string }[];
    value?: { label: string; value: string };
    onChange: (o: unknown) => void;
    'aria-label'?: string;
    'aria-labelledby'?: string;
  }) => {
    return (
      <div role="group" aria-label={props['aria-label']} aria-labelledby={props['aria-labelledby']}>
        <span data-testid="value">{props.value?.label}</span>
        {props.options.map((o) => (
          <button key={o.value} type="button" onClick={() => props.onChange(o)}>
            {o.label}
          </button>
        ))}
      </div>
    );
  },
}));

const mockCustomFetch = jest.fn();
jest.mock('@/utils/fetch-wrapper', () => ({
  customFetch: (...args: unknown[]) => mockCustomFetch(...args),
}));

const mockToastError = jest.fn();
jest.mock('@/components/core/ToastContainer', () => ({
  toast: { error: (...a: unknown[]) => mockToastError(...a) },
}));

const mockSwitchClicked = jest.fn();
const mockFrequencyChanged = jest.fn();
jest.mock('@/analytics/settings.analytics', () => ({
  useSettingsAnalytics: () => ({
    onCalendarUpdateEmailsToggleClicked: (...a: unknown[]) => mockSwitchClicked(...a),
    onCalendarEmailFrequencyChanged: (...a: unknown[]) => mockFrequencyChanged(...a),
  }),
}));

const userInfo: IUserInfo = { uid: 'member-1', leadingTeams: [] };
const SETTING_URL = /\/v1\/notification\/settings\/member-1\/calendar-update-emails$/;

const ROWS: CalendarEmailRow[] = [
  { kind: 'EVENT_CALENDAR', value: 'cal-own', name: 'Lisbon AI', own: true, frequency: 'WEEKLY' },
  { kind: 'FOCUS_AREA', value: 'FA4', name: null, own: false, frequency: 'INSTANT' },
  { kind: 'CITY', value: 'Berlin', name: 'Berlin', own: false, frequency: 'WEEKLY' },
  { kind: 'EVENT_CALENDAR', value: 'cal-shared', name: 'Founders Europe', own: false, frequency: 'OFF' },
];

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

/** A tiny stand-in API: GET reads the stored setting, PUT applies the change the way the backend will. */
function serve(initial: Partial<CalendarUpdateEmailsSetting> = {}) {
  let stored: CalendarUpdateEmailsSetting = {
    memberUid: 'member-1',
    calendarUpdateEmailsEnabled: true,
    calendars: ROWS,
    ...initial,
  };
  mockCustomFetch.mockImplementation(async (_url: string, init: RequestInit) => {
    if (init.method === 'PUT') {
      const change = JSON.parse(String(init.body));
      stored = {
        ...stored,
        calendarUpdateEmailsEnabled: change.calendarUpdateEmailsEnabled ?? stored.calendarUpdateEmailsEnabled,
        calendars: stored.calendars.map((r) => ({
          ...r,
          frequency:
            change.calendars?.find((c: CalendarEmailRow) => c.kind === r.kind && c.value === r.value)?.frequency ??
            change.all ??
            r.frequency,
        })),
      };
    }
    return jsonResponse(200, stored);
  });
}

const puts = () => mockCustomFetch.mock.calls.filter(([, init]) => init.method === 'PUT');
const putBodies = () => puts().map(([, init]) => JSON.parse(init.body));
const gets = () => mockCustomFetch.mock.calls.filter(([, init]) => init.method === 'GET');

function renderCard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <CalendarUpdateEmails userInfo={userInfo} />
    </QueryClientProvider>,
  );
}

const master = () => screen.getByRole('switch');
const select = (name: string) => screen.getByRole('group', { name });
const valueOf = (name: string) => within(select(name)).getByTestId('value').textContent;
const choose = (name: string, option: string) =>
  fireEvent.click(within(select(name)).getByRole('button', { name: option }));
const loaded = () => waitFor(() => expect(master()).not.toHaveAttribute('data-disabled'));

describe('Event Calendars card (LAB-3751 v2)', () => {
  beforeEach(() => {
    mockCustomFetch.mockReset();
    mockToastError.mockReset();
    mockSwitchClicked.mockReset();
    mockFrequencyChanged.mockReset();
  });

  it('has the header, the Event emails switch with its line, and an anchor for "Change frequency"', async () => {
    serve();
    renderCard();
    expect(screen.getByText('Event Calendars')).toBeInTheDocument();
    expect(screen.getByText('Event Calendars').parentElement).toHaveAttribute('id', 'event-calendars');
    expect(screen.getByRole('switch', { name: 'Event emails' })).toBeInTheDocument();
    expect(
      screen.getByText('Emails about new and changed events in the calendars you subscribe to.'),
    ).toBeInTheDocument();
    await loaded();
    expect(master()).toHaveAttribute('aria-checked', 'true');
    expect(gets()[0][0]).toMatch(SETTING_URL);
    expect(gets()[0][2]).toBe(true);
  });

  it('lists each calendar with its mark, name, kind and frequency, in the API’s order', async () => {
    serve();
    renderCard();
    await loaded();
    const rows = screen.getAllByTestId('calendar-email-row');
    expect(rows.map((r) => r.textContent)).toEqual([
      expect.stringMatching(/^Lisbon AIYour calendar/),
      expect.stringMatching(/^NeurotechFocus area/),
      expect.stringMatching(/^BerlinCity/),
      expect.stringMatching(/^Founders EuropeShared calendar/),
    ]);
    expect(valueOf('Emails from Lisbon AI')).toBe('Weekly');
    expect(valueOf('Emails from Neurotech')).toBe('As it happens');
    expect(valueOf('Emails from Founders Europe')).toBe('Off');
    expect(rows[2].querySelector('svg')).not.toBeNull();
    // A name cut after two lines can still be read in full.
    expect(within(rows[0]).getByText('Lisbon AI')).toHaveAttribute('title', 'Lisbon AI');
  });

  it('does not list a calendar the API sends without a name (the member may no longer see it)', async () => {
    serve({
      calendars: [...ROWS, { kind: 'EVENT_CALENDAR', value: 'gone', name: null, own: false, frequency: 'WEEKLY' }],
    });
    renderCard();
    await loaded();
    expect(screen.getAllByTestId('calendar-email-row')).toHaveLength(4);
  });

  it('"For all calendars" says Mixed while the calendars differ, with a line, and its menu offers no Mixed', async () => {
    serve();
    renderCard();
    await loaded();
    expect(valueOf('For all calendars')).toBe('Mixed');
    expect(screen.getByText('Your calendars have different settings.')).toBeInTheDocument();
    expect(
      within(select('For all calendars'))
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Weekly', 'As it happens', 'Off']);
  });

  it('"For all calendars" shows the one frequency they share, and no Mixed line', async () => {
    serve({ calendars: ROWS.map((r) => ({ ...r, frequency: 'WEEKLY' })) });
    renderCard();
    await loaded();
    expect(valueOf('For all calendars')).toBe('Weekly');
    expect(screen.queryByText('Your calendars have different settings.')).not.toBeInTheDocument();
  });

  it('choosing for all calendars saves it once and sets every row', async () => {
    serve();
    renderCard();
    await loaded();
    choose('For all calendars', 'Off');
    await waitFor(() => expect(puts()).toHaveLength(1));
    const [url, init, withToken] = puts()[0];
    expect(url).toMatch(SETTING_URL);
    expect(withToken).toBe(true);
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(putBodies()).toEqual([{ all: 'OFF' }]);
    expect(mockFrequencyChanged).toHaveBeenCalledWith({ scope: 'all', frequency: 'OFF' });
    await waitFor(() => expect(valueOf('For all calendars')).toBe('Off'));
    ['Lisbon AI', 'Neurotech', 'Berlin', 'Founders Europe'].forEach((n) =>
      expect(valueOf(`Emails from ${n}`)).toBe('Off'),
    );
  });

  it('choosing for one calendar saves only that calendar, by kind and value', async () => {
    serve({ calendars: ROWS.map((r) => ({ ...r, frequency: 'WEEKLY' })) });
    renderCard();
    await loaded();
    choose('Emails from Neurotech', 'As it happens');
    await waitFor(() => expect(puts()).toHaveLength(1));
    expect(putBodies()).toEqual([{ calendars: [{ kind: 'FOCUS_AREA', value: 'FA4', frequency: 'INSTANT' }] }]);
    expect(mockFrequencyChanged).toHaveBeenCalledWith({ scope: 'calendar', frequency: 'INSTANT', kind: 'FOCUS_AREA' });
    // Before the save answers, and so is the Mixed it makes.
    await waitFor(() => expect(valueOf('Emails from Neurotech')).toBe('As it happens'));
    expect(valueOf('For all calendars')).toBe('Mixed');
  });

  it('choosing the value a select already has saves nothing', async () => {
    serve({ calendars: ROWS.map((r) => ({ ...r, frequency: 'WEEKLY' })) });
    renderCard();
    await loaded();
    choose('Emails from Berlin', 'Weekly');
    choose('For all calendars', 'Weekly');
    await act(async () => {});
    expect(puts()).toHaveLength(0);
    expect(mockFrequencyChanged).not.toHaveBeenCalled();
  });

  it('turning Event emails off saves only the switch and hides the frequencies; on shows them again as they were', async () => {
    serve();
    renderCard();
    await loaded();
    fireEvent.click(master());
    await waitFor(() => expect(puts()).toHaveLength(1));
    expect(putBodies()).toEqual([{ calendarUpdateEmailsEnabled: false }]);
    expect(mockSwitchClicked).toHaveBeenCalledWith({ calendarUpdateEmailsEnabled: false });
    expect(screen.queryByTestId('calendar-email-frequencies')).not.toBeInTheDocument();

    await waitFor(() => expect(gets()).toHaveLength(2));
    fireEvent.click(master());
    await waitFor(() => expect(puts()).toHaveLength(2));
    expect(putBodies()[1]).toEqual({ calendarUpdateEmailsEnabled: true });
    expect(await screen.findByTestId('calendar-email-frequencies')).toBeInTheDocument();
    expect(valueOf('Emails from Neurotech')).toBe('As it happens');
  });

  it('a member who unsubscribed from the footer sees the switch off and no frequencies', async () => {
    serve({ calendarUpdateEmailsEnabled: false });
    renderCard();
    await loaded();
    expect(master()).toHaveAttribute('aria-checked', 'false');
    expect(screen.queryByTestId('calendar-email-frequencies')).not.toBeInTheDocument();
  });

  it('with no calendars: a line and a link to the Calendars page, and no "For all calendars"', async () => {
    serve({ calendars: [] });
    renderCard();
    await loaded();
    expect(screen.getByTestId('calendar-email-frequencies')).toHaveTextContent(
      'You don’t subscribe to any calendar yet. Browse calendars',
    );
    expect(screen.getByRole('link', { name: 'Browse calendars' })).toHaveAttribute('href', '/events/calendars');
    expect(screen.queryByRole('group', { name: 'For all calendars' })).not.toBeInTheDocument();
  });

  it('is disabled with no frequencies while the setting loads, and stays so when the read fails', async () => {
    const get = deferred<Response>();
    mockCustomFetch.mockReturnValueOnce(get.promise);
    renderCard();
    expect(master()).toHaveAttribute('data-disabled');
    expect(screen.queryByTestId('calendar-email-frequencies')).not.toBeInTheDocument();
    fireEvent.click(master());
    expect(puts()).toHaveLength(0);
    await act(async () => {
      get.resolve(jsonResponse(403, { message: 'Forbidden' }));
    });
    expect(master()).toHaveAttribute('data-disabled');
    expect(screen.queryByTestId('calendar-email-frequencies')).not.toBeInTheDocument();
  });

  it('puts the value back and shows an error toast when a save fails', async () => {
    const put = deferred<Response>();
    const refetch = deferred<Response>();
    mockCustomFetch
      .mockResolvedValueOnce(
        jsonResponse(200, { memberUid: 'member-1', calendarUpdateEmailsEnabled: true, calendars: ROWS }),
      )
      .mockImplementation((_url: string, init: RequestInit) => (init.method === 'GET' ? refetch.promise : put.promise));
    renderCard();
    await loaded();
    choose('Emails from Berlin', 'Off');
    await waitFor(() => expect(valueOf('Emails from Berlin')).toBe('Off'));
    // While the save is out, only Berlin changed.
    expect(valueOf('Emails from Neurotech')).toBe('As it happens');
    expect(valueOf('Emails from Lisbon AI')).toBe('Weekly');
    expect(valueOf('Emails from Founders Europe')).toBe('Off');
    await act(async () => {
      put.resolve(jsonResponse(500, { message: 'boom' }));
    });
    await waitFor(() => expect(mockToastError).toHaveBeenCalledTimes(1));
    expect(mockToastError).toHaveBeenCalledWith("Couldn't update your event emails. Please try again.");
    expect(valueOf('Emails from Berlin')).toBe('Weekly');
  });
});

describe('applyCalendarEmailsChange (the value shown while a save is out)', () => {
  const { applyCalendarEmailsChange } = jest.requireActual(
    '@/services/members/hooks/useGetCalendarUpdateEmailsSetting',
  );
  const off = { memberUid: 'member-1', calendarUpdateEmailsEnabled: false, calendars: ROWS };

  it.each([
    ['WEEKLY', true],
    ['INSTANT', true],
    ['OFF', false],
  ])('all %s: event emails on is %s, as the API does', (all, enabled) => {
    expect(applyCalendarEmailsChange(off, { all }).calendarUpdateEmailsEnabled).toBe(enabled);
  });

  it('one calendar: only that one, and the switch as it was', () => {
    const next = applyCalendarEmailsChange(off, { calendars: [{ kind: 'CITY', value: 'Berlin', frequency: 'OFF' }] });
    expect(next.calendars.map((r: CalendarEmailRow) => r.frequency)).toEqual(['WEEKLY', 'INSTANT', 'OFF', 'OFF']);
    expect(next.calendarUpdateEmailsEnabled).toBe(false);
  });
});

// Review probes D, E, F (LAB-3751): saves that overlap. A server whose PUTs we settle by hand, in any order.
describe('Event Calendars card: saves that overlap', () => {
  const two = (a: string, b: string): CalendarUpdateEmailsSetting => ({
    memberUid: 'member-1',
    calendarUpdateEmailsEnabled: true,
    calendars: [
      { kind: 'CITY', value: 'Lisbon', name: 'Lisbon', own: false, frequency: a as CalendarEmailRow['frequency'] },
      { kind: 'CITY', value: 'Berlin', name: 'Berlin', own: false, frequency: b as CalendarEmailRow['frequency'] },
    ],
  });

  function slowServer(state: CalendarUpdateEmailsSetting) {
    const out: {
      body: { calendars?: CalendarEmailRow[]; all?: CalendarEmailRow['frequency'] };
      settle: (ok?: boolean) => Promise<void>;
    }[] = [];
    mockCustomFetch.mockReset();
    mockCustomFetch.mockImplementation((_url: string, init: RequestInit) => {
      if (init.method === 'GET') return Promise.resolve(jsonResponse(200, structuredCopy(state)));
      const body = JSON.parse(String(init.body));
      return new Promise<Response>((resolve) => {
        out.push({
          body,
          settle: async (ok = true) => {
            if (ok && body.all) state.calendars.forEach((r) => (r.frequency = body.all));
            if (ok)
              for (const c of body.calendars ?? [])
                state.calendars.find((r) => r.value === c.value)!.frequency = c.frequency;
            await act(async () => {
              resolve(jsonResponse(ok ? 200 : 500, structuredCopy(state)));
            });
            await act(async () => {});
          },
        });
      });
    });
    return out;
  }
  const structuredCopy = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

  beforeEach(() => mockToastError.mockReset());

  it('D: when one save settles while another is out, the other row keeps its new value', async () => {
    const out = slowServer(two('WEEKLY', 'WEEKLY'));
    renderCard();
    await loaded();
    const getsAtLoad = gets().length;
    choose('Emails from Lisbon', 'Off');
    choose('Emails from Berlin', 'As it happens');
    await waitFor(() => expect(valueOf('Emails from Berlin')).toBe('As it happens'));
    await waitFor(() => expect(out).toHaveLength(1));
    await out[0].settle();
    await waitFor(() => expect(out).toHaveLength(2));
    await new Promise((r) => setTimeout(r, 20));
    expect(gets().length).toBe(getsAtLoad);
    expect(valueOf('Emails from Lisbon')).toBe('Off');
    expect(valueOf('Emails from Berlin')).toBe('As it happens');
    await out[1].settle();
    // One read after the last save, not one per save.
    await waitFor(() => expect(gets().length).toBe(getsAtLoad + 1));
    expect(valueOf('Emails from Lisbon')).toBe('Off');
    expect(valueOf('Emails from Berlin')).toBe('As it happens');
  });

  it('E: two picks on one row are sent one after the other, so the last pick is what stays', async () => {
    const out = slowServer(two('WEEKLY', 'WEEKLY'));
    renderCard();
    await loaded();
    choose('Emails from Lisbon', 'As it happens');
    await waitFor(() => expect(valueOf('Emails from Lisbon')).toBe('As it happens'));
    choose('Emails from Lisbon', 'Off');
    await waitFor(() => expect(valueOf('Emails from Lisbon')).toBe('Off'));
    // The second PUT waits for the first.
    await waitFor(() => expect(out).toHaveLength(1));
    await act(async () => {});
    expect(out).toHaveLength(1);
    expect(out[0].body).toEqual({ calendars: [{ kind: 'CITY', value: 'Lisbon', frequency: 'INSTANT' }] });
    await out[0].settle();
    await waitFor(() => expect(out).toHaveLength(2));
    expect(out[1].body).toEqual({ calendars: [{ kind: 'CITY', value: 'Lisbon', frequency: 'OFF' }] });
    await out[1].settle();
    await waitFor(() => expect(valueOf('Emails from Lisbon')).toBe('Off'));
  });

  it('F: a failed save puts back only its own row; the other row keeps its new value', async () => {
    const out = slowServer(two('WEEKLY', 'WEEKLY'));
    renderCard();
    await loaded();
    choose('Emails from Lisbon', 'Off');
    choose('Emails from Berlin', 'As it happens');
    await waitFor(() => expect(valueOf('Emails from Berlin')).toBe('As it happens'));
    await waitFor(() => expect(out).toHaveLength(1));
    const getsBefore = gets().length;
    await out[0].settle(false);
    expect(mockToastError).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(valueOf('Emails from Lisbon')).toBe('Weekly'));
    expect(valueOf('Emails from Berlin')).toBe('As it happens');
    await waitFor(() => expect(out).toHaveLength(2));
    // No read while Berlin's save is out: it would show the server's Weekly for Berlin.
    expect(gets().length).toBe(getsBefore);
    await out[1].settle();
    await waitFor(() => expect(valueOf('Emails from Berlin')).toBe('As it happens'));
    expect(valueOf('Emails from Lisbon')).toBe('Weekly');
  });

  // Review round 2, N2 (probes I, J): after a failed save is put back, the saves still waiting show again.
  it('I: two picks on one row and the first fails: the row shows the second pick while it is saved', async () => {
    const out = slowServer(two('WEEKLY', 'WEEKLY'));
    renderCard();
    await loaded();
    choose('Emails from Lisbon', 'As it happens');
    await waitFor(() => expect(valueOf('Emails from Lisbon')).toBe('As it happens'));
    choose('Emails from Lisbon', 'Off');
    await waitFor(() => expect(valueOf('Emails from Lisbon')).toBe('Off'));
    await waitFor(() => expect(out).toHaveLength(1));
    await out[0].settle(false);
    expect(mockToastError).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(out).toHaveLength(2));
    expect(valueOf('Emails from Lisbon')).toBe('Off');
    await out[1].settle();
    await waitFor(() => expect(valueOf('Emails from Lisbon')).toBe('Off'));
  });

  it('J: "For all calendars" fails after a row was changed later: the row keeps its later pick, the rest go back', async () => {
    const out = slowServer(two('WEEKLY', 'WEEKLY'));
    renderCard();
    await loaded();
    choose('For all calendars', 'Off');
    await waitFor(() => expect(valueOf('Emails from Berlin')).toBe('Off'));
    choose('Emails from Lisbon', 'As it happens');
    await waitFor(() => expect(valueOf('Emails from Lisbon')).toBe('As it happens'));
    await waitFor(() => expect(out).toHaveLength(1));
    expect(out[0].body).toEqual({ all: 'OFF' });
    await out[0].settle(false);
    await waitFor(() => expect(valueOf('Emails from Berlin')).toBe('Weekly'));
    expect(valueOf('Emails from Lisbon')).toBe('As it happens');
    await waitFor(() => expect(out).toHaveLength(2));
    await out[1].settle();
    await waitFor(() => expect(valueOf('Emails from Lisbon')).toBe('As it happens'));
    expect(valueOf('Emails from Berlin')).toBe('Weekly');
  });

  it('both fail: the row shows what the server has', async () => {
    const out = slowServer(two('WEEKLY', 'WEEKLY'));
    renderCard();
    await loaded();
    choose('Emails from Lisbon', 'As it happens');
    await waitFor(() => expect(valueOf('Emails from Lisbon')).toBe('As it happens'));
    choose('Emails from Lisbon', 'Off');
    await waitFor(() => expect(out).toHaveLength(1));
    await out[0].settle(false);
    await waitFor(() => expect(out).toHaveLength(2));
    await out[1].settle(false);
    await waitFor(() => expect(valueOf('Emails from Lisbon')).toBe('Weekly'));
  });
});

describe('"For all calendars" option (design check S3)', () => {
  it('passes react-select’s ref and props on, so it is an option to screen readers and follows the mouse', () => {
    const { OptionWithDescription } = jest.requireActual(
      '@/components/page/email-preferences/components/CalendarUpdateEmails/CalendarUpdateEmails',
    );
    const ref = jest.fn();
    const onClick = jest.fn();
    const onMouseMove = jest.fn();
    render(
      <OptionWithDescription
        data={{ value: 'WEEKLY', label: 'Weekly', description: 'Every Monday morning.' }}
        innerRef={ref}
        innerProps={{ id: 'opt-1', role: 'option', 'aria-selected': true, onClick, onMouseMove }}
        isFocused
      />,
    );
    const option = screen.getByRole('option', { name: /Weekly/ });
    expect(option).toHaveAttribute('id', 'opt-1');
    expect(ref).toHaveBeenCalledWith(option);
    fireEvent.mouseMove(option);
    fireEvent.click(option);
    expect(onMouseMove).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(option).toHaveTextContent('WeeklyEvery Monday morning.');
  });
});
