/**
 * LAB-3488: the team profile's Events header. Its leads and admins get "Submit event" (the LabOS event form) and
 * "Add event" (an existing event, then "Who from <team> is going?").
 */
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';

// The real React Query: the global mock in jest.setup.js ignores `enabled` and never settles a mutation.
jest.unmock('@tanstack/react-query');

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: mockPush }) }));

const flag = { on: true };
jest.mock('@/utils/events-submit', () => ({
  ...jest.requireActual('@/utils/events-submit'),
  get EVENTS_LOCAL_SUBMIT() {
    return flag.on;
  },
}));
// The real drawer pulls in `react-calendar`, which jest can't load.
jest.mock('@/components/page/events/EventDrawer', () => ({ EventDrawer: () => null, eventGoingToastText: () => '' }));
const mockToastSuccess = jest.fn();
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: (text: string) => mockToastSuccess(text) } }));
jest.mock('@/services/events/hooks/useEventDrawerQueries', () => ({ usePrefetchEventDetail: () => jest.fn() }));

const mockEvents = jest.fn();
jest.mock('@/components/page/team-details/TeamEventsSection/useTeamProfileEvents', () => ({
  useTeamProfileEvents: () => mockEvents(),
}));

const mockUpcomingEvents = jest.fn();
jest.mock('@/services/events/hooks/useUpcomingEvents', () => ({
  useUpcomingEvents: (...args: unknown[]) => mockUpcomingEvents(...args),
}));

jest.mock('@/services/events/team-event-attendance.service', () => ({
  getTeamEventAttendance: jest.fn(),
  saveTeamEventAttendance: jest.fn(),
}));

import { TeamProfileEvents } from '@/components/page/team-details/TeamEventsSection';
import { TEAM_PAST, TEAM_UPCOMING } from '@/components/page/team-details/TeamEventsSection/TeamEventsSection.fixtures';
import type { TeamProfileEventsView } from '@/components/page/team-details/TeamEventsSection';
import { useCurrentUserStore } from '@/services/auth/store';
import { EventsQueryKeys } from '@/services/events/constants';
import * as attendanceService from '@/services/events/team-event-attendance.service';
import type { IUserInfo } from '@/types/shared.types';

const mockedService = attendanceService as jest.Mocked<typeof attendanceService>;

const TEAM_UID = 'team-1';
const NO_EVENTS = { upcoming: [], upcomingTotal: 0, past: [], pastTotal: 0 };
const WITH_PAST = { upcoming: [], upcomingTotal: 0, past: TEAM_PAST, pastTotal: TEAM_PAST.length };
const WITH_UPCOMING = { upcoming: TEAM_UPCOMING, upcomingTotal: TEAM_UPCOMING.length, past: [], pastTotal: 0 };

const LEAD = { uid: 'lead', leadingTeams: [TEAM_UID] } as IUserInfo;
const ADMIN = {
  uid: 'admin',
  leadingTeams: [],
  rbac: { effectivePermissions: [{ code: 'directory.admin.full' }] },
} as unknown as IUserInfo;
const OTHER_LEAD = { uid: 'other-lead', leadingTeams: ['team-2'] } as IUserInfo;
const MEMBER = { uid: 'member', leadingTeams: [] } as unknown as IUserInfo;

const MEMBERS = [
  { uid: 'm3', name: 'Ana Lima', imageUrl: null },
  { uid: 'lead', name: 'Lena Lead', imageUrl: null },
  { uid: 'm2', name: 'Molly Mackinlay', imageUrl: 'https://img.test/molly.png' },
  { uid: 'm4', name: 'Sam Speaker', imageUrl: null },
];
const attendance = (memberUids: string[], lockedUids: string[] = []) => ({ members: MEMBERS, memberUids, lockedUids });

const upcomingEvent = (uid: string, name: string) => ({
  uid,
  name,
  location: 'Berlin, Germany',
  startDate: '2027-03-10T00:00:00.000Z',
  endDate: '2027-03-12T00:00:00.000Z',
  timezone: 'Europe/Berlin',
  logo: '',
  flag: '',
  websiteUrl: '',
});
const CATALOGUE = [upcomingEvent('up-1', 'FIL Berlin'), upcomingEvent('ev-9', 'IPFS Camp')];

let queryClient: QueryClient;

const renderAs = (user: IUserInfo | null, events: TeamProfileEventsView = WITH_PAST) => {
  useCurrentUserStore.setState({ currentUser: user });
  mockEvents.mockReturnValue(events);
  return render(
    <QueryClientProvider client={queryClient}>
      <TeamProfileEvents teamUid={TEAM_UID} teamName="Lighthouse" isLoggedIn={!!user} />
    </QueryClientProvider>,
  );
};

const button = (name: string) => screen.queryByRole('button', { name });
const checkbox = (name: string) => screen.getByRole('checkbox', { name });

const pickEvent = (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }));
  return screen.findByRole('dialog', { name: 'Who from Lighthouse is going?' });
};

const openWhoIsGoing = async () => {
  fireEvent.click(button('Add event')!);
  return pickEvent('IPFS Camp');
};

const overlays = () => document.querySelectorAll('[data-modal]');

beforeEach(() => {
  flag.on = true;
  jest.clearAllMocks();
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  mockUpcomingEvents.mockReturnValue({ data: CATALOGUE, isLoading: false, isError: false });
  mockedService.getTeamEventAttendance.mockResolvedValue(attendance(['m2']));
});

describe('the team Events header', () => {
  it.each([
    ['a lead of the team', LEAD],
    ['a Team Admin of the team (LAB-3816)', { ...MEMBER, adminTeams: [TEAM_UID] }],
    ['an admin', ADMIN],
  ])('%s gets Submit event then Add event; Submit event opens the event form', (_, user) => {
    renderAs(user);

    const names = screen.getAllByRole('button', { name: /event$/ }).map((b) => b.textContent);
    expect(names).toEqual(['Submit event', 'Add event']);

    fireEvent.click(button('Submit event')!);
    expect(mockPush).toHaveBeenCalledWith('/events/submit?team=team-1');
  });

  it.each([
    ['a lead of another team', OTHER_LEAD],
    ['a regular member', MEMBER],
    ['a signed-out visitor', null],
  ])('%s gets neither button', (_, user) => {
    renderAs(user);

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Past events');
    expect(button('Submit event')).not.toBeInTheDocument();
    expect(button('Add event')).not.toBeInTheDocument();
  });

  it('a team with no events: its lead and admins still get the "Events" section with both buttons; anyone else gets nothing', () => {
    for (const user of [LEAD, ADMIN]) {
      const { unmount } = renderAs(user, NO_EVENTS);
      expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(/^Events$/);
      expect(button('Submit event')).toBeInTheDocument();
      expect(button('Add event')).toBeInTheDocument();
      unmount();
    }

    const other = renderAs(MEMBER, NO_EVENTS);
    expect(other.container).toBeEmptyDOMElement();
  });

  it('with the LabOS event form off, a lead gets Add event only', () => {
    flag.on = false;
    renderAs(LEAD);

    expect(button('Submit event')).not.toBeInTheDocument();
    expect(button('Add event')).toBeInTheDocument();
  });
});

describe('Add event: who from the team is going', () => {
  it("opens the picker in the team's words, without the team's upcoming events", () => {
    renderAs(LEAD, WITH_UPCOMING);

    fireEvent.click(button('Add event')!);

    expect(screen.getByRole('heading', { name: 'Add an event Lighthouse is going to' })).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Upcoming events' });
    expect(within(list).queryByRole('button', { name: 'FIL Berlin' })).not.toBeInTheDocument();
    expect(within(list).getByRole('button', { name: 'IPFS Camp' })).toBeInTheDocument();
  });

  it('says so when the team is already on every upcoming event', () => {
    mockUpcomingEvents.mockReturnValue({ data: [CATALOGUE[0]], isLoading: false, isError: false });
    renderAs(LEAD, WITH_UPCOMING);

    fireEvent.click(button('Add event')!);

    expect(screen.getByText('Lighthouse is already on every upcoming event we know of.')).toBeInTheDocument();
  });

  it('a pick shows the event and the team checklist, pre-checked from who is going, with the viewer marked', async () => {
    renderAs(LEAD);

    const dialog = await openWhoIsGoing();

    expect(within(dialog).getByText('IPFS Camp')).toBeInTheDocument();
    await waitFor(() => expect(checkbox('Molly Mackinlay')).toBeChecked());
    expect(checkbox('Lena Lead (you)')).not.toBeChecked();
    expect(checkbox('Ana Lima')).not.toBeChecked();
    expect(within(dialog).getByText('(you)')).toBeInTheDocument();
    expect(mockedService.getTeamEventAttendance).toHaveBeenCalledWith({ teamUid: TEAM_UID, eventUid: 'ev-9' });
  });

  it('shows a loading line, then an error line when who is going cannot be loaded', async () => {
    mockedService.getTeamEventAttendance.mockRejectedValue(new Error('nope'));
    renderAs(LEAD);

    await openWhoIsGoing();

    expect(screen.getByText("Loading who's going…")).toBeInTheDocument();
    expect(await screen.findByText("We couldn't load who's going.")).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(button('Save')).toBeDisabled();
  });

  it('Save is off until the selection changes, then sends the full list, toasts, closes and refreshes events', async () => {
    mockedService.saveTeamEventAttendance.mockResolvedValue({
      memberUids: ['m2', 'm3'],
      added: ['m3'],
      removed: [],
    });
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    renderAs(LEAD);
    await openWhoIsGoing();
    await waitFor(() => expect(checkbox('Molly Mackinlay')).toBeChecked());
    expect(button('Save')).toBeDisabled();

    fireEvent.click(checkbox('Ana Lima'));
    fireEvent.click(button('Save')!);

    await waitFor(() => expect(mockToastSuccess).toHaveBeenCalledWith('Added 1 person to IPFS Camp.'));
    expect(mockedService.saveTeamEventAttendance).toHaveBeenCalledWith({
      teamUid: TEAM_UID,
      eventUid: 'ev-9',
      memberUids: ['m2', 'm3'],
    });
    const keys = invalidate.mock.calls.map(([arg]) => (arg as { queryKey: unknown[] }).queryKey[0]);
    expect(keys).toEqual(expect.arrayContaining([EventsQueryKeys.TEAM_EVENTS, EventsQueryKeys.TEAM_EVENT_ATTENDANCE]));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Who from Lighthouse is going?' })).not.toBeInTheDocument(),
    );
  });

  it('a failed save keeps the dialog and the selection, and says so', async () => {
    mockedService.saveTeamEventAttendance.mockRejectedValue(new Error('nope'));
    renderAs(LEAD);
    await openWhoIsGoing();
    await waitFor(() => expect(checkbox('Molly Mackinlay')).toBeChecked());

    fireEvent.click(checkbox('Molly Mackinlay'));
    fireEvent.click(checkbox('Ana Lima'));
    fireEvent.click(button('Save')!);

    expect(
      await screen.findByText("We couldn't save who's going. Your selection is kept. Try again."),
    ).toBeInTheDocument();
    expect(checkbox('Molly Mackinlay')).not.toBeChecked();
    expect(checkbox('Ana Lima')).toBeChecked();
    expect(button('Save')).toBeEnabled();
    expect(mockToastSuccess).not.toHaveBeenCalled();
  });

  it('Back returns to the picker in the same dialog', async () => {
    renderAs(LEAD);
    await openWhoIsGoing();
    expect(overlays()).toHaveLength(1);

    fireEvent.click(button('Back')!);

    expect(screen.getByRole('heading', { name: 'Add an event Lighthouse is going to' })).toBeInTheDocument();
    expect(overlays()).toHaveLength(1);
  });

  it("choosing another event after Back starts from that event's list, not the earlier changes", async () => {
    mockedService.getTeamEventAttendance.mockImplementation(async ({ eventUid }) =>
      attendance(eventUid === 'ev-9' ? ['m2'] : ['m3']),
    );
    renderAs(LEAD);
    await openWhoIsGoing();
    await waitFor(() => expect(checkbox('Molly Mackinlay')).toBeChecked());
    fireEvent.click(checkbox('Lena Lead (you)'));

    fireEvent.click(button('Back')!);
    const dialog = await pickEvent('FIL Berlin');

    expect(within(dialog).getByText('FIL Berlin')).toBeInTheDocument();
    await waitFor(() => expect(checkbox('Ana Lima')).toBeChecked());
    expect(checkbox('Lena Lead (you)')).not.toBeChecked();
    expect(checkbox('Molly Mackinlay')).not.toBeChecked();
    expect(button('Save')).toBeDisabled();
  });

  it('a member going with a role is checked and locked', async () => {
    mockedService.getTeamEventAttendance.mockResolvedValue(attendance(['m2', 'm4'], ['m4']));
    renderAs(LEAD);
    await openWhoIsGoing();
    await waitFor(() => expect(checkbox('Sam Speaker')).toBeChecked());

    expect(checkbox('Sam Speaker')).toHaveAttribute('data-disabled');
    fireEvent.click(checkbox('Sam Speaker'));
    fireEvent.click(screen.getByText('Sam Speaker'));

    expect(checkbox('Sam Speaker')).toBeChecked();
    expect(button('Save')).toBeDisabled();
    expect(checkbox('Molly Mackinlay')).not.toHaveAttribute('data-disabled');
  });

  it('Escape and the backdrop do not close the step while a save is pending', async () => {
    let finish: (value: { memberUids: string[]; added: string[]; removed: string[] }) => void = () => {};
    mockedService.saveTeamEventAttendance.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    renderAs(LEAD);
    await openWhoIsGoing();
    await waitFor(() => expect(checkbox('Molly Mackinlay')).toBeChecked());
    fireEvent.click(checkbox('Ana Lima'));
    fireEvent.click(button('Save')!);
    await screen.findByRole('button', { name: 'Saving…' });

    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(overlays()[0]);

    expect(screen.getByRole('dialog', { name: 'Who from Lighthouse is going?' })).toBeInTheDocument();
    expect(button('Saving…')).toBeDisabled();

    finish({ memberUids: ['m2', 'm3'], added: ['m3'], removed: [] });
    await waitFor(() => expect(mockToastSuccess).toHaveBeenCalledWith('Added 1 person to IPFS Camp.'));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Who from Lighthouse is going?' })).not.toBeInTheDocument(),
    );
  });

  it('Escape closes the step when nothing is saving', async () => {
    renderAs(LEAD);
    await openWhoIsGoing();

    fireEvent.keyDown(document, { key: 'Escape' });

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Who from Lighthouse is going?' })).not.toBeInTheDocument(),
    );
  });
});
