import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { CalendarNotificationsProvider } from '@/components/page/events/calendars/CalendarNotificationsContext';
import { CalendarModal, CalendarModalHost } from '@/components/page/events/calendars/CalendarModal/CalendarModal';
import { allEventsItem as item, namedHosts } from '@/services/events/all-events.fixtures';
import { useCalendarModalStore, type CalendarModalState } from '@/services/events/calendar-modal.store';
import { CalendarApiError } from '@/services/events/calendars.service';
import type { CalendarFilters, EventCalendar } from '@/services/events/calendars.types';

/* LAB-3666: create and edit a calendar, and delete it behind a confirm dialog. */

const analytics = {
  onCalendarCreated: jest.fn(),
  onCalendarEdited: jest.fn(),
  onCalendarDeleted: jest.fn(),
};
jest.mock('@/analytics/event-calendars.analytics', () => ({
  ...jest.requireActual('@/analytics/event-calendars.analytics'),
  useEventCalendarsAnalytics: () => analytics,
}));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
// The member's own calendar email setting (LAB-3751): read for the toast while calendars email.
let mockMemberEmailsOff = false;
// The browser's own read of an unknown switch has its own test (calendar-notifications-answer.test.tsx).
jest.mock('@/services/events/hooks/useCalendarNotificationsAnswer', () => ({
  useCalendarNotificationsAnswer: (fromServer: unknown) => fromServer,
}));
jest.mock('@/services/members/hooks/useGetCalendarUpdateEmailsSetting', () => ({
  useGetCalendarUpdateEmailsSetting: () => ({
    data: { calendarUpdateEmailsEnabled: !mockMemberEmailsOff, calendars: [] },
  }),
}));
const { toast } = jest.requireMock('@/components/core/ToastContainer');

const api = { create: jest.fn(), update: jest.fn(), remove: jest.fn(), pending: false };
const mutation = (fn: jest.Mock) => ({
  mutate: (vars: unknown, opts?: { onSuccess?: (r: never) => void; onError?: (e: unknown) => void }) => {
    Promise.resolve()
      .then(() => fn(vars))
      .then(
        (r) => opts?.onSuccess?.(r as never),
        (e) => opts?.onError?.(e),
      );
  },
  isPending: api.pending,
});
/** The member's calendars as the list has them now; undefined until it has loaded. */
let mine: { created: EventCalendar[] } | undefined;
jest.mock('@/services/events/hooks/useEventCalendars', () => ({
  useMyEventCalendars: () => ({ data: mine }),
  useEventFacets: () => ({ data: undefined, isError: false }),
  useCreateEventCalendar: () => mutation(api.create),
  useUpdateEventCalendar: () => mutation(api.update),
  useDeleteEventCalendar: () => mutation(api.remove),
}));

const calendar = (over: Partial<EventCalendar> = {}): EventCalendar => ({
  uid: 'c1',
  name: 'Neuro in Berlin',
  description: 'Talks',
  filters: { focus: ['FA4'], city: ['berlin'], host: [], topic: ['bci'] },
  visibility: 'MEMBERS',
  owner: { uid: 'm1', name: 'Me', image: null },
  isOwner: true,
  isFollowed: false,
  createdAt: '2030-11-01T00:00:00.000Z',
  updatedAt: '2030-11-01T00:00:00.000Z',
  ...over,
});

const HOSTS = ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7'];
const ITEMS = [
  item({
    uid: 'a',
    city: 'Berlin',
    focusAreas: ['FA3'],
    startDay: '2030-12-03',
    endDay: '2030-12-03',
    hosts: namedHosts('H1'),
  }),
  item({
    uid: 'b',
    city: 'Berlin',
    focusAreas: ['FA4'],
    tags: ['BCI'],
    startDay: '2030-12-04',
    endDay: '2030-12-04',
    hosts: namedHosts('H1', 'PL Venture'),
  }),
  item({
    uid: 'c',
    city: 'Lisbon',
    focusAreas: ['FA4'],
    startDay: '2030-12-05',
    endDay: '2030-12-05',
    hosts: namedHosts('H2'),
  }),
  ...HOSTS.slice(2).map((h, i) =>
    item({
      uid: `h${i}`,
      city: 'Paris',
      focusAreas: ['FA1'],
      startDay: '2030-12-06',
      endDay: '2030-12-06',
      hosts: namedHosts(h),
    }),
  ),
];
const NONE: CalendarFilters = { focus: [], city: [], host: [], topic: [] };
const onClose = jest.fn();
const onDeleted = jest.fn();

/** The backend's switch (LAB-3751); off unless a test turns it on. */
let inApp = false;
/** Calendar emails (LAB-3751); off unless a test turns it on. */
let email = false;
/** The page could not read the switch (LAB-3751). */
let unknown = false;

function open(state: CalendarModalState) {
  return render(
    <CalendarNotificationsProvider value={unknown ? 'unknown' : { inApp, email }}>
      <CalendarModal state={state} items={ITEMS} todayIso="2030-12-01" onClose={onClose} onDeleted={onDeleted} />
    </CalendarNotificationsProvider>,
  );
}
const create = (initial = NONE) => open({ mode: 'create', initial, source: 'chips' });
const dialog = () => screen.getByTestId('calendar-modal');
const footer = () => dialog().querySelector('[aria-live="polite"]') as HTMLElement;
const pill = (group: string, name: string | RegExp) =>
  within(screen.getByRole('group', { name: group })).getByRole('button', { name });
const primary = (name: string) => screen.getByRole('button', { name });
const settle = () => act(async () => {});

beforeEach(() => {
  jest.clearAllMocks();
  api.pending = false;
  inApp = false;
  email = false;
  unknown = false;
  mockMemberEmailsOff = false;
  mine = undefined;
  useCalendarModalStore.setState({ modal: null });
});

// LAB-3714: "Your calendars" lists calendars, not events, and nothing emails about them.
const SAVES_LINE =
  "Saves these filters as a calendar in Your calendars. Open it to see matching events. You won't get emails about new ones.";

describe('the switch unknown (LAB-3751)', () => {
  beforeEach(() => {
    unknown = true;
  });

  it.each([
    ['Create', { mode: 'create', initial: NONE, source: 'chips' }],
    ['Edit', { mode: 'edit', calendar: calendar({ isFollowed: true }) }],
  ] as [string, CalendarModalState][])('%s says only what to do', (_title, state) => {
    open(state);
    const lines = screen.getByRole('heading', { level: 2 }).parentElement?.querySelectorAll('p') ?? [];
    expect(Array.from(lines).map((p) => p.textContent)).toEqual(['Pick what it shows.']);
    expect(dialog().textContent).not.toMatch(/notif|email/i);
  });

  it('a created calendar’s toast adds nothing', async () => {
    api.create.mockResolvedValue(calendar({ name: 'Neuro' }));
    create({ ...NONE, focus: ['FA4'] });
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'Neuro' } });
    fireEvent.click(primary('Create calendar'));
    await settle();
    const { container } = render(<div>{toast.success.mock.calls[0][0]}</div>);
    expect(container.textContent).toBe("You're subscribed to Neuro.");
  });
});

describe('notifications and calendar emails on (LAB-3751 v2)', () => {
  beforeEach(() => {
    inApp = true;
    email = true;
  });
  const lines = () =>
    Array.from(screen.getByRole('heading', { level: 2 }).parentElement?.querySelectorAll('p') ?? []).map(
      (p) => p.textContent,
    );

  it('Create says the member gets notified and a weekly email', () => {
    create();
    expect(lines()).toEqual([
      'Pick what it shows. You’ll get notified about its new events and changes, and a weekly email with them.',
    ]);
  });

  it.each([
    [false, "You're subscribed to Neuro. You'll get notified about new events and changes, and a weekly email."],
    [true, "You're subscribed to Neuro. You'll get notified about new events and changes."],
  ])('created with the member’s event emails off: %s, the toast says so', async (off, text) => {
    mockMemberEmailsOff = off;
    api.create.mockResolvedValue(calendar({ name: 'Neuro' }));
    create({ ...NONE, focus: ['FA4'] });
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'Neuro' } });
    fireEvent.click(primary('Create calendar'));
    await settle();
    const { container } = render(<div>{toast.success.mock.calls[0][0]}</div>);
    expect(container.textContent).toBe(text);
  });

  it('Edit of an owner’s calendar with notices off still promises nothing', () => {
    open({ mode: 'edit', calendar: calendar({ isFollowed: false }) });
    expect(lines()).toEqual(['Pick what it shows.']);
  });
});

describe('notifications on (LAB-3705)', () => {
  beforeEach(() => {
    inApp = true;
  });
  const lines = () =>
    Array.from(screen.getByRole('heading', { level: 2 }).parentElement?.querySelectorAll('p') ?? []).map(
      (p) => p.textContent,
    );

  it.each([
    ['Create a calendar', { mode: 'create', initial: NONE, source: 'chips' }],
    ['Edit calendar', { mode: 'edit', calendar: calendar({ isFollowed: true }) }],
  ] as [string, CalendarModalState][])('%s says the member gets notified, and nothing of emails', (title, state) => {
    open(state);
    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    expect(lines()).toEqual(['Pick what it shows. You’ll get notified about its new events and changes.']);
    expect(dialog().textContent).not.toMatch(/email/i);
  });

  // The list is newer than the object the modal opened with: the owner can press Subscribed, then Edit.
  it.each([
    ['the list', { created: [calendar({ isFollowed: false })] }, true],
    ['the calendar itself, with no list yet', undefined, false],
  ])('Edit promises no notices once the owner turned them off, going by %s', (_by, list, opened) => {
    mine = list;
    open({ mode: 'edit', calendar: calendar({ isFollowed: opened }) });
    expect(lines()).toEqual(['Pick what it shows.']);
  });

  it('Edit promises them again once the list says they are back on', () => {
    mine = { created: [calendar({ isFollowed: true })] };
    open({ mode: 'edit', calendar: calendar({ isFollowed: false }) });
    expect(lines()).toEqual(['Pick what it shows. You’ll get notified about its new events and changes.']);
  });

  it('created, the toast says so too', async () => {
    api.create.mockResolvedValue(calendar({ name: 'Neuro' }));
    create({ ...NONE, focus: ['FA4'] });
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'Neuro' } });
    fireEvent.click(primary('Create calendar'));
    await settle();
    const { container } = render(<div>{toast.success.mock.calls[0][0]}</div>);
    expect(container.textContent).toBe("You're subscribed to Neuro. You'll get notified about new events and changes.");
  });
});

it('Edit says what a calendar does too', () => {
  open({ mode: 'edit', calendar: calendar({}) });
  expect(screen.getByRole('heading', { name: 'Edit calendar' })).toBeInTheDocument();
  expect(screen.getByText(SAVES_LINE)).toBeInTheDocument();
});

describe('create', () => {
  it('has the prototype copy, starts Private, and creates nothing without a name and a filter', () => {
    create();
    expect(screen.getByRole('heading', { name: 'Create a calendar' })).toBeInTheDocument();
    expect(dialog()).toHaveTextContent('Pick what it shows.');
    expect(screen.getByText(SAVES_LINE)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Name/)).toHaveAttribute('placeholder', 'E.g. Neurotech in Berlin');
    expect(screen.getByLabelText(/^Description/)).toHaveAttribute(
      'placeholder',
      'What it covers, so people who open it know what they’re looking at',
    );
    expect(screen.getByRole('radio', { name: /Private/ })).toBeChecked();
    expect(footer()).toHaveTextContent('Pick at least one filter');
    expect(primary('Create calendar')).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: '   ' } });
    fireEvent.click(pill('Focus areas', 'Neurotech'));
    expect(primary('Create calendar')).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'N' } });
    fireEvent.click(pill('Focus areas', 'Neurotech'));
    expect(primary('Create calendar')).toBeDisabled();
    expect(footer()).toHaveTextContent('Pick at least one filter');
  });

  it('counts the live and upcoming events the filters match, as All Events does', () => {
    create();
    fireEvent.click(pill('Focus areas', 'Neurotech'));
    expect(footer()).toHaveTextContent('2 upcoming events match');
    expect(dialog()).toHaveTextContent(/Brain-computer interfaces, NeuroAI/);
    fireEvent.click(pill('Cities', 'Berlin'));
    expect(footer()).toHaveTextContent('1 upcoming event matches');
    fireEvent.click(pill('Focus areas', 'AI & Robotics'));
    // Two areas: no one area's description; AI or Neuro, in Berlin.
    expect(dialog()).not.toHaveTextContent(/Brain-computer interfaces, NeuroAI/);
    expect(footer()).toHaveTextContent('2 upcoming events match');
  });

  it('opens with the page filters: the pills on, the topic shown, a city once whatever its case', () => {
    create({ focus: ['FA4'], city: ['berlin'], host: ['PL Venture'], topic: ['bci'] });
    expect(pill('Focus areas', 'Neurotech')).toHaveAttribute('aria-pressed', 'true');
    expect(pill('Focus areas', 'AI & Robotics')).toHaveAttribute('aria-pressed', 'false');
    const cities = within(screen.getByRole('group', { name: 'Cities' })).getAllByRole('button');
    expect(cities.map((b) => [b.textContent, b.getAttribute('aria-pressed')])).toEqual([
      ['berlin', 'true'],
      ['Paris', 'false'],
      ['Lisbon', 'false'],
    ]);
    expect(pill('Hosts', 'PL Venture')).toHaveAttribute('aria-pressed', 'true');
    expect(pill('Topics', '#bci')).toHaveAttribute('aria-pressed', 'true');
    expect(footer()).toHaveTextContent('1 upcoming event matches');
  });

  it("keeps a calendar's own host listed once unpicked, though it is not among the busiest", () => {
    open({ mode: 'edit', calendar: calendar({ filters: { focus: ['FA4'], city: [], host: ['H7'], topic: [] } }) });
    fireEvent.click(pill('Hosts', 'H7'));
    expect(pill('Hosts', 'H7')).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(pill('Hosts', 'H7'));
    expect(pill('Hosts', 'H7')).toHaveAttribute('aria-pressed', 'true');
  });

  it('has no Topics without a topic, and the six busiest hosts before "All N hosts"', () => {
    create();
    expect(screen.queryByRole('group', { name: 'Topics' })).toBeNull();
    const hosts = () =>
      within(screen.getByRole('group', { name: 'Hosts' }))
        .getAllByRole('button', { pressed: false })
        .map((b) => b.textContent);
    expect(hosts()).toEqual(['H1', 'H2', 'H3', 'H4', 'H5', 'H6']);
    fireEvent.click(screen.getByRole('button', { name: 'All 8 hosts' }));
    expect(hosts()).toEqual(['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'PL Venture']);
    expect(screen.queryByRole('button', { name: /^All \d+ hosts/ })).toBeNull();
  });

  it('creates it, toasts, records it, and closes', async () => {
    api.create.mockResolvedValue(calendar({ name: 'Neuro', visibility: 'LINK', filters: { ...NONE, focus: ['FA4'] } }));
    create();
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: '  Neuro ' } });
    fireEvent.change(screen.getByLabelText(/^Description/), { target: { value: '  ' } });
    fireEvent.click(pill('Focus areas', 'Neurotech'));
    fireEvent.click(screen.getByRole('radio', { name: /Anyone with the link/ }));
    fireEvent.click(primary('Create calendar'));
    await settle();
    expect(api.create).toHaveBeenCalledWith({
      name: 'Neuro',
      description: null,
      filters: { focus: ['FA4'], city: [], host: [], topic: [] },
      visibility: 'LINK',
    });
    const { container } = render(<div>{toast.success.mock.calls[0][0]}</div>);
    expect(container.textContent).toBe("You're subscribed to Neuro.");
    expect(analytics.onCalendarCreated).toHaveBeenCalledWith({
      source: 'chips',
      visibility: 'LINK',
      focus_count: 1,
      city_count: 0,
      host_count: 0,
      topic_count: 0,
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows the API's 400 line and stays open; any other failure gets our line", async () => {
    api.create.mockRejectedValueOnce(new CalendarApiError(400, 'name is too long'));
    create({ ...NONE, city: ['Berlin'] });
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'B' } });
    fireEvent.click(primary('Create calendar'));
    await settle();
    expect(screen.getByRole('alert')).toHaveTextContent('name is too long');
    expect(onClose).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
    // Typing clears it.
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'Be' } });
    expect(screen.queryByRole('alert')).toBeNull();

    api.create.mockRejectedValueOnce(new CalendarApiError(500, 'Internal server error'));
    fireEvent.click(primary('Create calendar'));
    await settle();
    expect(screen.getByRole('alert')).toHaveTextContent('Could not save the calendar. Try again.');
  });
});

describe('edit', () => {
  it('opens with the calendar, and saves only what changed', async () => {
    api.update.mockResolvedValue(calendar({ name: 'Neuro Berlin' }));
    open({ mode: 'edit', calendar: calendar() });
    expect(screen.getByRole('heading', { name: 'Edit calendar' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Name/)).toHaveValue('Neuro in Berlin');
    expect(screen.getByLabelText(/^Description/)).toHaveValue('Talks');
    expect(screen.getByRole('radio', { name: /Members/ })).toBeChecked();
    expect(pill('Topics', '#bci')).toHaveAttribute('aria-pressed', 'true');
    // Nothing changed yet.
    expect(primary('Save changes')).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'Neuro Berlin' } });
    fireEvent.change(screen.getByLabelText(/^Description/), { target: { value: '' } });
    fireEvent.click(primary('Save changes'));
    await settle();
    expect(api.update).toHaveBeenCalledWith({ uid: 'c1', body: { name: 'Neuro Berlin', description: null } });
    const { container } = render(<div>{toast.success.mock.calls[0][0]}</div>);
    expect(container.textContent).toBe('Saved Neuro Berlin.');
    expect(analytics.onCalendarEdited).toHaveBeenCalledWith(expect.objectContaining({ visibility: 'MEMBERS' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('sends the filters when a pill changes, and not when it changes back', async () => {
    api.update.mockResolvedValue(calendar());
    open({ mode: 'edit', calendar: calendar() });
    fireEvent.click(pill('Cities', 'berlin'));
    fireEvent.click(pill('Cities', 'berlin'));
    expect(primary('Save changes')).toBeDisabled();
    fireEvent.click(pill('Cities', 'Lisbon'));
    fireEvent.click(screen.getByRole('radio', { name: /Private/ }));
    fireEvent.click(primary('Save changes'));
    await settle();
    expect(api.update).toHaveBeenCalledWith({
      uid: 'c1',
      body: {
        filters: { focus: ['FA4'], city: ['berlin', 'Lisbon'], host: [], topic: ['bci'] },
        visibility: 'PRIVATE',
      },
    });
  });

  it('create has no Delete', () => {
    create();
    expect(screen.queryByRole('button', { name: 'Delete calendar' })).toBeNull();
  });

  it('the confirm sits outside the background the modal makes inert, so it can be pressed', () => {
    open({ mode: 'edit', calendar: calendar() });
    fireEvent.click(primary('Delete calendar'));
    const confirm = screen.getByRole('button', { name: 'Delete' });
    const inert: string[] = [];
    for (let el: HTMLElement | null = confirm; el; el = el.parentElement) {
      if (el.inert || el.hasAttribute('inert')) inert.push(el.tagName);
    }
    expect(inert).toEqual([]);
    // The modal does make the page inert (else this test proves nothing).
    expect(dialog().closest('[inert]')).toBeNull();
    expect(Array.from(document.body.children).some((el) => (el as HTMLElement).inert)).toBe(true);
  });

  it('Delete asks first; Cancel keeps it, and Escape closes only the confirm', () => {
    open({ mode: 'edit', calendar: calendar() });
    fireEvent.click(primary('Delete calendar'));
    expect(screen.getByRole('heading', { name: 'Delete Neuro in Berlin?' })).toBeInTheDocument();
    expect(screen.getByText('People who subscribe to it lose it from their calendars.')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('heading', { name: 'Delete Neuro in Berlin?' })).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(primary('Delete calendar'));
    const confirm = screen.getByRole('heading', { name: 'Delete Neuro in Berlin?' }).parentElement as HTMLElement;
    fireEvent.click(within(confirm).getByRole('button', { name: 'Cancel' }));
    expect(api.remove).not.toHaveBeenCalled();
    expect(screen.getByTestId('calendar-modal')).toBeInTheDocument();
  });

  it('Delete deletes, toasts, records, closes and tells the page', async () => {
    api.remove.mockResolvedValue({ uid: 'c1', deleted: true });
    open({ mode: 'edit', calendar: calendar() });
    fireEvent.click(primary('Delete calendar'));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await settle();
    expect(api.remove).toHaveBeenCalledWith('c1');
    expect(analytics.onCalendarDeleted).toHaveBeenCalledTimes(1);
    const { container } = render(<div>{toast.success.mock.calls[0][0]}</div>);
    expect(container.textContent).toBe('Deleted Neuro in Berlin.');
    expect(onClose).toHaveBeenCalled();
    expect(onDeleted).toHaveBeenCalledWith('c1');
  });

  it('a failed delete says so in the modal', async () => {
    api.remove.mockRejectedValue(new Error('offline'));
    open({ mode: 'edit', calendar: calendar() });
    fireEvent.click(primary('Delete calendar'));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await settle();
    expect(screen.getByRole('alert')).toHaveTextContent('Could not delete the calendar. Try again.');
    expect(onDeleted).not.toHaveBeenCalled();
  });
});

describe('CalendarModalHost', () => {
  it('opens from the store, and a new opening starts from its own values', () => {
    render(<CalendarModalHost items={ITEMS} todayIso="2030-12-01" />);
    expect(screen.queryByTestId('calendar-modal')).toBeNull();
    act(() => useCalendarModalStore.getState().openCreate({ ...NONE, focus: ['FA4'] }, 'card'));
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'Draft' } });
    act(() => useCalendarModalStore.getState().openEdit(calendar()));
    expect(screen.getByLabelText(/^Name/)).toHaveValue('Neuro in Berlin');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByTestId('calendar-modal')).toBeNull();
    act(() => useCalendarModalStore.getState().openCreate(NONE, 'card'));
    expect(screen.getByLabelText(/^Name/)).toHaveValue('');
  });
});
