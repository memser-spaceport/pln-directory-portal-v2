/**
 * LAB-3400: the member page header holds only "Request an intro". Where the viewer can book the member's office
 * hours, Schedule Meeting sits in the Office Hours section and the header shows nothing.
 */
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { IMember } from '@/types/members.types';

import { MemberContactAction } from '@/components/page/member-details/MemberDetailHeader/components/MemberContactAction';

const mockAccess = jest.fn();
jest.mock('@/services/access-control/hooks/useOfficeHoursAccess', () => ({
  useOfficeHoursAccess: () => mockAccess(),
}));
jest.mock('@/components/page/intro-request/RequestIntroEntry', () => ({
  RequestIntroEntry: ({ showAskAgent }: { showAskAgent?: boolean }) => (
    <>
      <button>Request an intro</button>
      {showAskAgent !== false && <button>Ask the agent</button>}
    </>
  ),
}));

const withOfficeHours = { id: 'm1', name: 'Theresa', officeHours: 'https://calendly.com/t' } as IMember;
const withoutOfficeHours = { ...withOfficeHours, officeHours: null } as unknown as IMember;

function renderAction(member: IMember, offerBooking = true) {
  render(<MemberContactAction member={member} offerBooking={offerBooking} />);
}

describe('MemberContactAction', () => {
  beforeEach(() => mockAccess.mockReturnValue({ canViewDemand: true, isLoading: false }));

  it('shows nothing when the viewer can book the member in the Office Hours section', () => {
    renderAction(withOfficeHours);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows Request an intro when the member has no office hours', () => {
    renderAction(withoutOfficeHours);

    expect(screen.getByText('Request an intro')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ask the agent' })).not.toBeInTheDocument();
  });

  it('shows Request an intro when the viewer cannot book office hours', () => {
    mockAccess.mockReturnValue({ canViewDemand: false, isLoading: false });
    renderAction(withOfficeHours);

    expect(screen.getByText('Request an intro')).toBeInTheDocument();
  });

  it('shows Request an intro where booking is not offered', () => {
    renderAction(withOfficeHours, false);

    expect(screen.getByText('Request an intro')).toBeInTheDocument();
  });

  it('shows nothing while access is loading for a member with office hours', () => {
    mockAccess.mockReturnValue({ canViewDemand: false, isLoading: true });
    renderAction(withOfficeHours);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
