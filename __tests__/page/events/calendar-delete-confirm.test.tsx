import React, { useState } from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { CalendarModal, DeleteCalendarConfirm } from '@/components/page/events/calendars/CalendarModal/CalendarModal';
import type { EventCalendar } from '@/services/events/calendars.types';

/*
 * LAB-3667: the delete confirm owns the delete mutation, so it must stay mounted until the delete settles. React Query
 * runs `mutate(vars, { onSuccess, onError })` callbacks only while the observer that called it is mounted: a confirm
 * closed mid-delete (Cancel, ✕, Escape) would drop the toast, the analytics, `onDeleted` and the error line. These tests
 * use a real QueryClient; the hook mocks elsewhere call the callbacks whatever is mounted.
 */

jest.unmock('@tanstack/react-query');

const analytics = { onCalendarDeleted: jest.fn(), onCalendarCreated: jest.fn(), onCalendarEdited: jest.fn() };
jest.mock('@/analytics/event-calendars.analytics', () => ({
  ...jest.requireActual('@/analytics/event-calendars.analytics'),
  useEventCalendarsAnalytics: () => analytics,
}));
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
const { toast } = jest.requireMock('@/components/core/ToastContainer');

const remove = { settle: null as null | { resolve: (v: unknown) => void; reject: (e: unknown) => void } };
const deleteEventCalendar = jest.fn(
  (_uid: string) =>
    new Promise((resolve, reject) => {
      remove.settle = { resolve, reject };
    }),
);
jest.mock('@/services/events/calendars.service', () => ({
  ...jest.requireActual('@/services/events/calendars.service'),
  deleteEventCalendar: (uid: string) => deleteEventCalendar(uid),
}));

const calendar: EventCalendar = {
  uid: 'c1',
  name: 'Neuro in Berlin',
  description: 'Talks',
  filters: { focus: ['FA4'], city: ['Berlin'], host: [], topic: [] },
  visibility: 'MEMBERS',
  owner: { uid: 'm1', name: 'Me', image: null },
  isOwner: true,
  isFollowed: false,
  createdAt: '2030-11-01T00:00:00.000Z',
  updatedAt: '2030-11-01T00:00:00.000Z',
};

const onClose = jest.fn();
const onDeleted = jest.fn();

function withClient(node: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false }, queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{node}</QueryClientProvider>);
}

/** The page's use: the confirm is mounted while `confirming`, and `onClose` unmounts it. */
function PageDelete() {
  const [confirming, setConfirming] = useState(true);
  return confirming ? (
    <DeleteCalendarConfirm
      calendar={calendar}
      onClose={() => {
        onClose();
        setConfirming(false);
      }}
      onDeleted={onDeleted}
    />
  ) : null;
}

const confirmButton = () => screen.getByRole('button', { name: 'Delete' });

/** Press Delete, then try every way out of the dialog while the delete is in flight. */
async function deleteThenTryToClose() {
  fireEvent.click(confirmButton());
  await waitFor(() => expect(deleteEventCalendar).toHaveBeenCalledWith('c1'));
  // Each press only while the dialog is there: a dialog that closes at the first press fails on what follows.
  for (const name of ['Cancel', 'close']) {
    // The confirm's own button: it is portalled last into <body>, after the modal's.
    const button = screen.queryAllByRole('button', { name }).at(-1);
    if (button) fireEvent.click(button);
  }
  fireEvent.keyDown(document, { key: 'Escape' });
}

beforeEach(() => {
  jest.clearAllMocks();
  remove.settle = null;
});

describe('DeleteCalendarConfirm, with a real QueryClient', () => {
  it('stays open while the delete is in flight, then records, toasts, closes and tells the page once', async () => {
    withClient(<PageDelete />);
    await deleteThenTryToClose();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByText('Delete Neuro in Berlin?')).toBeInTheDocument();

    await act(async () => remove.settle!.resolve({ uid: 'c1', deleted: true }));
    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
    expect(onDeleted).toHaveBeenCalledWith('c1');
    expect(analytics.onCalendarDeleted).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Delete Neuro in Berlin?')).toBeNull();
  });

  it('a failed delete, closed at mid-flight, still says so', async () => {
    withClient(<PageDelete />);
    await deleteThenTryToClose();
    await act(async () => remove.settle!.reject(new Error('offline')));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Could not delete the calendar. Try again.'));
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onDeleted).not.toHaveBeenCalled();
    expect(analytics.onCalendarDeleted).not.toHaveBeenCalled();
  });

  it('closes itself once the delete is done (the caller does not close it)', async () => {
    withClient(<DeleteCalendarConfirm calendar={calendar} onClose={onClose} onDeleted={onDeleted} />);
    fireEvent.click(confirmButton());
    await waitFor(() => expect(deleteEventCalendar).toHaveBeenCalledTimes(1));
    await act(async () => remove.settle!.resolve({ uid: 'c1', deleted: true }));
    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('a second press of Delete while the delete is in flight sends nothing more', async () => {
    withClient(<PageDelete />);
    fireEvent.click(confirmButton());
    await waitFor(() => expect(deleteEventCalendar).toHaveBeenCalledTimes(1));
    fireEvent.click(confirmButton());
    fireEvent.click(confirmButton());
    await act(async () => remove.settle!.resolve({ uid: 'c1', deleted: true }));
    await waitFor(() => expect(onDeleted).toHaveBeenCalledTimes(1));
    expect(deleteEventCalendar).toHaveBeenCalledTimes(1);
    expect(analytics.onCalendarDeleted).toHaveBeenCalledTimes(1);
  });

  it('Cancel and Escape still close it before Delete is pressed', () => {
    withClient(<PageDelete />);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Delete Neuro in Berlin?')).toBeNull();
  });

  it('in the calendar modal: a failed delete closed at mid-flight shows the error line in the modal', async () => {
    const closeModal = jest.fn();
    withClient(
      <CalendarModal
        state={{ mode: 'edit', calendar }}
        items={[]}
        todayIso="2030-12-01"
        onClose={closeModal}
        onDeleted={onDeleted}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Delete calendar' }));
    await deleteThenTryToClose();
    await act(async () => remove.settle!.reject(new Error('offline')));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Could not delete the calendar. Try again.'),
    );
    expect(toast.error).not.toHaveBeenCalled();
    expect(onDeleted).not.toHaveBeenCalled();
    expect(closeModal).not.toHaveBeenCalled();
  });
});
