import { IMember } from '@/types/members.types';
import { IUserInfo } from '@/types/shared.types';

import { isAdminUser } from '@/utils/user/isAdminUser';

import { useOfficeHoursAccess } from '@/services/access-control/hooks/useOfficeHoursAccess';
import { useIntroRequestEligibility } from '@/services/intro-requests/hooks/useIntroRequestEligibility';

interface Input {
  member: IMember;
  userInfo: IUserInfo | null;
}

export function useCanRequestTime(input: Input): boolean {
  const { member, userInfo } = input;
  const { canRequestDemand, isLoading } = useOfficeHoursAccess();
  const intro = useIntroRequestEligibility();
  const isVisitor = !!userInfo?.uid && userInfo.uid !== member.id && !isAdminUser(userInfo);

  // Wait for both answers, so Request time never flashes in for a viewer who gets "Request an intro".
  if (isLoading || !intro.isResolved) {
    return false;
  }

  return isVisitor && !member.officeHours && canRequestDemand && !intro.canRequest;
}
