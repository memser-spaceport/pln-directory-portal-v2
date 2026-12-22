import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';

import { LocationPicker } from '@/components/page/events/all-events/LocationPicker/LocationPicker';

/*
 * LAB-3750: the filter row's location picker. "Anywhere" and the cities with events, a search by part of a city's name,
 * several ticked at once, and the keyboard from the search field.
 */

const CITIES = [
  { value: 'Lisbon', count: 5 },
  { value: 'Berlin', count: 4 },
  { value: 'São Paulo', count: 2 },
  { value: 'New York', count: 1 },
];

const onChange = jest.fn();
function Page({ start = [], total = 20 }: { start?: string[]; total?: number | null }) {
  const [selected, setSelected] = useState(start);
  return (
    <LocationPicker
      options={total === null ? [] : CITIES}
      total={total}
      onOpenChange={() => undefined}
      selected={selected}
      onChange={(next) => {
        onChange(next);
        setSelected(next);
      }}
    />
  );
}

const trigger = () => screen.getByRole('button', { name: /^Location:/ });
const field = () => screen.getByRole('combobox', { name: 'Search by your city' });
const type = (value: string) => fireEvent.change(field(), { target: { value } });
const key = (name: string) => fireEvent.keyDown(field(), { key: name });
const rows = () => screen.getAllByRole('option').map((row) => row.textContent);
const ticked = () => screen.getAllByRole('option', { selected: true }).map((row) => row.textContent);
const option = (name: RegExp) => screen.getByRole('option', { name });
const lit = () => {
  const id = field().getAttribute('aria-activedescendant');
  return id ? document.getElementById(id)?.textContent : null;
};
const openMenu = (start?: string[]) => {
  render(<Page start={start} />);
  fireEvent.click(trigger());
};

const scrollIntoView = jest.fn();
const realScrollIntoView = Element.prototype.scrollIntoView;
beforeEach(() => {
  onChange.mockClear();
  scrollIntoView.mockClear();
  Element.prototype.scrollIntoView = scrollIntoView;
});
afterEach(() => {
  Element.prototype.scrollIntoView = realScrollIntoView;
});

describe('the pill', () => {
  it.each([
    [[], 'Anywhere', 'Location: anywhere'],
    [['Lisbon'], 'Lisbon', 'Location: Lisbon'],
    [['Lisbon', 'Berlin', 'New York'], 'Lisbon +2', 'Location: Lisbon, Berlin, New York'],
    // A link can carry any case: the list's own spelling shows.
    [['lisbon'], 'Lisbon', 'Location: Lisbon'],
  ])('with %j picked reads "%s"', (start, text, name) => {
    render(<Page start={start} />);
    expect(trigger().textContent).toBe(text);
    expect(trigger()).toHaveAccessibleName(name);
    expect(trigger().classList.contains('picked')).toBe(start.length > 0);
  });
});

it('a very long city is cut in the pill, not in its title and accessible name', () => {
  const long = 'Llanfairpwllgwyngyll'.repeat(5);
  render(<Page start={[long, 'Berlin']} />);
  // `.city` has the ellipsis; the "+1" is outside it, so it always shows.
  expect(trigger().querySelector('.city')?.textContent).toBe(long);
  expect(trigger().textContent).toBe(`${long} +1`);
  expect(trigger()).toHaveAttribute('title', `${long}, Berlin`);
  expect(trigger()).toHaveAccessibleName(`Location: ${long}, Berlin`);
});

describe('the cities', () => {
  it('lists "Anywhere" with every event, then the cities in the order given', () => {
    openMenu();
    expect(rows()).toEqual(['Anywhere 20', 'Lisbon 5', 'Berlin 4', 'São Paulo 2', 'New York 1']);
    expect(ticked()).toEqual(['Anywhere 20']);
  });

  it('ticks several and stays open; a second press unticks', () => {
    openMenu();
    fireEvent.click(option(/^Berlin/));
    fireEvent.click(option(/^Lisbon/));
    expect(onChange).toHaveBeenLastCalledWith(['Berlin', 'Lisbon']);
    expect(ticked()).toEqual(['Lisbon 5', 'Berlin 4']);
    fireEvent.click(option(/^Berlin/));
    expect(onChange).toHaveBeenLastCalledWith(['Lisbon']);
    expect(field()).toBeInTheDocument();
  });

  it('"Anywhere" clears them and closes; with none picked it only closes', () => {
    openMenu(['Berlin', 'Lisbon']);
    fireEvent.click(option(/^Anywhere/));
    expect(onChange).toHaveBeenCalledWith([]);
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.click(trigger());
    fireEvent.click(option(/^Anywhere/));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('keeps a picked city with no event in this tab as a ticked row at 0, which unticks', () => {
    openMenu(['Reykjavik', 'LISBON']);
    expect(rows()).toEqual(['Anywhere 20', 'Lisbon 5', 'Berlin 4', 'São Paulo 2', 'New York 1', 'Reykjavik 0']);
    expect(ticked()).toEqual(['Lisbon 5', 'Reykjavik 0']);
    fireEvent.click(option(/^Reykjavik/));
    expect(onChange).toHaveBeenLastCalledWith(['LISBON']);
    fireEvent.click(option(/^Lisbon/));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });
});

describe('"Search by your city"', () => {
  it.each([
    ['ber', ['Berlin 4']],
    ['  LIN ', ['Berlin 4']],
    ['york', ['New York 1']],
    ['sao', ['São Paulo 2']],
    ['são', ['São Paulo 2']],
    ['n', ['Lisbon 5', 'Berlin 4', 'New York 1']],
  ])('%j finds %j, under "Anywhere"', (text, found) => {
    openMenu();
    type(text);
    expect(rows()).toEqual(['Anywhere 20', ...found]);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('says there are no events in a city it does not know, and keeps "Anywhere"', () => {
    openMenu();
    type(' Atlantis ');
    expect(rows()).toEqual(['Anywhere 20']);
    expect(screen.getByRole('status').textContent).toBe('No events in Atlantis yet');
    // The text is no filter.
    expect(onChange).not.toHaveBeenCalled();
  });

  it('opens each new text at the top of the list', () => {
    openMenu();
    const list = screen.getByRole('listbox');
    list.scrollTop = 90;
    type('n');
    expect(list.scrollTop).toBe(0);
  });

  it('keeps the text after a tick, empties with its ✕ and starts empty the next time', () => {
    openMenu();
    type('ber');
    fireEvent.click(option(/^Berlin/));
    expect(field()).toHaveValue('ber');
    fireEvent.click(screen.getByRole('button', { name: 'Clear city search' }));
    expect(field()).toHaveValue('');
    expect(field()).toHaveFocus();
    expect(rows()).toHaveLength(5);
    type('york');
    fireEvent.click(trigger());
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.click(trigger());
    expect(field()).toHaveValue('');
  });
});

describe('before the events are in', () => {
  it('shows no count and does not say there are no events', () => {
    render(<Page start={['Lisbon']} total={null} />);
    fireEvent.click(trigger());
    expect(rows().map((row) => row?.trim())).toEqual(['Anywhere', 'Lisbon']);
    type('Berlin');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});

describe('the keyboard', () => {
  it('shows which row it is on, ticked or not: a tick alone lights nothing', () => {
    openMenu(['Lisbon']);
    const litRows = () => screen.getAllByRole('option').filter((row) => row.classList.contains('optionLit'));
    expect(litRows()).toEqual([]);
    // The shared menu's grey ground for a picked row is the lit row's.
    expect(option(/^Lisbon/)).not.toHaveClass('optionActive');
    key('ArrowDown');
    key('ArrowDown');
    expect(litRows()).toEqual([option(/^Lisbon/)]);
    expect(option(/^Lisbon/)).toHaveAttribute('aria-selected', 'true');
    key('ArrowDown');
    expect(litRows()).toEqual([option(/^Berlin/)]);
  });

  it('Escape in the field closes the menu', () => {
    openMenu();
    type('ber');
    key('Escape');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('Down and Up walk the rows and round, keep the focus in the field and the row in view; Enter ticks', () => {
    openMenu();
    field().focus();
    // Nothing is lit until a key: Enter presses nothing.
    key('Enter');
    expect(onChange).not.toHaveBeenCalled();
    key('ArrowDown');
    expect(lit()).toBe('Anywhere 20');
    key('ArrowDown');
    expect(lit()).toBe('Lisbon 5');
    expect(scrollIntoView.mock.contexts.at(-1)).toBe(option(/^Lisbon/));
    expect(field()).toHaveFocus();
    key('Enter');
    expect(onChange).toHaveBeenLastCalledWith(['Lisbon']);
    expect(lit()).toBe('Lisbon 5');
    key('ArrowUp');
    key('ArrowUp');
    expect(lit()).toBe('New York 1');
    key('ArrowDown');
    expect(lit()).toBe('Anywhere 20');
  });

  it('with a text, Down goes to the first match, so Enter picks the typed city; a new text unlights it', () => {
    openMenu();
    type('ber');
    key('ArrowDown');
    expect(lit()).toBe('Berlin 4');
    key('Enter');
    expect(onChange).toHaveBeenLastCalledWith(['Berlin']);
    type('be');
    expect(lit()).toBeNull();
    type('zzz');
    key('ArrowDown');
    expect(lit()).toBe('Anywhere 20');
  });

  it('leaves the keys of an input method alone', () => {
    openMenu();
    fireEvent.keyDown(field(), { key: 'ArrowDown', isComposing: true });
    expect(lit()).toBeNull();
  });

  it('a hover lights a row without taking the focus or scrolling; a press keeps the focus too', () => {
    openMenu();
    field().focus();
    fireEvent.mouseMove(option(/^Berlin/));
    expect(lit()).toBe('Berlin 4');
    expect(scrollIntoView).not.toHaveBeenCalled();
    // `false`: the default, a blur of the field, was prevented.
    expect(fireEvent.mouseDown(option(/^Berlin/))).toBe(false);
    expect(field()).toHaveFocus();
    fireEvent.mouseLeave(screen.getByRole('listbox'));
    expect(lit()).toBeNull();
  });
});
