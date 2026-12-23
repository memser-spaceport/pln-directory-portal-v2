/**
 * The email settings page (LAB-3751): the Calendar updates switch follows the backend's `email` answer, never `inApp`.
 */
jest.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  },
}));

const mockCookies = jest.fn();
jest.mock('@/utils/next-helpers', () => ({ getCookiesFromHeaders: () => mockCookies() }));
jest.mock('@/components/page/settings/SettingsMenu', () => ({ SettingsMenu: () => null }));
jest.mock('@/components/page/settings/settings-back-btn', () => () => null);
jest.mock('@/services/members.service', () => ({ getMemberInfo: jest.fn(async () => ({})) }));
const mockSwitch = jest.fn();
jest.mock('@/services/events/calendar-notifications.server', () => ({
  readCalendarNotifications: () => mockSwitch(),
}));
const mockForm = jest.fn((_props: unknown) => null);
jest.mock('@/components/page/email-preferences/components/EmailPreferencesForm', () => ({
  EmailPreferencesForm: (props: unknown) => mockForm(props),
}));

import { render } from '@testing-library/react';
import EmailSettingsPage from '@/app/settings/email/page';

const realFetch = global.fetch;

beforeEach(() => {
  jest.clearAllMocks();
  mockCookies.mockResolvedValue({ isLoggedIn: true, userInfo: { uid: 'm1', roles: [] }, authToken: 'token' });
  global.fetch = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({}) })) as unknown as typeof fetch;
});

afterAll(() => {
  global.fetch = realFetch;
});

async function formProps() {
  render(await EmailSettingsPage({ searchParams: Promise.resolve({}) }));
  expect(mockForm).toHaveBeenCalled();
  return mockForm.mock.calls[0][0] as { calendarUpdateEmails?: boolean };
}

describe('Email settings page: Calendar updates switch (LAB-3751)', () => {
  it('offers the switch while the calendar emails go out', async () => {
    mockSwitch.mockResolvedValue({ inApp: true, email: true });
    expect((await formProps()).calendarUpdateEmails).toBe(true);
  });

  it('does not offer it while only the in-app notices are on', async () => {
    mockSwitch.mockResolvedValue({ inApp: true, email: false });
    expect((await formProps()).calendarUpdateEmails).toBe(false);
  });

  it('does not offer it for the email switch alone (the calendar pages then say no emails come)', async () => {
    mockSwitch.mockResolvedValue({ inApp: false, email: true });
    expect((await formProps()).calendarUpdateEmails).toBe(false);
  });

  it('does not offer it while both are off', async () => {
    mockSwitch.mockResolvedValue({ inApp: false, email: false });
    expect((await formProps()).calendarUpdateEmails).toBe(false);
  });

  it('does not read the switch for a signed-out visitor', async () => {
    mockCookies.mockResolvedValue({ isLoggedIn: false, userInfo: {}, authToken: '' });
    await expect(EmailSettingsPage({ searchParams: Promise.resolve({}) })).rejects.toThrow('NEXT_REDIRECT');
    expect(mockSwitch).not.toHaveBeenCalled();
  });
});
