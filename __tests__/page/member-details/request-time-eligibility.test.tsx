/**
 * LAB-3400: "Request time" shows only to a signed-in visitor who is not the member, not an admin, has
 * oh.demand.write and cannot request an intro, on a member with no Office hours link.
 */
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { IMember } from '@/types/members.types';
import { IUserInfo } from '@/types/shared.types';

import { RequestTimeSection } from '@/components/page/member-details/OfficeHoursDetails/components/RequestTimeSection';

const mockAccess = jest.fn();
const mockIntro = jest.fn();
jest.mock('@/services/access-control/hooks/useOfficeHoursAccess', () => ({
  useOfficeHoursAccess: () => mockAccess(),
}));
jest.mock('@/services/intro-requests/hooks/useIntroRequestEligibility', () => ({
  useIntroRequestEligibility: () => mockIntro(),
}));
jest.mock('@/services/time-requests/hooks/useCreateTimeRequest', () => ({
  useCreateTimeRequest: () => ({ mutate: jest.fn(), isPending: false }),
}));

const member = { id: 'm1', name: 'Maya Chen', officeHours: null } as unknown as IMember;
const visitor = { uid: 'viewer-uid' } as IUserInfo;
const owner = { uid: 'm1' } as IUserInfo;
const admin = {
  uid: 'admin-uid',
  rbac: { effectivePermissions: [{ code: 'directory.admin.full' }] },
} as unknown as IUserInfo;

function renderSection(input: { userInfo?: IUserInfo | null; target?: IMember } = {}) {
  const { userInfo = visitor, target = member } = input;
  render(<RequestTimeSection member={target} userInfo={userInfo} />);
}

const requestTime = () => screen.queryByRole('button', { name: /Request time/ });

describe('RequestTimeSection eligibility', () => {
  beforeEach(() => {
    mockAccess.mockReturnValue({ canRequestDemand: true, isLoading: false });
    mockIntro.mockReturnValue({ canRequest: false, isResolved: true });
  });

  it('shows Request time and the lede to an eligible visitor', () => {
    renderSection();

    expect(requestTime()).toBeInTheDocument();
    expect(screen.getByText('Office Hours')).toBeInTheDocument();
    expect(
      screen.getByText("Maya hasn't set up office hours yet. Ask for a time, and we'll email Maya your note."),
    ).toBeInTheDocument();
  });

  it('shows nothing on the member’s own profile', () => {
    renderSection({ userInfo: owner });

    expect(requestTime()).not.toBeInTheDocument();
  });

  it('shows nothing to a directory admin', () => {
    renderSection({ userInfo: admin });

    expect(requestTime()).not.toBeInTheDocument();
  });

  it('shows nothing to a signed-out visitor', () => {
    renderSection({ userInfo: null });

    expect(requestTime()).not.toBeInTheDocument();
  });

  it('shows nothing to a visitor who can request an intro', () => {
    mockIntro.mockReturnValue({ canRequest: true, isResolved: true });
    renderSection();

    expect(requestTime()).not.toBeInTheDocument();
  });

  it('shows nothing to a visitor without oh.demand.write', () => {
    mockAccess.mockReturnValue({ canRequestDemand: false, isLoading: false });
    renderSection();

    expect(requestTime()).not.toBeInTheDocument();
  });

  it('shows nothing when the member has an Office hours link', () => {
    renderSection({ target: { ...member, officeHours: 'https://calendly.com/maya' } as IMember });

    expect(requestTime()).not.toBeInTheDocument();
  });

  it('waits until intro eligibility is known', () => {
    mockIntro.mockReturnValue({ canRequest: false, isResolved: false });
    renderSection();

    expect(requestTime()).not.toBeInTheDocument();
  });

  it('waits while access is loading', () => {
    mockAccess.mockReturnValue({ canRequestDemand: true, isLoading: true });
    renderSection();

    expect(requestTime()).not.toBeInTheDocument();
  });
});
