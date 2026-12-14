import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

import { NO_PLANS, eventResponse } from '@/components/page/events/EventDrawer/EventDrawer.fixtures';
import { EventDrawerView, type EventDrawerViewProps } from '@/components/page/events/EventDrawer/EventDrawerView';
import { AllEventsHeader } from '@/components/page/events/all-events/AllEventsHeader';
import { SubmitEventLink } from '@/components/page/events/all-events/SubmitEventLink';
import { toEventDetail } from '@/services/events/event-drawer.mappers';
import type { EventDetailResponse } from '@/services/events/event-drawer.types';

/* Where the All Events header, "Submit an event" and the event drawer lead: the submit form, My Submissions and the edit page. */

jest.mock('react-calendar', () => ({ __esModule: true, default: () => <div data-testid="calendar" /> }));

describe('All Events header', () => {
  it('shows "My Submissions" with its arrow when given, and no "Submit an event" (it is in the sticky bars, LAB-3576)', () => {
    render(<AllEventsHeader mySubmissionsHref="/events/mine" />);
    expect(screen.getByRole('link', { name: 'My Submissions' })).toHaveAttribute('href', '/events/mine');
    expect(screen.queryByRole('link', { name: 'Submit an event' })).toBeNull();
  });

  it('has no links without "My Submissions"', () => {
    render(<AllEventsHeader />);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });
});

describe('Submit an event (LAB-3576)', () => {
  it('opens the old portal in a new tab while events are not submitted in LabOS', () => {
    render(<SubmitEventLink href="https://irl.test/auth/labos" inApp={false} />);
    const submit = screen.getByRole('link', { name: 'Submit an event' });
    expect(submit).toHaveAttribute('href', 'https://irl.test/auth/labos');
    expect(submit).toHaveAttribute('target', '_blank');
    expect(submit).toHaveAttribute('rel', 'noreferrer');
  });

  it('opens the LabOS form in the same tab', () => {
    render(<SubmitEventLink href="/events/submit" inApp />);
    const submit = screen.getByRole('link', { name: 'Submit an event' });
    expect(submit).toHaveAttribute('href', '/events/submit');
    expect(submit).not.toHaveAttribute('target');
  });
});

function Drawer(props: Partial<EventDrawerViewProps> & { raw?: EventDetailResponse }) {
  const { raw = eventResponse(), ...rest } = props;
  return (
    <EventDrawerView
      status="ready"
      event={toEventDetail(raw)}
      canMarkGoing
      viewerUid="viewer-1"
      plans={NO_PLANS}
      member={{ teams: [], telegramHandle: null, officeHours: null }}
      attendees={{
        rows: [],
        isLoading: false,
        isError: false,
        hasNextPage: false,
        isFetchingNextPage: false,
        fetchNextPage: jest.fn(),
        search: '',
        onSearchChange: jest.fn(),
      }}
      saving={false}
      onClose={jest.fn()}
      onYes={jest.fn(async () => true)}
      onNotGoing={jest.fn(async () => true)}
      onSave={jest.fn(async () => true)}
      {...rest}
    />
  );
}

describe('event drawer', () => {
  it('shows "Edit" to the submitter and a directory admin, leading to the edit page', () => {
    render(<Drawer editHref="/events/edit/e1" />);
    expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute('href', '/events/edit/e1');
  });

  it('shows no "Edit" to another member or a signed-out visitor', () => {
    render(<Drawer />);
    expect(screen.queryByRole('link', { name: 'Edit' })).toBeNull();
    expect(screen.queryByText(/^Status:/)).toBeNull();
  });

  it('shows the status of an event that is not approved, and no "I\'m going"', () => {
    render(<Drawer raw={eventResponse({ status: 'PENDING' })} editHref="/events/edit/e1" />);
    expect(screen.getByRole('status')).toHaveTextContent('Status: Submitted');
    expect(screen.queryByRole('button', { name: /going/i })).toBeNull();
  });

  it('shows no status line for an approved event, and keeps "I\'m going"', () => {
    render(<Drawer raw={eventResponse({ status: 'APPROVED' })} editHref="/events/edit/e1" />);
    expect(screen.queryByText(/^Status:/)).toBeNull();
    expect(screen.getByRole('button', { name: "Yes, I'm going" })).toBeInTheDocument();
  });
});
