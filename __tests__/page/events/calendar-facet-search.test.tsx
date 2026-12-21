import React from 'react';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';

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

  it('a suggestion with spaces around its name is saved trimmed, as All Events matches it', async () => {
    directory.mockResolvedValue([{ ...NEVER_HOSTED, name: ' Quiet Team ' }]);
    create();
    await flush();
    name();
    await search('Hosts', 'quiet');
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

  it('Safari confirms a composed word with Enter as keyCode 229 and isComposing false: it picks nothing', async () => {
    create();
    await flush();
    await search('Cities', 'ber');
    fireEvent.keyDown(field('Cities'), { key: 'Enter', keyCode: 229, isComposing: false });
    expect(field('Cities')).toHaveValue('ber');
    expect(pills('Cities')).toEqual(['Paris', 'Berlin', 'Lisbon']);
  });

  it('Escape with only spaces in the field clears them first, and only then closes the modal', async () => {
    create();
    await flush();
    act(() => field('Cities').focus());
    fireEvent.change(field('Cities'), { target: { value: '   ' } });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(field('Cities')).toHaveValue('');
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Escape from "Clear search" leaves the focus in the field, not on the page', async () => {
    create();
    await flush();
    await search('Cities', 'ber');
    act(() => screen.getByRole('button', { name: 'Clear search' }).focus());
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(field('Cities')).toHaveValue('');
    expect(field('Cities')).toHaveFocus();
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

  it('a press outside moves the focus from "Clear search" to the field without scrolling the page', async () => {
    create();
    await flush();
    await search('Cities', 'ber');
    act(() => screen.getByRole('button', { name: 'Clear search' }).focus());
    const focus = jest.spyOn(field('Cities'), 'focus');
    fireEvent.mouseDown(screen.getByRole('heading', { name: 'Create a calendar' }));
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(field('Cities')).toHaveValue('');
    expect(field('Cities')).toHaveFocus();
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

  it('only while a lookup has failed, "Try again" sticks to the bottom of a list that scrolls clear of it', async () => {
    directory.mockRejectedValueOnce(new Error('offline')).mockResolvedValue([]);
    create();
    await flush();
    await search('Hosts', 'an');
    const retryBlock = screen.getByRole('button', { name: 'Try again' }).parentElement as HTMLElement;
    const popup = retryBlock.parentElement as HTMLElement;
    expect(retryBlock.className).toContain('statusFailed');
    expect(popup.className).toContain('listFailed');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await flush();
    expect(retryBlock.className).not.toContain('statusFailed');
    expect(popup.className).not.toContain('listFailed');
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

  it.each([
    [20, 'Remove one to add another.'],
    [21, 'Remove 2 to add another.'],
    [22, 'Remove 3 to add another.'],
  ])('a calendar that opens with %i values says how many to remove', async (total, line) => {
    create({ city: Array.from({ length: total }, (_, i) => `City ${i}`) });
    await flush();
    expect(screen.getByText(`A calendar can have up to 20 cities. ${line}`)).toBeInTheDocument();
  });

  it('counts a value once however it is spelled: 19 and a repeat leave room, 22 with 2 repeats say one', async () => {
    create({ city: [...cities, 'CITY 0'] });
    await flush();
    expect(field('Cities')).not.toHaveAttribute('readonly');
    expect(screen.queryByText(/^A calendar can have up to/)).toBeNull();
    expect(pill('Cities', 'Paris')).not.toHaveAttribute('aria-disabled');
    cleanup();
    create({ city: [...cities, 'City 19', 'city 5', 'CITY 6'] });
    await flush();
    expect(screen.getByText('A calendar can have up to 20 cities. Remove one to add another.')).toBeInTheDocument();
    expect(pill('Cities', 'Paris')).toHaveAttribute('aria-disabled', 'true');
  });

  it('blocks the pills of cities and hosts only: topics and focus areas stay free at any count', async () => {
    create({
      city: Array.from({ length: 20 }, (_, i) => `City ${i}`),
      topic: Array.from({ length: 21 }, (_, i) => `topic${i}`),
    });
    await flush();
    fireEvent.click(screen.getByRole('button', { name: '#topic0' }));
    // 20 topics are on, and the 21st is not blocked.
    expect(screen.getByRole('button', { name: '#topic0' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: '#topic0' })).not.toHaveAttribute('aria-disabled');
    fireEvent.click(screen.getByRole('button', { name: '#topic0' }));
    expect(screen.getByRole('button', { name: '#topic0' })).toHaveAttribute('aria-pressed', 'true');
    const focus = within(screen.getByRole('group', { name: 'Focus areas' })).getAllByRole('button')[0];
    expect(focus).not.toHaveAttribute('aria-disabled');
    fireEvent.click(focus);
    expect(focus).toHaveAttribute('aria-pressed', 'true');
    // The cities have theirs.
    expect(pill('Cities', 'Paris')).toHaveAttribute('aria-disabled', 'true');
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
  it("adds the visual viewport's offsetTop to where the visible part ends", async () => {
    const viewport = Object.assign(new EventTarget(), { offsetTop: 0, height: 900 });
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    const scrollBy = await openHosts();
    viewport.height = 500;
    viewport.offsetTop = 60;
    viewport.dispatchEvent(new Event('resize'));
    // 818 - (60 + 500): the keyboard's top, with the page scrolled 60px under the viewport.
    expect(scrollBy.mock.calls[1]).toEqual([{ top: 258, behavior: 'instant' }]);
  });

  it('removes its resize listener and disconnects its observer when the dropdown closes, and on unmount', async () => {
    const viewport = Object.assign(new EventTarget(), { offsetTop: 0, height: 900 });
    const add = jest.spyOn(viewport, 'addEventListener');
    const remove = jest.spyOn(viewport, 'removeEventListener');
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    const disconnect = jest.fn();
    (window as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
      observe() {}
      disconnect = disconnect;
    };
    await openHosts();
    expect(add.mock.calls.map(([type]) => type)).toEqual(['resize']);
    expect(remove).not.toHaveBeenCalled();
    fireEvent.change(field('Hosts'), { target: { value: '' } });
    expect(remove.mock.calls).toEqual([['resize', add.mock.calls[0][1]]]);
    expect(disconnect).toHaveBeenCalledTimes(1);

    await search('Hosts', 'h');
    expect(add).toHaveBeenCalledTimes(2);
    cleanup();
    expect(remove).toHaveBeenCalledTimes(2);
    expect(disconnect).toHaveBeenCalledTimes(2);
  });
});

describe('a press on the backdrop', () => {
  const backdrop = () => document.querySelector('[data-modal]') as HTMLElement;
  /** A real press: down, up, click. */
  const press = (target: HTMLElement) => {
    fireEvent.mouseDown(target);
    fireEvent.mouseUp(target);
    fireEvent.click(target);
  };

  it('with text in a search only clears it; the next press closes the modal', async () => {
    create();
    await flush();
    await search('Cities', 'ber');
    press(backdrop());
    expect(field('Cities')).toHaveValue('');
    expect(onClose).not.toHaveBeenCalled();
    press(backdrop());
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('with no text closes at once', async () => {
    create();
    await flush();
    press(backdrop());
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('with only spaces in a search clears them and keeps the modal, too', async () => {
    create();
    await flush();
    act(() => field('Hosts').focus());
    fireEvent.change(field('Hosts'), { target: { value: '  ' } });
    press(backdrop());
    expect(field('Hosts')).toHaveValue('');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('holds back one close only: a click on the backdrop after it closes at once', async () => {
    create();
    await flush();
    await search('Cities', 'ber');
    press(backdrop());
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(backdrop());
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('is not remembered after a press on a pill: Escape closes the modal', async () => {
    create();
    await flush();
    await search('Cities', 'ber');
    fireEvent.mouseDown(pill('Cities', 'Paris'));
    expect(field('Cities')).toHaveValue('');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each(['Close', 'Cancel'])('does not hold back "%s", which closes at once with text open', async (label) => {
    create();
    await flush();
    await search('Cities', 'ber');
    press(screen.getByRole('button', { name: label }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('puts its listeners away when the modal goes', async () => {
    const doc = jest.spyOn(document, 'removeEventListener');
    const win = jest.spyOn(window, 'removeEventListener');
    const view = create();
    await flush();
    doc.mockClear();
    win.mockClear();
    view.unmount();
    expect(doc.mock.calls.map(([type, , capture]) => `${type}${capture ? ' (capture)' : ''}`)).toEqual(
      expect.arrayContaining(['mousedown (capture)', 'click']),
    );
    expect(win.mock.calls.map(([type, , capture]) => `${type}${capture ? ' (capture)' : ''}`)).toContain(
      'keydown (capture)',
    );
    doc.mockRestore();
    win.mockRestore();
  });
});

describe('room for the phone keyboard', () => {
  const content = () => screen.getByTestId('calendar-modal').querySelector('[class*="content"]') as HTMLElement;

  it('is added at the first focus in a search and stays until the modal closes', async () => {
    create();
    await flush();
    expect(content().className).not.toContain('searched');
    act(() => screen.getByLabelText(/^Name/).focus());
    expect(content().className).not.toContain('searched');
    await search('Hosts', 'h');
    expect(content().className).toContain('searched');
    fireEvent.change(field('Hosts'), { target: { value: '' } });
    act(() => pill('Hosts', 'H1').focus());
    fireEvent.click(pill('Hosts', 'H2'));
    expect(content().className).toContain('searched');
  });
});

describe('a double tap on a row', () => {
  const tap = (el: Element, at = { x: 100, y: 200 }, detail = 1) =>
    fireEvent.click(el, { detail, clientX: at.x, clientY: at.y });
  /** Picks New York with a tap, and leaves the list closed under the finger. */
  async function pickNewYork() {
    create();
    await flush();
    await search('Cities', 'new y');
    tap(option(/New York/));
  }

  it('does not press the pill that lies under the row at the same spot', async () => {
    await pickNewYork();
    expect(pills('Cities')).toEqual(['+New York', 'Paris', 'Berlin', 'Lisbon']);
    tap(pill('Cities', 'Lisbon'));
    expect(pills('Cities')).toEqual(['+New York', 'Paris', 'Berlin', 'Lisbon']);
    tap(pill('Cities', 'New York'));
    expect(pills('Cities')).toEqual(['+New York', 'Paris', 'Berlin', 'Lisbon']);
  });

  it('guards the whole modal: the "Who can see it" option under the list too', async () => {
    await pickNewYork();
    // A finger lands on the label's text; the click on the label is what is ignored, so it never reaches the radio.
    tap(screen.getByText('Anyone with the link'));
    expect(screen.getByRole('radio', { name: /Private/ })).toBeChecked();
    await wait(500);
    tap(screen.getByText('Anyone with the link'));
    expect(screen.getByRole('radio', { name: /Anyone with the link/ })).toBeChecked();
  });

  it('a second tap straight on the "Anyone with the link" input still saves Private', async () => {
    await pickNewYork();
    name('NYC');
    tap(screen.getByRole('radio', { name: /Anyone with the link/ }));
    // jsdom leaves no radio checked after a cancelled click (a browser restores Private), so read the state: saved.
    await save();
    expect(api.createEventCalendar.mock.calls[0][0]).toMatchObject({ visibility: 'PRIVATE' });
  });

  it('works again at the same spot after 500 ms', async () => {
    await pickNewYork();
    await wait(500);
    tap(pill('Cities', 'Lisbon'));
    expect(pills('Cities')).toEqual(['+New York', 'Paris', 'Berlin', '+Lisbon']);
  });

  it('guards for 500 ms from the pick, not from the ignored click', async () => {
    await pickNewYork();
    await wait(300);
    tap(pill('Cities', 'Lisbon'));
    expect(pills('Cities')).not.toContain('+Lisbon');
    await wait(200);
    tap(pill('Cities', 'Lisbon'));
    expect(pills('Cities')).toContain('+Lisbon');
  });

  it('lets a quick tap 60 px away land', async () => {
    await pickNewYork();
    tap(pill('Cities', 'Lisbon'), { x: 100, y: 260 });
    expect(pills('Cities')).toContain('+Lisbon');
  });

  it('never meets or sets the guard with a click of detail 0 (a key or a script)', async () => {
    await pickNewYork();
    tap(pill('Cities', 'Lisbon'), { x: 100, y: 200 }, 0);
    expect(pills('Cities')).toContain('+Lisbon');
  });

  it('is not set by a pick with detail 0', async () => {
    create();
    await flush();
    await search('Cities', 'new y');
    tap(option(/New York/), { x: 100, y: 200 }, 0);
    tap(pill('Cities', 'Lisbon'));
    expect(pills('Cities')).toContain('+Lisbon');
  });

  it('is not set by an Enter pick', async () => {
    create();
    await flush();
    await search('Cities', 'new y');
    fireEvent.keyDown(field('Cities'), { key: 'Enter' });
    expect(pills('Cities')[0]).toBe('+New York');
    tap(pill('Cities', 'Lisbon'));
    expect(pills('Cities')).toContain('+Lisbon');
  });
});
