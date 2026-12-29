import React, { createRef } from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { EventForm, type EventFormHandle } from '@/components/page/events/event-form/EventForm';
import { eventFormValues } from '@/components/page/events/event-form/EventForm.fixtures';
import { searchHosts } from '@/services/events/event-submission.service';
import type { EventFormValues } from '@/services/events/event-submission.types';

/*
 * QA (LAB-3655, qa-3655): a host suggestion picked in the assembled form, after a failed Submit check. The timers are
 * fake, so the 300 ms pause before a lookup is stepped by hand and nothing waits on the clock.
 */

jest.unmock('@tanstack/react-query');
jest.mock('react-calendar', () => ({ __esModule: true, default: () => <div data-testid="calendar" /> }));
jest.mock('@/components/form/FormEditor', () => ({ FormEditor: () => <div data-testid="editor" /> }));
jest.mock('@/app/actions/events.actions', () => ({ revalidateAllEvents: jest.fn() }));
jest.mock('@/services/events/event-submission.service', () => ({
  ...jest.requireActual('@/services/events/event-submission.service'),
  searchHosts: jest.fn(async () => []),
}));

const scrollIntoView = Element.prototype.scrollIntoView;

beforeEach(() => {
  jest.useFakeTimers();
  Element.prototype.scrollIntoView = jest.fn();
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    setTimeout(() => callback(0), 0);
    return 0;
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  Element.prototype.scrollIntoView = scrollIntoView;
  jest.useRealTimers();
});

/** Lets timers and pending promises run: the pause before a lookup, the lookup itself and what follows it. */
async function settle(ms = 0) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
    // react-query hands an answer to its observers on a timer of its own.
    await jest.advanceTimersByTimeAsync(0);
    await jest.advanceTimersByTimeAsync(0);
  });
}

const filled: Partial<EventFormValues> = {
  name: 'Lisbon Meetup',
  startDay: '2030-01-28',
  startTime: '09:00',
  endDay: '2030-01-28',
  endTime: '18:00',
  hostName: '',
  hostEmail: 'host@example.com',
};

function open() {
  const ref = createRef<EventFormHandle>();
  const onSend = jest.fn<Promise<void>, [EventFormValues, 'submit' | 'draft']>(async () => undefined);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <EventForm
        ref={ref}
        variant="submit"
        initialValues={eventFormValues(filled)}
        onSend={onSend}
        onInvalid={jest.fn()}
        renderActions={() => null}
      />
    </QueryClientProvider>,
  );
  const run = async (mode: 'submit' | 'draft') => {
    await act(async () => ref.current?.run(mode));
    await settle();
  };
  return { onSend, run };
}

it('picks with Enter after a failed check: fills the name, clears its message, keeps the email, sends nothing', async () => {
  (searchHosts as jest.Mock).mockResolvedValue([
    { kind: 'team', uid: 't1', name: 'Protocol Labs', image: null, team: null },
    { kind: 'member', uid: 'm1', name: 'Protocol Pete', image: null, team: 'Protocol Labs' },
  ]);
  const { onSend, run } = open();

  await run('submit');
  expect(onSend).not.toHaveBeenCalled();
  expect(screen.getByText('Enter a valid host name')).toBeInTheDocument();

  const host = screen.getByRole('combobox', { name: 'Host name' });
  host.focus();
  fireEvent.focus(host);
  fireEvent.change(host, { target: { value: 'Proto' } });
  await settle(299);
  expect(searchHosts).not.toHaveBeenCalled();
  await settle(1);
  await settle();
  expect(searchHosts).toHaveBeenCalledWith('Proto');
  expect(screen.getByRole('option', { name: 'Protocol Pete Protocol Labs' })).toBeVisible();

  fireEvent.keyDown(host, { key: 'ArrowDown' });
  fireEvent.keyDown(host, { key: 'ArrowDown' });
  // fireEvent returns false when the key's default was prevented (by the field, and by the form's own Enter guard).
  const enterDefaultRan = fireEvent.keyDown(host, { key: 'Enter' });

  expect(enterDefaultRan).toBe(false);
  expect(host).toHaveValue('Protocol Pete');
  // Typing already cleared it; the pick must not bring it back. (The pick's own clear: host-name-field.test.tsx.)
  expect(screen.queryByText('Enter a valid host name')).toBeNull();
  expect(screen.getByPlaceholderText('Enter Host Email')).toHaveValue('host@example.com');
  expect(document.activeElement).toBe(host);
  expect(onSend).not.toHaveBeenCalled();

  await run('draft');
  expect(onSend).toHaveBeenCalledTimes(1);
  expect(onSend.mock.calls[0][0]).toMatchObject({
    hostName: 'Protocol Pete',
    hostEmail: 'host@example.com',
    // LAB-3655 step 2: the pick links the row to the member.
    hostLink: { kind: 'member', uid: 'm1', image: null },
  });
});
