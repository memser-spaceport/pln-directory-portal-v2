import React from 'react';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { CalendarModal } from '@/components/page/events/calendars/CalendarModal/CalendarModal';
import { useCurrentUserStore } from '@/services/auth/store';
import { allEventsItem as item, namedHosts } from '@/services/events/all-events.fixtures';
import type { CalendarModalState } from '@/services/events/calendar-modal.store';
import * as calendars from '@/services/events/calendars.service';
import type { CalendarFilters, EventCalendar } from '@/services/events/calendars.types';
import { searchHosts } from '@/services/events/event-submission.service';
import type { HostSuggestion } from '@/services/events/event-submission.types';

/* LAB-3713: the calendar modal's city and host search, through the real hooks and react-query; only the API is mocked. */

jest.unmock('@tanstack/react-query');
jest.mock('@/app/actions/events.actions', () => ({ revalidateAllEvents: jest.fn() }));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('@/analytics/event-calendars.analytics', () => ({
  ...jest.requireActual('@/analytics/event-calendars.analytics'),
  useEventCalendarsAnalytics: () => ({ onCalendarCreated: jest.fn(), onCalendarEdited: jest.fn() }),
}));
jest.mock('@/services/events/calendars.service', () => ({
  ...jest.requireActual('@/services/events/calendars.service'),
  getMyEventCalendars: jest.fn(),
  getEventFacets: jest.fn(),
  createEventCalendar: jest.fn(),
  updateEventCalendar: jest.fn(),
}));
jest.mock('@/services/events/event-submission.service', () => ({
  ...jest.requireActual('@/services/events/event-submission.service'),
  searchHosts: jest.fn(),
}));
const api = calendars as jest.Mocked<typeof calendars>;
const directory = searchHosts as jest.MockedFunction<typeof searchHosts>;

const NONE: CalendarFilters = { focus: [], city: [], host: [], topic: [] };
const calendar = (filters: Partial<CalendarFilters>): EventCalendar => ({
  uid: 'c1',
  name: 'Mine',
  description: null,
  filters: { ...NONE, ...filters },
  visibility: 'PRIVATE',
  owner: null,
  isOwner: true,
  isFollowed: false,
  createdAt: '2030-11-01T00:00:00.000Z',
  updatedAt: '2030-11-01T00:00:00.000Z',
});

const ITEMS = [
  item({ uid: 'a', city: 'Berlin', hosts: namedHosts('H1') }),
  item({ uid: 'b', city: 'Berlin', hosts: namedHosts('H1', 'H2') }),
  item({ uid: 'c', city: 'Lisbon', hosts: namedHosts('H2') }),
  ...['H3', 'H4', 'H5', 'H6', 'H7', 'H8'].map((h) => item({ uid: h, city: 'Paris', hosts: namedHosts(h) })),
];
const FACETS = {
  cities: [
    { name: 'new york', count: 24 },
    { name: 'Berlin', count: 10 },
    { name: 'Bergen', count: 2 },
    { name: 'Bern', count: 1 },
  ],
  hosts: [
    { name: 'H1', count: 5 },
    { name: 'Annex Labs', count: 3 },
  ],
};
const NEVER_HOSTED: HostSuggestion = { kind: 'team', uid: 't1', name: 'Quiet Team', image: null, team: null };

const onClose = jest.fn();
let client: QueryClient;

function open(state: CalendarModalState, items = ITEMS) {
  return render(
    <QueryClientProvider client={client}>
      <CalendarModal state={state} items={items} todayIso="2030-12-01" onClose={onClose} />
    </QueryClientProvider>,
  );
}
const create = (initial: Partial<CalendarFilters> = {}, items = ITEMS) =>
  open({ mode: 'create', initial: { ...NONE, ...initial }, source: 'card' }, items);

type Field = 'Cities' | 'Hosts';
const field = (which: Field) =>
  screen.getByRole<HTMLInputElement>('combobox', {
    name: which === 'Cities' ? 'Search cities' : 'Search hosts, members or teams',
  });
const group = (which: Field) => within(screen.getByRole('group', { name: which }));
const pills = (which: Field) =>
  group(which)
    .getAllByRole('button')
    .filter((b) => b.hasAttribute('aria-pressed'))
    .map((b) => `${b.getAttribute('aria-pressed') === 'true' ? '+' : ''}${b.textContent}`);
const pill = (which: Field, name: string) => group(which).getByRole('button', { name });
const options = () => screen.queryAllByRole('option').map((o) => o.textContent);
const option = (name: RegExp) => screen.getByRole('option', { name });
const lit = (which: Field) => document.getElementById(field(which).getAttribute('aria-activedescendant') ?? '');
const footer = () => screen.getByTestId('calendar-modal').querySelector('[aria-live="polite"]') as HTMLElement;
/** The dropdown's status text: the list's sibling. */
const status = (which: Field) => {
  const list = document.getElementById(field(which).getAttribute('aria-controls') as string) as HTMLElement;
  return (list.nextElementSibling as HTMLElement).querySelector('[role="status"]')?.textContent;
};

const flush = () => act(async () => void (await jest.advanceTimersByTimeAsync(0)));
const wait = (ms: number) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));
/** Types, and lets the pause before the directory lookup pass. */
async function search(which: Field, text: string, ms = 300) {
  act(() => field(which).focus());
  fireEvent.change(field(which), { target: { value: text } });
  await wait(ms);
  // The answer's own turn; it passes no time.
  await flush();
}
async function save(label = 'Create calendar') {
  fireEvent.click(screen.getByRole('button', { name: label }));
  await flush();
}
const name = (text = 'N') => fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: text } });

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  client = new QueryClient({ defaultOptions: { queries: { retryDelay: 1 } } });
  useCurrentUserStore.setState({ currentUser: { uid: 'm1' } as never });
  api.getEventFacets.mockReset().mockResolvedValue(FACETS);
  api.createEventCalendar.mockReset().mockResolvedValue(calendar({}));
  api.updateEventCalendar.mockReset().mockResolvedValue(calendar({}));
  directory.mockReset().mockResolvedValue([]);
});
afterEach(() => {
  client.clear();
  jest.useRealTimers();
});

describe('nothing typed', () => {
  it("shows today's pills, busiest first, and no dropdown on focus", async () => {
    create();
    await flush();
    expect(pills('Cities')).toEqual(['Paris', 'Berlin', 'Lisbon']);
    expect(pills('Hosts')).toEqual(['H1', 'H2', 'H3', 'H4', 'H5', 'H6']);
    act(() => field('Cities').focus());
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(field('Cities')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull();
    fireEvent.change(field('Cities'), { target: { value: '   ' } });
    expect(options()).toEqual([]);
  });

  it('a press leaves every pill in its place', async () => {
    create();
    await flush();
    fireEvent.click(pill('Cities', 'Lisbon'));
    fireEvent.click(pill('Hosts', 'H4'));
    expect(pills('Cities')).toEqual(['Paris', 'Berlin', '+Lisbon']);
    expect(pills('Hosts')).toEqual(['H1', 'H2', 'H3', '+H4', 'H5', 'H6']);
  });

  it('is labelled by the group, and says what to do in a group with no pills', async () => {
    create({}, [item({ city: null, hosts: [] })]);
    await flush();
    expect(screen.getByText('Cities').closest('label')).toHaveAttribute('for', field('Cities').id);
    expect(screen.getByText('Hosts').closest('label')).toHaveAttribute('for', field('Hosts').id);
    expect(group('Cities').getByText(/^No cities/)).toHaveTextContent(
      'No cities with upcoming events yet. Search for any city that has had one.',
    );
    expect(group('Hosts').getByText(/^No hosts/)).toHaveTextContent(
      'No hosts with upcoming events yet. Search for a past host, or any member or team.',
    );
  });
});

describe('picking', () => {
  it('a city with only past events is searched, picked and saved; the calendar matches nothing yet', async () => {
    create();
    await flush();
    name('NYC');
    await search('Cities', 'new y');
    expect(options()).toEqual(['New York 24 past events']);
    fireEvent.click(option(/New York/));
    expect(field('Cities')).toHaveValue('');
    expect(field('Cities')).toHaveFocus();
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(pills('Cities')).toEqual(['+New York', 'Paris', 'Berlin', 'Lisbon']);
    expect(screen.getByText('New York added')).toHaveAttribute('role', 'status');
    expect(footer().textContent).toBe('No upcoming events match yet');
    await save();
    expect(api.createEventCalendar.mock.calls[0][0]).toMatchObject({
      name: 'NYC',
      filters: { ...NONE, city: ['New York'] },
    });
    // Cities never ask the directory.
    expect(directory).not.toHaveBeenCalled();
  });

  it('a team that never hosted is searched, picked as a host and saved', async () => {
    directory.mockResolvedValue([NEVER_HOSTED]);
    create();
    await flush();
    name();
    await search('Hosts', 'quiet');
    expect(directory.mock.calls).toEqual([['quiet']]);
    expect(options()).toEqual(['Quiet Team Team']);
    fireEvent.click(option(/Quiet Team/));
    expect(pills('Hosts')[0]).toBe('+Quiet Team');
    await save();
    expect(api.createEventCalendar.mock.calls[0][0].filters).toEqual({ ...NONE, host: ['Quiet Team'] });
  });

  it('picks go first, newest first, and one that is unpressed stays listed', async () => {
    create();
    await flush();
    for (const text of ['bergen', 'bern', 'lisbon']) {
      await search('Cities', text);
      fireEvent.keyDown(field('Cities'), { key: 'Enter' });
    }
    expect(pills('Cities')).toEqual(['+Lisbon', '+Bern', '+Bergen', 'Paris', 'Berlin']);
    fireEvent.click(pill('Cities', 'Bern'));
    expect(pills('Cities')).toEqual(['+Lisbon', 'Bern', '+Bergen', 'Paris', 'Berlin']);
  });

  it('one already picked has a check, and picking it again never removes it', async () => {
    create({ city: ['berlin'] });
    await flush();
    await search('Cities', 'ber');
    expect(screen.getAllByRole('option', { selected: true }).map((o) => o.textContent)).toEqual(['Berlin 2 upcoming']);
    expect(option(/Berlin/).querySelector('svg')).toBeInTheDocument();
    expect(option(/Bergen/).querySelector('svg')).toBeNull();
    fireEvent.click(option(/Berlin/));
    expect(pills('Cities')).toEqual(['+berlin', 'Paris', 'Lisbon']);
    expect(field('Cities')).toHaveValue('');
    expect(screen.queryByText('Berlin added')).toBeNull();
  });

  it('text that is not picked is never saved', async () => {
    create();
    await flush();
    name();
    fireEvent.click(pill('Cities', 'Paris'));
    await search('Cities', 'Atlantis');
    await search('Hosts', 'Bergen');
    await save();
    expect(api.createEventCalendar.mock.calls[0][0].filters).toEqual({ ...NONE, city: ['Paris'] });
  });

  it('"All N hosts" stays while a busy host is not listed, however many were picked by search', async () => {
    api.getEventFacets.mockResolvedValue({ cities: [], hosts: ['P1', 'P2', 'P3'].map((n) => ({ name: n, count: 1 })) });
    create();
    await flush();
    for (const text of ['P1', 'P2', 'P3']) {
      await search('Hosts', text);
      fireEvent.click(option(new RegExp(text)));
    }
    expect(pills('Hosts')).toHaveLength(9);
    fireEvent.click(screen.getByRole('button', { name: 'All 8 hosts' }));
    expect(pills('Hosts')).toHaveLength(11);
    expect(screen.queryByRole('button', { name: /^All \d+ hosts/ })).toBeNull();
  });
});

describe('keys and pointer', () => {
  const scrolled = jest.fn();
  beforeEach(() => {
    scrolled.mockReset();
    Element.prototype.scrollIntoView = function (this: Element, options) {
      scrolled(this.textContent, options);
    } as typeof Element.prototype.scrollIntoView;
  });
  afterEach(() => {
    delete (Element.prototype as Partial<Element>).scrollIntoView;
  });

  it('the first row is lit; Up and Down wrap and scroll to their row; Enter picks it', async () => {
    create();
    await flush();
    await search('Cities', 'ber');
    expect(lit('Cities')).toHaveTextContent('Berlin');
    expect(option(/Berlin/)).toHaveAttribute('data-active');
    fireEvent.keyDown(field('Cities'), { key: 'ArrowUp' });
    expect(lit('Cities')).toHaveTextContent('Bern');
    fireEvent.keyDown(field('Cities'), { key: 'ArrowDown' });
    fireEvent.keyDown(field('Cities'), { key: 'ArrowDown' });
    expect(lit('Cities')).toHaveTextContent('Bergen');
    expect(scrolled.mock.calls.map(([text]) => text.split(' ')[0])).toEqual(['Bern', 'Berlin', 'Bergen']);
    expect(scrolled.mock.calls[0][1]).toEqual({ block: 'nearest', behavior: 'instant' });
    // Lit is not picked: only aria-activedescendant says it.
    expect(option(/Bergen/)).toHaveAttribute('aria-selected', 'false');
    fireEvent.keyDown(field('Cities'), { key: 'Enter' });
    expect(pills('Cities')[0]).toBe('+Bergen');
  });

  it('Enter with no rows neither picks, saves nor submits, and keeps the text', async () => {
    create({ city: ['Paris'] });
    await flush();
    name();
    await search('Cities', 'Atlantis');
    expect(fireEvent.keyDown(field('Cities'), { key: 'Enter' })).toBe(false);
    await flush();
    expect(field('Cities')).toHaveValue('Atlantis');
    expect(pills('Cities')).toEqual(['+Paris', 'Berlin', 'Lisbon']);
    expect(api.createEventCalendar).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('Enter belongs to an input method while it composes', async () => {
    create();
    await flush();
    await search('Cities', 'ber');
    fireEvent.keyDown(field('Cities'), { key: 'Enter', isComposing: true });
    expect(field('Cities')).toHaveValue('ber');
  });

  it.each(['Cities', 'Hosts'] as const)(
    'Escape clears the text of %s first, and only then closes the modal',
    async (which) => {
      create();
      await flush();
      await search(which, 'be');
      fireEvent.keyDown(field(which), { key: 'Escape' });
      expect(field(which)).toHaveValue('');
      expect(onClose).not.toHaveBeenCalled();
      fireEvent.keyDown(field(which), { key: 'Escape' });
      expect(onClose).toHaveBeenCalledTimes(1);
    },
  );

  it('a moving pointer lights a row without scrolling; a row that scrolls under a resting one does not take over', async () => {
    create();
    await flush();
    await search('Cities', 'ber');
    fireEvent.mouseOver(option(/Bern/));
    expect(lit('Cities')).toHaveTextContent('Berlin');
    fireEvent.mouseMove(option(/Bern/));
    expect(lit('Cities')).toHaveTextContent('Bern');
    expect(scrolled).not.toHaveBeenCalled();
    // A press keeps the focus in the field, on a row and on the box around the rows.
    expect(fireEvent.mouseDown(option(/Bern/))).toBe(false);
    expect(field('Cities')).toHaveValue('ber');
  });

  it('a press outside, or focus going elsewhere, clears the text; a phone keyboard\'s "Done" does not', async () => {
    create();
    await flush();
    await search('Cities', 'ber');
    fireEvent.blur(field('Cities'), { relatedTarget: null });
    expect(options()).toHaveLength(3);
    fireEvent.blur(field('Cities'), { relatedTarget: screen.getByRole('button', { name: 'Clear search' }) });
    expect(options()).toHaveLength(3);
    fireEvent.blur(field('Cities'), { relatedTarget: field('Hosts') });
    expect(field('Cities')).toHaveValue('');
    await search('Cities', 'ber');
    fireEvent.mouseDown(screen.getByRole('heading', { name: 'Create a calendar' }));
    expect(field('Cities')).toHaveValue('');
  });

  it('"Clear search" clears the text and keeps the focus in the field', async () => {
    create();
    await flush();
    await search('Cities', 'ber');
    act(() => screen.getByRole('button', { name: 'Clear search' }).focus());
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(field('Cities')).toHaveValue('');
    expect(field('Cities')).toHaveFocus();
  });

  it('a new text starts at the top; the box is no Tab stop, and its rows have no page scroll margin', async () => {
    create();
    await flush();
    await search('Cities', 'be');
    const box = screen.getByRole('listbox').parentElement as HTMLElement;
    let top = 40;
    Object.defineProperty(box, 'scrollTop', { configurable: true, get: () => top, set: (n) => (top = n) });
    fireEvent.mouseMove(option(/Bern/));
    expect(top).toBe(40);
    await search('Cities', 'ber');
    expect(top).toBe(0);
    expect(lit('Cities')).toHaveTextContent('Berlin');
    expect(box).toHaveAttribute('tabindex', '-1');
    expect(option(/Berlin/)).toHaveAttribute('data-exclude-from-url');
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
  });
});

describe('the lookups', () => {
  it('asks the directory once typing pauses, from 2 letters, and ignores an answer for an older text', async () => {
    const [old, latest] = [deferred<HostSuggestion[]>(), deferred<HostSuggestion[]>()];
    directory.mockReturnValueOnce(old.promise).mockReturnValueOnce(latest.promise);
    create();
    await flush();
    await search('Hosts', 'q');
    expect(status('Hosts')).toBe('Type 2 or more letters to search members and teams.');
    await search('Hosts', 'qu', 299);
    await search('Hosts', 'qui', 299);
    expect(directory).not.toHaveBeenCalled();
    await wait(1);
    expect(directory.mock.calls).toEqual([['qui']]);
    await search('Hosts', 'quiet');
    expect(directory.mock.calls).toEqual([['qui'], ['quiet']]);
    await act(async () => old.resolve([{ ...NEVER_HOSTED, uid: 't0', name: 'Quick' }]));
    await flush();
    expect(options()).toEqual([]);
    expect(status('Hosts')).toBe('Searching…');
    await act(async () => latest.resolve([NEVER_HOSTED]));
    await flush();
    expect(options()).toEqual(['Quiet Team Team']);
    // One more letter: the last answer is not for it, in the pause and while its own is on the way.
    directory.mockReturnValueOnce(new Promise(() => {}));
    await search('Hosts', 'quiet t', 0);
    expect(options()).toEqual([]);
    expect(status('Hosts')).toBe('Searching…');
    await wait(300);
    expect(directory).toHaveBeenCalledTimes(3);
    expect(options()).toEqual([]);
    expect(status('Hosts')).toBe('Searching…');
  });

  it('shows the event hosts at once; the directory joins below, a name in both once, the lit row kept', async () => {
    const answer = deferred<HostSuggestion[]>();
    directory.mockReturnValue(answer.promise);
    create();
    await flush();
    await search('Hosts', 'an');
    expect(options()).toEqual(['Annex Labs 3 past events']);
    expect(status('Hosts')).toBe('Searching members and teams…');
    await act(async () =>
      answer.resolve([
        { kind: 'member', uid: 'm5', name: 'Ana', image: null, team: 'Acme' },
        { kind: 'team', uid: 't5', name: 'annex labs', image: null, team: null },
      ]),
    );
    await flush();
    expect(options()).toEqual(['Annex Labs Team · 3 past events', 'Ana Acme']);
    expect(lit('Hosts')).toHaveTextContent('Annex Labs');
    expect(status('Hosts')).toBe('');
  });

  it('while cities load it lists the upcoming ones; a row lit by the keys stays lit when others join above', async () => {
    const answer = deferred<typeof FACETS>();
    api.getEventFacets.mockReturnValue(answer.promise);
    create();
    await flush();
    await search('Cities', 'b');
    expect(options()).toEqual(['Berlin 2 upcoming', 'Lisbon 1 upcoming']);
    expect(status('Cities')).toBe('Searching…');
    fireEvent.keyDown(field('Cities'), { key: 'ArrowDown' });
    await act(async () => answer.resolve(FACETS));
    await flush();
    expect(options()).toEqual(['Berlin 2 upcoming', 'Bergen 2 past events', 'Bern 1 past event', 'Lisbon 1 upcoming']);
    expect(lit('Cities')).toHaveTextContent('Lisbon');
    expect(status('Cities')).toBe('');
  });

  it('says there are no results only when there are none', async () => {
    create();
    await flush();
    await search('Cities', 'Atlantis');
    expect(status('Cities')).toBe('No results for “Atlantis”You can pick any city that has had an event.');
    expect(field('Cities')).toHaveAttribute('aria-expanded', 'false');
    await search('Hosts', 'xyz', 299);
    expect(status('Hosts')).toBe('Searching…');
    await wait(1);
    await flush();
    expect(status('Hosts')).toBe('No results for “xyz”You can pick past hosts, members and teams.');
  });

  it('an older backend (404): the modal works as before, and "Try again" loads past cities', async () => {
    api.getEventFacets.mockRejectedValueOnce(new calendars.CalendarApiError(404, 'Event not found'));
    create();
    await flush();
    expect(pills('Cities')).toEqual(['Paris', 'Berlin', 'Lisbon']);
    await search('Cities', 'ber');
    expect(options()).toEqual(['Berlin 2 upcoming']);
    expect(status('Cities')).toBe('Could not load past cities.');
    const again = screen.getByRole('button', { name: 'Try again' });
    act(() => again.focus());
    fireEvent.click(again);
    await flush();
    expect(field('Cities')).toHaveFocus();
    expect(field('Cities')).toHaveValue('ber');
    expect(api.getEventFacets).toHaveBeenCalledTimes(2);
    expect(options()).toHaveLength(3);
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  });

  it('a failed directory keeps the event hosts, and "Try again" asks only it', async () => {
    directory.mockRejectedValueOnce(new Error('offline')).mockResolvedValue([{ ...NEVER_HOSTED, name: 'Ankr' }]);
    create();
    await flush();
    await search('Hosts', 'an');
    expect(options()).toEqual(['Annex Labs 3 past events']);
    expect(status('Hosts')).toBe('Could not search members and teams.');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await flush();
    expect(options()).toEqual(['Annex Labs 3 past events', 'Ankr Team']);
    expect(api.getEventFacets).toHaveBeenCalledTimes(1);
  });

  it('both failed: one line, and "Try again" asks both', async () => {
    api.getEventFacets.mockRejectedValueOnce(new calendars.CalendarApiError(404, null));
    directory.mockRejectedValueOnce(new Error('offline'));
    create();
    await flush();
    await search('Hosts', 'an');
    expect(status('Hosts')).toBe('Could not load all hosts.');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await flush();
    expect(api.getEventFacets).toHaveBeenCalledTimes(2);
    expect(directory).toHaveBeenCalledTimes(2);
    expect(options()).toEqual(['Annex Labs 3 past events']);
  });
});

describe('20 values', () => {
  const cities = Array.from({ length: 19 }, (_, i) => `City ${i}`);

  it('the 20th pick makes the field read-only with a line, and the other pills wait until one goes', async () => {
    create({ city: cities });
    await flush();
    expect(field('Cities')).not.toHaveAttribute('readonly');
    await search('Cities', 'bern');
    fireEvent.keyDown(field('Cities'), { key: 'Enter' });
    const line = screen.getByText('A calendar can have up to 20 cities. Remove one to add another.');
    expect(line).toHaveAttribute('role', 'status');
    expect(field('Cities')).toHaveAttribute('readonly');
    expect(field('Cities')).toHaveAccessibleDescription(line.textContent as string);
    expect(field('Cities')).toHaveFocus();
    // The hosts have their own 20.
    expect(field('Hosts')).not.toHaveAttribute('readonly');

    expect(pill('Cities', 'Paris')).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(pill('Cities', 'Paris'));
    expect(pill('Cities', 'Paris')).toHaveAttribute('aria-pressed', 'false');
    expect(pill('Cities', 'City 0')).not.toHaveAttribute('aria-disabled');
    fireEvent.click(pill('Cities', 'City 0'));
    expect(screen.queryByText(/^A calendar can have up to/)).toBeNull();
    expect(field('Cities')).not.toHaveAttribute('readonly');
    fireEvent.click(pill('Cities', 'Paris'));
    expect(pill('Cities', 'Paris')).toHaveAttribute('aria-pressed', 'true');
  });

  it('says hosts for hosts', async () => {
    create({ host: Array.from({ length: 20 }, (_, i) => `Host ${i}`) });
    await flush();
    expect(screen.getByText('A calendar can have up to 20 hosts. Remove one to add another.')).toBeInTheDocument();
    expect(field('Cities')).not.toHaveAttribute('readonly');
  });
});

describe('footer and edit', () => {
  it.each([
    [{}, 'Pick at least one filter'],
    [{ city: ['Bergen'] }, 'No upcoming events match yet'],
    [{ city: ['Lisbon'] }, '1 upcoming event matches'],
    [{ city: ['Berlin'] }, '2 upcoming events match'],
  ])('with %j: %s', (filters, copy) => {
    create(filters);
    expect(footer().textContent).toBe(copy);
  });

  it("keeps the calendar's saved values listed once unpicked, behind the search picks", async () => {
    open({ mode: 'edit', calendar: calendar({ city: ['Oslo'], host: ['Old Host'] }) });
    await flush();
    expect(pills('Hosts')).toEqual(['+Old Host', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6']);
    fireEvent.click(pill('Cities', 'Oslo'));
    fireEvent.click(pill('Hosts', 'Old Host'));
    await search('Cities', 'bern');
    fireEvent.click(option(/Bern/));
    expect(pills('Cities')).toEqual(['+Bern', 'Oslo', 'Paris', 'Berlin', 'Lisbon']);
    expect(pills('Hosts')[0]).toBe('Old Host');
    await save('Save changes');
    expect(api.updateEventCalendar).toHaveBeenCalledWith('c1', { filters: { ...NONE, city: ['Bern'] } });
  });
});

describe('the dropdown near the edge of the modal', () => {
  const rect = (top: number, bottom: number) => ({ top, bottom }) as DOMRect;
  let height = 240;
  let resized: () => void = () => {};

  /** The modal shows 100..700; the hosts' group starts at 500, its field is 526..566 and the dropdown starts at 570. */
  async function openHosts() {
    create();
    await flush();
    const box = field('Hosts').closest('[role="group"] > div') as HTMLElement;
    const scroller = field('Hosts').closest('[role="group"]')?.parentElement as HTMLElement;
    const popup = document.getElementById(field('Hosts').getAttribute('aria-controls') as string)
      ?.parentElement as HTMLElement;
    scroller.getBoundingClientRect = () => rect(100, 700);
    scroller.scrollBy = jest.fn();
    (box.parentElement as HTMLElement).getBoundingClientRect = () => rect(500, 800);
    box.getBoundingClientRect = () => rect(526, 566);
    Object.defineProperty(box, 'offsetHeight', { value: 40 });
    Object.defineProperty(popup, 'offsetTop', { value: 44 });
    Object.defineProperty(popup, 'offsetHeight', { get: () => height });
    await search('Hosts', 'h');
    return scroller.scrollBy as jest.Mock;
  }

  beforeEach(() => {
    height = 240;
    (window as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
      constructor(callback: () => void) {
        resized = callback;
      }
      observe() {}
      disconnect() {}
    };
  });
  afterEach(() => {
    delete (window as Partial<typeof window>).ResizeObserver;
    delete (window as { visualViewport?: unknown }).visualViewport;
  });

  it('scrolls the modal until all of it shows, and again only when it grows', async () => {
    const scrollBy = await openHosts();
    // 570 + 240 + 8 - 700
    expect(scrollBy.mock.calls).toEqual([[{ top: 118, behavior: 'instant' }]]);
    // Fewer rows, still under the edge here: the modal stays where it is.
    height = 200;
    resized();
    expect(scrollBy).toHaveBeenCalledTimes(1);
    height = 220;
    resized();
    expect(scrollBy.mock.calls[1]).toEqual([{ top: 98, behavior: 'instant' }]);
  });

  it('leaves the modal alone when it all shows', async () => {
    height = 100;
    expect(await openHosts()).not.toHaveBeenCalled();
  });

  it('counts the phone keyboard, but never scrolls the group past the top', async () => {
    const viewport = Object.assign(new EventTarget(), { offsetTop: 0, height: 900 });
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    const scrollBy = await openHosts();
    expect(scrollBy.mock.calls).toEqual([[{ top: 118, behavior: 'instant' }]]);
    viewport.height = 380;
    viewport.dispatchEvent(new Event('resize'));
    // 818 - 380 would hide the label: 500 - 8 - 100.
    expect(scrollBy.mock.calls[1]).toEqual([{ top: 392, behavior: 'instant' }]);
  });
});
