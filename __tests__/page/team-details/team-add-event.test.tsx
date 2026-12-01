/**
 * "Add event" on the team profile: shown to the team's leads and admins only, and opens the LabOS event form.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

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
jest.mock('@/components/core/ToastContainer', () => ({ toast: { success: jest.fn() } }));
jest.mock('@/services/events/hooks/useEventDrawerQueries', () => ({ usePrefetchEventDetail: () => jest.fn() }));

const mockEvents = jest.fn();
jest.mock('@/components/page/team-details/TeamEventsSection/useTeamProfileEvents', () => ({
  useTeamProfileEvents: () => mockEvents(),
}));

import { TeamProfileEvents } from '@/components/page/team-details/TeamEventsSection';
import { TEAM_PAST } from '@/components/page/team-details/TeamEventsSection/TeamEventsSection.fixtures';
import { useCurrentUserStore } from '@/services/auth/store';
import type { IUserInfo } from '@/types/shared.types';

const TEAM_UID = 'team-1';
const NO_EVENTS = { upcoming: [], upcomingTotal: 0, past: [], pastTotal: 0 };
const WITH_PAST = { upcoming: [], upcomingTotal: 0, past: TEAM_PAST, pastTotal: TEAM_PAST.length };

const LEAD = { uid: 'lead', leadingTeams: [TEAM_UID] } as IUserInfo;
const ADMIN = {
  uid: 'admin',
  leadingTeams: [],
  rbac: { effectivePermissions: [{ code: 'directory.admin.full' }] },
} as unknown as IUserInfo;
const OTHER_LEAD = { uid: 'other-lead', leadingTeams: ['team-2'] } as IUserInfo;
const MEMBER = { uid: 'member', leadingTeams: [] } as unknown as IUserInfo;

const renderAs = (user: IUserInfo | null, events = WITH_PAST) => {
  useCurrentUserStore.setState({ currentUser: user });
  mockEvents.mockReturnValue(events);
  return render(<TeamProfileEvents teamUid={TEAM_UID} teamName="Lighthouse" isLoggedIn={!!user} />);
};

const addEvent = () => screen.queryByRole('button', { name: 'Add event' });

beforeEach(() => {
  flag.on = true;
  mockPush.mockClear();
});

describe('Add event on the team profile', () => {
  it.each([
    ['a lead of the team', LEAD],
    ['an admin', ADMIN],
  ])('%s gets Add event, which opens the event form', (_, user) => {
    renderAs(user);

    fireEvent.click(addEvent()!);

    expect(mockPush).toHaveBeenCalledWith('/events/submit?team=team-1');
  });

  it.each([
    ['a lead of another team', OTHER_LEAD],
    ['a regular member', MEMBER],
    ['a signed-out visitor', null],
  ])('%s gets no Add event', (_, user) => {
    renderAs(user);

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Past events');
    expect(addEvent()).not.toBeInTheDocument();
  });

  it('a team with no events: its lead still gets the "Events" section with Add event; anyone else gets nothing', () => {
    const { unmount } = renderAs(LEAD, NO_EVENTS);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(/^Events$/);
    expect(addEvent()).toBeInTheDocument();
    unmount();

    const other = renderAs(MEMBER, NO_EVENTS);
    expect(other.container).toBeEmptyDOMElement();
  });

  it('with the LabOS event form off, nobody gets Add event', () => {
    flag.on = false;
    renderAs(LEAD);

    expect(addEvent()).not.toBeInTheDocument();
  });
});
