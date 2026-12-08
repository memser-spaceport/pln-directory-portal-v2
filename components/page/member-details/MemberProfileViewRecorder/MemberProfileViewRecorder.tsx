'use client';

import { useEffect, useRef } from 'react';
import { recordMemberProfileView } from '@/services/members/memberProfileViews.service';

interface Props {
  profileUid: string;
}

/**
 * Records one profile view per load of a member's profile page (LAB-3546). Renders nothing. The ref keeps
 * Strict Mode's second effect run from posting again; another profile's uid posts for that profile.
 * Mounted for signed-in and signed-out visitors alike (LAB-3572). `recordMemberProfileView` sends nothing on the own
 * profile or for a signed-out visitor with no visitor id, and swallows every failure.
 */
export function MemberProfileViewRecorder({ profileUid }: Props) {
  const recordedFor = useRef<string | null>(null);

  useEffect(() => {
    if (recordedFor.current === profileUid) return;
    recordedFor.current = profileUid;
    void recordMemberProfileView(profileUid);
  }, [profileUid]);

  return null;
}

export default MemberProfileViewRecorder;
