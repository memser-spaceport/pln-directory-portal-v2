import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';

const mockSaveTeam = jest.fn();
jest.mock('@/services/demo-day/hooks/useSaveTeam', () => ({
  useSaveTeam: () => ({ mutate: mockSaveTeam, isPending: false }),
}));
jest.mock('@/services/demo-day/hooks/useExpressInterest', () => ({ useExpressInterest: () => ({}) }));
jest.mock('@/services/team-pitch/hooks/useTeamPitchExpressInterest', () => ({
  useTeamPitchExpressInterest: () => ({}),
  PitchInterestType: {},
}));
jest.mock('@/services/demo-day/hooks/useDemoDayMode', () => ({ useDemoDayMode: () => 'active' }));
jest.mock('@/services/demo-day/hooks/useIsPrepDemoDay', () => ({ useIsPrepDemoDay: () => false }));
jest.mock('@/services/demo-day/hooks/useGetDemoDayState', () => ({ useGetDemoDayState: () => ({ data: undefined }) }));
jest.mock('@/services/demo-day/hooks/useReportAnalyticsEvent', () => ({
  useReportAnalyticsEvent: () => ({ mutate: jest.fn() }),
}));
jest.mock('@/analytics/team-pitch-engagement', () => ({
  useTeamEngagementAnalytics: () => ({ capture: { likeCompanyClicked: jest.fn() }, trackEngagement: () => null }),
}));
jest.mock('@/services/auth/store', () => ({ useCurrentUserStore: () => ({ currentUser: undefined }) }));
jest.mock('@/hooks/useCardVisibilityTracking', () => ({ useCardVisibilityTracking: () => ({ current: null }) }));
jest.mock('next/navigation', () => ({ useParams: () => ({}) }));
jest.mock('@/components/page/demo-day/FounderPendingView/components/ProfileSection/components/ProfileHeader', () => ({
  ProfileHeader: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
}));
jest.mock('@/components/page/demo-day/FounderPendingView/components/ProfileSection/components/ProfileContent', () => ({
  ProfileContent: () => null,
}));
jest.mock('@/components/page/demo-day/DemoDayActionButtons', () => ({ DemoDayActionButtons: () => null }));
jest.mock('@/components/page/demo-day/GiveFeedbackModal', () => ({ GiveFeedbackModal: () => null }));

const mockToggleSaved = jest.fn();
jest.mock('@/services/jobs/hooks/savedJobs/useToggleSavedJob', () => ({
  useToggleSavedJob: () => ({ mutate: mockToggleSaved }),
}));
jest.mock('@/components/core/login/utils', () => ({ useLoginRedirect: () => jest.fn() }));

import { TeamProfileCard } from '@/components/page/demo-day/ActiveView/components/TeamsList/components/TeamProfileCard/TeamProfileCard';
import { SaveRoleButton } from '@/components/page/jobs/TeamGroupCard/component/ReferRoleRow/components/SaveRoleButton';
import type { TeamProfile } from '@/services/demo-day/hooks/useGetTeamsList';
import type { IJobRole } from '@/types/jobs.types';

/* LAB-3481: a Save control with a visible label keeps its width; the icon-only Save stays icon only. */
const positions = (el: Element) => Array.from(el.querySelectorAll('[data-pos]')).map((l) => l.getAttribute('data-pos'));

it('the Demo Day Save and Unsave share one cell, with their icons, in the same button', () => {
  const team = {
    uid: 'fp-1',
    saved: false,
    team: { name: 'Mock Team', industryTags: [] },
    founders: [],
  } as unknown as TeamProfile;
  const { rerender } = render(<TeamProfileCard team={team} />);
  const button = screen.getByRole('button', { name: 'Save' });
  expect(positions(button)).toEqual(['active', 'after']);
  expect(button.querySelectorAll('svg')).toHaveLength(2);

  fireEvent.click(button);
  expect(mockSaveTeam).toHaveBeenCalledWith(
    expect.objectContaining({ teamFundraisingProfileUid: 'fp-1', isSaved: false }),
  );

  rerender(<TeamProfileCard team={{ ...team, saved: true }} />);
  expect(screen.getByRole('button', { name: 'Unsave' })).toBe(button);
  expect(positions(button)).toEqual(['before', 'active']);
});

it('the icon-only job Save stays icon only, so its width does not change when it saves', () => {
  const role = { uid: 'role-1', roleTitle: 'Community Manager' } as IJobRole;
  const props = { role, teamId: 't1', source: 'job-board' as const, memberUid: 'm1' };
  const { rerender } = render(<SaveRoleButton {...props} saved={false} />);
  const button = screen.getByRole('button', { name: 'Save Community Manager' });
  const shape = () => ({
    text: button.textContent,
    svgs: button.querySelectorAll('svg').length,
    swap: positions(button),
  });
  expect(shape()).toEqual({ text: '', svgs: 1, swap: [] });

  rerender(<SaveRoleButton {...props} saved />);
  expect(screen.getByRole('button', { name: 'Unsave Community Manager' })).toBe(button);
  expect(button).toHaveAttribute('aria-pressed', 'true');
  expect(shape()).toEqual({ text: '', svgs: 1, swap: [] });
});
