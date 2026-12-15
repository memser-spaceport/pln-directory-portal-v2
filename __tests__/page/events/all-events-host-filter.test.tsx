import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';

import { GenericCheckboxList } from '@/components/common/filters/GenericCheckboxList';
import { AllEventsFilterRail } from '@/components/page/events/all-events/AllEventsFilters';
import { useAllEventsFilterStore } from '@/services/events/all-events-filters.store';
import { allEventsItem as item, namedHosts } from '@/services/events/all-events.fixtures';
import { createFilterGetter } from '@/services/teams/utils/createFilterGetter';

/* LAB-3552: on Past the Host list starts at 5 with "Show all", as Live & upcoming lists do when they are long. */

const HOSTS = Array.from({ length: 12 }, (_, i) => `Host ${String(i + 1).padStart(2, '0')}`);
/** One event per host, and every event shares 12 topics, so Topic is a long list too. */
const TOPICS = Array.from({ length: 12 }, (_, i) => `Topic ${String(i + 1).padStart(2, '0')}`);
const events = () =>
  HOSTS.map((host, i) => item({ uid: `e${i}`, name: `Event ${i}`, hosts: namedHosts(host), tags: TOPICS }));

const section = (title: string) =>
  Array.from(document.querySelectorAll('div')).find(
    (el) => el.firstElementChild?.textContent?.trim() === title && el.querySelector('input[type="checkbox"]'),
  ) as HTMLElement;
const boxes = (title: string) => within(section(title)).getAllByRole('checkbox');
const toggle = (title: string) => within(section(title)).queryByRole('button', { name: /^Show (all|less)/ });

const renderRail = (past: boolean) =>
  render(<AllEventsFilterRail events={events()} goingCount={null} past={past} onClear={() => undefined} />);

beforeEach(() => {
  useAllEventsFilterStore.setState({ params: new URLSearchParams(), _clearImmediate: false });
});

describe('the Host filter on Past (LAB-3552)', () => {
  it('starts at 5 hosts with "Show all (12)", and "Show less" goes back to 5', () => {
    renderRail(true);
    expect(boxes('Host')).toHaveLength(5);
    expect(toggle('Host')).toHaveTextContent('Show all (12)');

    fireEvent.click(toggle('Host') as HTMLElement);
    expect(boxes('Host')).toHaveLength(12);
    expect(toggle('Host')).toHaveTextContent('Show less');

    fireEvent.click(toggle('Host') as HTMLElement);
    expect(boxes('Host')).toHaveLength(5);
    expect(toggle('Host')).toHaveTextContent('Show all (12)');
  });

  it('keeps a picked host ticked and listed when it collapses', () => {
    renderRail(true);
    fireEvent.click(toggle('Host') as HTMLElement);
    fireEvent.click(within(section('Host')).getByRole('checkbox', { name: /Host 11/ }));
    expect(useAllEventsFilterStore.getState().params.get('host')).toBe('Host 11');

    fireEvent.click(toggle('Host') as HTMLElement);
    expect(boxes('Host')).toHaveLength(5);
    expect(within(section('Host')).getByRole('checkbox', { name: /Host 11/ })).toBeChecked();
    expect(useAllEventsFilterStore.getState().params.get('host')).toBe('Host 11');
  });

  it('leaves Topic on Past, and Host and Topic on Live & upcoming, as they were: every value and "Show less"', () => {
    const { unmount } = renderRail(true);
    expect(boxes('Topic')).toHaveLength(12);
    expect(toggle('Topic')).toHaveTextContent('Show less');
    unmount();

    renderRail(false);
    expect(boxes('Host')).toHaveLength(12);
    expect(toggle('Host')).toHaveTextContent('Show less');
    expect(boxes('Topic')).toHaveLength(12);
    expect(toggle('Topic')).toHaveTextContent('Show less');
  });

  it('starts the Host list again on a tab switch and keeps the picked hosts', () => {
    act(() => useAllEventsFilterStore.getState().setParam('host', 'Host 12'));
    const { rerender } = renderRail(false);
    const rail = (past: boolean) => (
      <AllEventsFilterRail events={events()} goingCount={null} past={past} onClear={() => undefined} />
    );
    expect(boxes('Host')).toHaveLength(12);

    rerender(rail(true));
    expect(boxes('Host')).toHaveLength(5);
    expect(toggle('Host')).toHaveTextContent('Show all (12)');
    expect(within(section('Host')).getByRole('checkbox', { name: /Host 12/ })).toBeChecked();

    rerender(rail(false));
    expect(boxes('Host')).toHaveLength(12);
    expect(toggle('Host')).toHaveTextContent('Show less');
    expect(within(section('Host')).getByRole('checkbox', { name: /Host 12/ })).toBeChecked();
    expect(useAllEventsFilterStore.getState().params.get('host')).toBe('Host 12');
  });
});

describe('GenericCheckboxList defaultExpanded (LAB-3552)', () => {
  const options = Array.from({ length: 8 }, (_, i) => ({ value: `v${i}`, disabled: false }));
  const list = (extra: Partial<React.ComponentProps<typeof GenericCheckboxList>>) =>
    render(
      <GenericCheckboxList
        paramKey="topic"
        hideSearch
        filterStore={useAllEventsFilterStore}
        useGetDataHook={createFilterGetter(options)}
        defaultItemsToShow={5}
        collapsible
        {...extra}
      />,
    );

  it('starts with every item when it is not set, as before', () => {
    list({});
    expect(screen.getAllByRole('checkbox')).toHaveLength(8);
    expect(screen.getByRole('button', { name: 'Show less' })).toBeInTheDocument();
  });

  it('starts at defaultItemsToShow when it is false', () => {
    list({ defaultExpanded: false });
    expect(screen.getAllByRole('checkbox')).toHaveLength(5);
    expect(screen.getByRole('button', { name: 'Show all (8)' })).toBeInTheDocument();
  });
});
