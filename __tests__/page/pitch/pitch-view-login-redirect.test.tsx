/**
 * LAB-3315: a signed-out reader on a pitch invite link (`prefillEmail`) is sent to `#login` once, but not while a
 * Google or GitHub sign-in is coming back (`privy_oauth_*` in the address): starting a sign-in then would throw away
 * the one that is finishing (LAB-3308).
 */
import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

import { PitchView } from '@/components/page/pitch/PitchView';
import { useCurrentUserStore } from '@/services/auth/store';

const mockPush = jest.fn();
let mockSearch = '';

jest.mock('next/navigation', () => ({
  useParams: () => ({ slug: 'demo-pitch' }),
  useSearchParams: () => new URLSearchParams(mockSearch),
  useRouter: () => ({ push: mockPush, replace: jest.fn(), refresh: jest.fn() }),
}));

const mockAccess = {
  access: 'view',
  status: 'ACTIVE',
  participantType: 'INVESTOR',
  isPitchAdmin: false,
  participantAccess: null,
  title: 'Demo pitch',
  description: '',
  spotlightStatement: '',
};

jest.mock('@/services/team-pitch/hooks/useGetTeamPitchAccess', () => ({
  useGetTeamPitchAccess: () => ({ data: mockAccess, isLoading: false, isError: false }),
}));
jest.mock('@/services/team-pitch/hooks/useGetTeamPitch', () => ({
  useGetTeamPitch: () => ({ data: undefined, isLoading: false }),
}));
jest.mock('@/analytics/team-pitch.analytics', () => ({ useTeamPitchAnalytics: () => ({ onPageOpened: jest.fn() }) }));
jest.mock('@/hooks/usePageViewAnalytics', () => ({ usePageViewAnalytics: jest.fn() }));
jest.mock('@/hooks/useTimeOnPage', () => ({ useTimeOnPage: jest.fn() }));
jest.mock('@/services/demo-day/hooks/useReportAnalyticsEvent', () => ({
  useReportAnalyticsEvent: () => ({ mutate: jest.fn() }),
}));
jest.mock('@/components/page/pitch/PitchSpotlightHero', () => ({ PitchSpotlightHero: () => null }));
jest.mock('@/components/page/pitch/PitchEventHeader', () => ({ PitchEventHeader: () => null }));
jest.mock('@/components/page/pitch/PitchViewSkeleton', () => ({ PitchViewSkeleton: () => null }));
jest.mock(
  '@/components/page/demo-day/ActiveView/components/TeamsList/components/TeamProfileCard/TeamProfileCard',
  () => ({ TeamProfileCard: () => null }),
);
jest.mock(
  '@/components/page/demo-day/ActiveView/components/TeamsList/components/TeamDetailsDrawer/TeamDetailsDrawer',
  () => ({ TeamDetailsDrawer: () => null }),
);
jest.mock('@/components/page/demo-day/FounderPendingView/components/ProfileSection/components/ProfileSkeleton', () => ({
  ProfileSkeleton: () => null,
}));

const open = (search: string) => {
  mockSearch = search;
  window.history.replaceState(null, '', `/spotlight/demo-pitch?${search}`);
  render(<PitchView initialAccess={mockAccess as never} />);
};

describe('PitchView sign-in on load (LAB-3315)', () => {
  beforeEach(() => {
    mockPush.mockClear();
    useCurrentUserStore.setState({ currentUser: null, isHydrated: true });
  });

  it('sends a signed-out reader on an invite link to #login once', () => {
    open('prefillEmail=reader%40example.com');

    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith('/spotlight/demo-pitch?prefillEmail=reader%40example.com#login', {
      scroll: false,
    });
  });

  it.each(['privy_oauth_code=abc', 'privy_oauth_state=xyz', 'privy_oauth_provider=google'])(
    'does not open the sign-in while a Google or GitHub sign-in comes back (%s)',
    (oauthParam) => {
      open(`prefillEmail=reader%40example.com&${oauthParam}`);

      expect(mockPush).not.toHaveBeenCalled();
    },
  );
});
