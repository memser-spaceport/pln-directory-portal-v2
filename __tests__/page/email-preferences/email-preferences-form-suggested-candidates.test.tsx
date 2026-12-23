import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';

import { EmailPreferencesForm } from '@/components/page/email-preferences/components/EmailPreferencesForm';
import type { CalendarNotificationsAnswer } from '@/services/events/calendars.types';
import type { IUserInfo } from '@/types/shared.types';

// Only the gate is under test: who sees the Suggested Candidates switch.
let mockFlag = false;
jest.mock('@/services/jobs/constants', () => ({
  get SHOW_SUGGESTED_CANDIDATES_EMAIL() {
    return mockFlag;
  },
}));

jest.mock('@/components/page/email-preferences/components/SuggestedCandidatesEmail', () => ({
  SuggestedCandidatesEmail: () => <div data-testid="suggested-candidates-email" />,
}));
jest.mock('@/components/page/email-preferences/components/ActivationEmails', () => ({
  ActivationEmails: () => <div data-testid="activation-emails" />,
}));
jest.mock('@/components/page/email-preferences/components/CalendarUpdateEmails', () => ({
  CalendarUpdateEmails: () => <div data-testid="calendar-update-emails" id="event-calendars" />,
}));
jest.mock('@/components/page/email-preferences/components/ForumDigest', () => ({ ForumDigest: () => null }));
jest.mock('@/components/page/email-preferences/components/Newsletter', () => ({
  Newsletter: () => <div>Newsletter</div>,
}));
jest.mock('@/components/page/email-preferences/components/DemoDayUpdates', () => ({ DemoDayUpdates: () => null }));
jest.mock('@/components/page/email-preferences/components/InvestorCommunications', () => ({
  InvestorCommunications: () => null,
}));
jest.mock('@/services/auth/store', () => ({ useCurrentUserStore: () => ({ currentUser: null }) }));
jest.mock('@/services/members.service', () => ({ getMemberInfo: jest.fn() }));
jest.mock('@/utils/common.utils', () => ({ triggerLoader: jest.fn() }));

/** What the browser's own read of an unknown switch gives (LAB-3751). */
let mockReread: CalendarNotificationsAnswer = 'unknown';
jest.mock('@/services/events/hooks/useCalendarNotificationsAnswer', () => ({
  useCalendarNotificationsAnswer: (fromServer: CalendarNotificationsAnswer) =>
    fromServer === 'unknown' ? mockReread : fromServer,
}));

const initialData = {
  settings: {} as never,
  investorSettings: {} as never,
  memberInfo: {} as never,
};

function renderForm(userInfo: IUserInfo, calendarNotifications: CalendarNotificationsAnswer = 'unknown') {
  render(
    <EmailPreferencesForm
      uid={userInfo.uid as string}
      userInfo={userInfo}
      initialData={initialData}
      calendarNotifications={calendarNotifications}
    />,
  );
}

describe('EmailPreferencesForm — Suggested Candidates gate', () => {
  afterEach(() => {
    mockFlag = false;
  });

  it('shows the switch to a team lead when the flag is on', () => {
    mockFlag = true;
    renderForm({ uid: 'lead-1', leadingTeams: ['team-1'] });
    expect(screen.getByTestId('suggested-candidates-email')).toBeInTheDocument();
  });

  it('hides it from a member who leads no team', () => {
    mockFlag = true;
    renderForm({ uid: 'member-1', leadingTeams: [] });
    expect(screen.queryByTestId('suggested-candidates-email')).not.toBeInTheDocument();
  });

  it('hides it when leadingTeams is missing', () => {
    mockFlag = true;
    renderForm({ uid: 'member-1' });
    expect(screen.queryByTestId('suggested-candidates-email')).not.toBeInTheDocument();
  });

  it('hides it from a team lead while the flag is off', () => {
    renderForm({ uid: 'lead-1', leadingTeams: ['team-1'] });
    expect(screen.queryByTestId('suggested-candidates-email')).not.toBeInTheDocument();
  });
});

describe('EmailPreferencesForm — Newsletter section', () => {
  it('shows the section to an investor', () => {
    renderForm({ uid: 'investor-1', leadingTeams: [] });
    expect(screen.getByText('Newsletter')).toBeInTheDocument();
  });

  it('shows the section to a team lead', () => {
    renderForm({ uid: 'lead-1', leadingTeams: ['team-1'] });
    expect(screen.getByText('Newsletter')).toBeInTheDocument();
  });

  it('shows the section to a member with no investor policy', () => {
    renderForm({ uid: 'member-1', leadingTeams: [] });
    expect(screen.getByText('Newsletter')).toBeInTheDocument();
  });
});

describe('EmailPreferencesForm — Suggested-action emails switch (LAB-3506)', () => {
  it('shows the switch to a member who leads no team', () => {
    renderForm({ uid: 'member-1', leadingTeams: [] });
    expect(screen.getByTestId('activation-emails')).toBeInTheDocument();
  });

  it('shows the switch to a team lead', () => {
    renderForm({ uid: 'lead-1', leadingTeams: ['team-1'] });
    expect(screen.getByTestId('activation-emails')).toBeInTheDocument();
  });
});

describe('EmailPreferencesForm — Calendar updates switch (LAB-3751)', () => {
  it('shows the switch while the calendar update emails go out', () => {
    renderForm({ uid: 'member-1', leadingTeams: [] }, { inApp: true, email: true });
    expect(screen.getByTestId('calendar-update-emails')).toBeInTheDocument();
  });

  it.each([[{ inApp: true, email: false }], [{ inApp: false, email: true }], [{ inApp: false, email: false }]])(
    'hides it while they do not: %j',
    (answer) => {
      renderForm({ uid: 'member-1', leadingTeams: [] }, answer);
      expect(screen.queryByTestId('calendar-update-emails')).not.toBeInTheDocument();
    },
  );

  it('hides it while the switch is unknown, and shows it once the browser has read it as on', () => {
    renderForm({ uid: 'member-1', leadingTeams: [] }, 'unknown');
    expect(screen.queryByTestId('calendar-update-emails')).not.toBeInTheDocument();
    mockReread = { inApp: true, email: true };
    renderForm({ uid: 'member-1', leadingTeams: [] }, 'unknown');
    expect(screen.getByTestId('calendar-update-emails')).toBeInTheDocument();
    mockReread = 'unknown';
  });
});

describe('EmailPreferencesForm — a link to #event-calendars while the switch is unknown (LAB-3751)', () => {
  const ON = { inApp: true, email: true };
  const scrollIntoView = jest.fn();
  const original = Element.prototype.scrollIntoView;
  const form = (answer: CalendarNotificationsAnswer) => (
    <EmailPreferencesForm
      uid="member-1"
      userInfo={{ uid: 'member-1', leadingTeams: [] }}
      initialData={initialData}
      calendarNotifications={answer}
    />
  );
  beforeEach(() => {
    scrollIntoView.mockClear();
    Element.prototype.scrollIntoView = scrollIntoView;
    window.history.replaceState(null, '', '/settings/email#event-calendars');
  });
  afterEach(() => {
    Element.prototype.scrollIntoView = original;
    window.history.replaceState(null, '', '/');
    mockReread = 'unknown';
  });

  it('scrolls to the card once, when it comes late', () => {
    const { rerender } = render(form('unknown'));
    expect(scrollIntoView).not.toHaveBeenCalled();
    mockReread = ON;
    rerender(form('unknown'));
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toBe(screen.getByTestId('calendar-update-emails'));
    rerender(form(ON));
    rerender(form('unknown'));
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('leaves a card that was there from the start to the browser', () => {
    const { rerender } = render(form(ON));
    rerender(form(ON));
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('does not scroll without the hash', () => {
    window.history.replaceState(null, '', '/settings/email');
    const { rerender } = render(form('unknown'));
    mockReread = ON;
    rerender(form('unknown'));
    expect(screen.getByTestId('calendar-update-emails')).toBeInTheDocument();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
