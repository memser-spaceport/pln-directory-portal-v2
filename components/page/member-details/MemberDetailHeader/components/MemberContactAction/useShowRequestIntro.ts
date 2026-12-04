import { IMember } from '@/types/members.types';

import { useOfficeHoursAccess } from '@/services/access-control/hooks/useOfficeHoursAccess';

interface Input {
  member: IMember;
  offerBooking: boolean;
}

export function useShowRequestIntro(input: Input): boolean {
  const { member, offerBooking } = input;
  const { canViewDemand, isLoading } = useOfficeHoursAccess();

  if (!offerBooking || !member.officeHours) {
    return true;
  }

  // Wait for access before choosing, so an intro never flashes in while the Office Hours section offers Schedule Meeting.
  if (isLoading) {
    return false;
  }

  return !canViewDemand;
}
