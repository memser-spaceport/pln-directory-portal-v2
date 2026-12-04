import { renderHook, act } from '@testing-library/react';

import { useTeamAnalytics } from '@/analytics/teams.analytics';

const capture = jest.fn();

jest.mock('posthog-js/react', () => ({
  usePostHog: () => ({ capture }),
}));

jest.mock('@/services/auth/store', () => ({
  useCurrentUserStore: Object.assign(jest.fn(), {
    getState: () => ({ currentUser: { uid: 'lead-1', email: 'lead@example.com', name: 'Lead' } }),
  }),
}));

const USER = { loggedInUserUid: 'lead-1', loggedInUserEmail: 'lead@example.com', loggedInUserName: 'Lead' };

describe('team viewers page events (LAB-3504)', () => {
  afterEach(() => capture.mockClear());

  it('sends the three events under their PostHog names', () => {
    const { result } = renderHook(() => useTeamAnalytics());

    act(() => {
      result.current.onTeamViewersPageViewed({
        teamUid: 'team-acme',
        viewerCount: 3,
        investorCount: 1,
        missing: ['focusAreas'],
        utm_source: 'activation_email',
        utm_campaign: 'f1',
      });
      result.current.onTeamViewersMemberClicked({
        teamUid: 'team-acme',
        memberUid: 'm-sara',
        position: 2,
        isInvestor: false,
      });
      result.current.onTeamViewersUpdateProfileClicked({ teamUid: 'team-acme', missing: ['focusAreas'] });
    });

    expect(capture).toHaveBeenNthCalledWith(1, 'team-viewers-page-viewed', {
      teamUid: 'team-acme',
      viewerCount: 3,
      investorCount: 1,
      missing: ['focusAreas'],
      utm_source: 'activation_email',
      utm_campaign: 'f1',
      ...USER,
    });
    expect(capture).toHaveBeenNthCalledWith(2, 'team-viewers-member-clicked', {
      teamUid: 'team-acme',
      memberUid: 'm-sara',
      position: 2,
      isInvestor: false,
      ...USER,
    });
    expect(capture).toHaveBeenNthCalledWith(3, 'team-viewers-update-profile-clicked', {
      teamUid: 'team-acme',
      missing: ['focusAreas'],
      ...USER,
    });
  });
});
