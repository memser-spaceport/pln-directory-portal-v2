'use client';

import { IMember } from '@/types/members.types';

import { RequestIntroEntry } from '@/components/page/intro-request/RequestIntroEntry';

import { useShowRequestIntro } from './useShowRequestIntro';

interface Props {
  member: IMember;
  offerBooking: boolean;
  className?: string;
}

export function MemberContactAction(props: Props) {
  const { member, offerBooking, className } = props;
  const showRequestIntro = useShowRequestIntro({ member, offerBooking });

  if (!showRequestIntro) {
    return null;
  }

  return (
    <RequestIntroEntry
      type="MEMBER"
      targetId={member.id}
      targetName={member.name}
      className={className}
      showAskAgent={false}
    />
  );
}
