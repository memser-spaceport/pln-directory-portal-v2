/**
 * The email settings page (LAB-3751): it hands the form the backend's switch as read, unknown too. The form decides on
 * the Event Calendars card (email-preferences-form-suggested-candidates.test.tsx).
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
  return mockForm.mock.calls[0][0] as { calendarNotifications?: unknown };
}

describe('Email settings page: Calendar updates switch (LAB-3751)', () => {
  it.each([
    [{ inApp: true, email: true }],
    [{ inApp: true, email: false }],
    [{ inApp: false, email: true }],
    [{ inApp: false, email: false }],
    ['unknown'],
  ])('hands the form the switch as read: %j', async (answer) => {
    mockSwitch.mockResolvedValue(answer);
    expect((await formProps()).calendarNotifications).toEqual(answer);
  });

  it('does not read the switch for a signed-out visitor', async () => {
    mockCookies.mockResolvedValue({ isLoggedIn: false, userInfo: {}, authToken: '' });
    await expect(EmailSettingsPage({ searchParams: Promise.resolve({}) })).rejects.toThrow('NEXT_REDIRECT');
    expect(mockSwitch).not.toHaveBeenCalled();
  });
});
