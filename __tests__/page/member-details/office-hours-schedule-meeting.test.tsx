/**
 * LAB-3400: Schedule Meeting sits in the Office Hours section again, for a visitor with oh.demand.read on a member
 * with an Office hours link, and never on the member's own profile.
 */
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { IMember } from '@/types/members.types';
import { IUserInfo } from '@/types/shared.types';

import { OfficeHoursDetails } from '@/components/page/member-details/OfficeHoursDetails';

const mockAccess = jest.fn();
jest.mock('@/services/access-control/hooks/useOfficeHoursAccess', () => ({
  useOfficeHoursAccess: () => mockAccess(),
}));
jest.mock('@/services/members/hooks/useValidateOfficeHoursQuery', () => ({
  useValidateOfficeHoursQuery: () => ({ data: undefined }),
}));
jest.mock('@/components/page/member-details/hooks', () => ({
  useFixBrokenOfficeHoursLinkEventCapture: () => undefined,
  useBrokenOfficeHoursLinkBookAttemptEventCapture: () => ({ forceEditMode: false }),
}));
jest.mock('@/hooks/useMobileNavVisibility', () => ({ useMobileNavVisibility: () => undefined }));
jest.mock('@/analytics/members.analytics', () => ({
  useMemberAnalytics: () => ({ onAddOfficeHourClicked: jest.fn(), onEditOfficeHourClicked: jest.fn() }),
}));
jest.mock('@/components/page/member-details/components/OfficeHoursDialog', () => ({ OfficeHoursDialog: () => null }));
jest.mock(
  '@/components/page/member-details/OfficeHoursDetails/components/OfficeHoursView/components/ScheduleMeetingButton',
  () => ({ ScheduleMeetingButton: () => <button>Schedule Meeting</button> }),
);
jest.mock('@/components/page/member-details/OfficeHoursDetails/components/RequestTimeSection', () => ({
  RequestTimeSection: () => <button>Request time</button>,
}));

const member = {
  id: 'm1',
  name: 'Theresa',
  officeHours: 'https://calendly.com/theresa',
  ohInterest: ['a'],
  ohHelpWith: ['b'],
} as unknown as IMember;
const visitor = { uid: 'viewer-uid' } as IUserInfo;
const owner = { uid: 'm1' } as IUserInfo;

function renderDetails(input: { userInfo: IUserInfo; target?: IMember }) {
  const { userInfo, target = member } = input;
  render(<OfficeHoursDetails member={target} isLoggedIn userInfo={userInfo} />);
}

describe('Schedule Meeting in the Office Hours section', () => {
  beforeEach(() =>
    mockAccess.mockReturnValue({ canViewSupply: true, canSupply: true, canViewDemand: true, canRequestDemand: true }),
  );

  it('shows Schedule Meeting to a visitor who may book', () => {
    renderDetails({ userInfo: visitor });

    expect(screen.getByRole('button', { name: 'Schedule Meeting' })).toBeInTheDocument();
  });

  it('shows no Schedule Meeting on the member’s own profile', () => {
    renderDetails({ userInfo: owner });

    expect(screen.queryByRole('button', { name: 'Schedule Meeting' })).not.toBeInTheDocument();
  });

  it('shows no section to a visitor without oh.demand.read', () => {
    mockAccess.mockReturnValue({ canViewSupply: false, canSupply: false, canViewDemand: false });
    renderDetails({ userInfo: visitor });

    expect(screen.queryByRole('button', { name: 'Schedule Meeting' })).not.toBeInTheDocument();
  });

  it('hands a visitor on a member with no link to Request time', () => {
    renderDetails({ userInfo: visitor, target: { ...member, officeHours: null } as unknown as IMember });

    expect(screen.getByRole('button', { name: 'Request time' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Schedule Meeting' })).not.toBeInTheDocument();
  });
});
