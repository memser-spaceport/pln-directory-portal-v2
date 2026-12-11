import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';

import { LocationPills } from '@/components/page/events/all-events/LocationPills/LocationPills';
import { nextCollapsed } from '@/components/page/events/all-events/useStickyHead/useStickyHead';
import { countAppliedFilters } from '@/services/events/all-events.filters';

/* LAB-3576: the parts of the All Events sticky head that live outside the page. */

const CITIES = ['Lisbon', 'Berlin', 'Dubai', 'Paris', 'Tokyo', 'Denver', 'Austin', 'Seoul'].map((value, i) => ({
  value,
  count: 9 - i,
}));

const group = () => screen.getByRole('group', { name: 'Location' });
const labels = () =>
  within(group())
    .getAllByRole('button')
    .map((b) => b.textContent);

describe('the location pills', () => {
  it('show "All locations", the first six cities with their counts, and "+N cities"', () => {
    render(<LocationPills options={CITIES} selected={[]} onChange={jest.fn()} />);
    expect(labels()).toEqual([
      'All locations',
      'Lisbon 9',
      'Berlin 8',
      'Dubai 7',
      'Paris 6',
      'Tokyo 5',
      'Denver 4',
      '+2 cities',
    ]);
    expect(within(group()).getByRole('button', { name: 'All locations' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('"+N cities" shows the rest in place', () => {
    render(<LocationPills options={CITIES} selected={[]} onChange={jest.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '+2 cities' }));
    expect(labels().slice(-2)).toEqual(['Austin 3', 'Seoul 2']);
    expect(screen.queryByRole('button', { name: /^\+/ })).toBeNull();
  });

  it('says "+1 city" for one', () => {
    render(<LocationPills options={CITIES.slice(0, 7)} selected={[]} onChange={jest.fn()} />);
    expect(screen.getByRole('button', { name: '+1 city' })).toBeInTheDocument();
  });

  it('never hides a picked city behind "+N", and keeps a picked city no event has, at 0', () => {
    render(<LocationPills options={CITIES} selected={['seoul', 'Reykjavik']} onChange={jest.fn()} />);
    expect(labels()).toEqual([
      'All locations',
      'Lisbon 9',
      'Berlin 8',
      'Dubai 7',
      'Paris 6',
      'Tokyo 5',
      'Denver 4',
      'Seoul 2',
      'Reykjavik 0',
      '+1 city',
    ]);
    expect(within(group()).getByRole('button', { name: /^Seoul/ })).toHaveAttribute('aria-pressed', 'true');
    expect(within(group()).getByRole('button', { name: 'All locations' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('add and remove cities, and "All locations" clears them', () => {
    const onChange = jest.fn();
    const { rerender } = render(<LocationPills options={CITIES} selected={[]} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: /^Berlin/ }));
    expect(onChange).toHaveBeenLastCalledWith(['Berlin']);
    // "All locations" while none is picked does nothing.
    fireEvent.click(screen.getByRole('button', { name: 'All locations' }));
    expect(onChange).toHaveBeenCalledTimes(1);

    rerender(<LocationPills options={CITIES} selected={['Berlin']} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: /^Dubai/ }));
    expect(onChange).toHaveBeenLastCalledWith(['Berlin', 'Dubai']);
    fireEvent.click(screen.getByRole('button', { name: /^Berlin/ }));
    expect(onChange).toHaveBeenLastCalledWith([]);
    fireEvent.click(screen.getByRole('button', { name: 'All locations' }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });
});

describe('the sticky head below 1024px (nextCollapsed)', () => {
  it('collapses to the Filters bar on a scroll down of more than 4px', () => {
    expect(nextCollapsed(false, 100, 105, false)).toBe(true);
    expect(nextCollapsed(false, 100, 104, false)).toBe(false);
  });

  it('brings the pill rows back on a scroll up of more than 4px, or near the top', () => {
    expect(nextCollapsed(true, 200, 195, false)).toBe(false);
    expect(nextCollapsed(true, 200, 196, false)).toBe(true);
    expect(nextCollapsed(true, 41, 39, false)).toBe(false);
  });

  it('never collapses from 1024px', () => {
    expect(nextCollapsed(true, 100, 500, true)).toBe(false);
  });
});

describe('"More filters" count', () => {
  it('leaves out Focus area and City, which the pill rows show', () => {
    const params = new URLSearchParams('focus=FA3|FA4&city=Paris|Lisbon&mode=Hybrid&going=true&search=dao');
    expect(countAppliedFilters(params)).toBe(7);
    expect(countAppliedFilters(params, { quick: false })).toBe(3);
  });
});
