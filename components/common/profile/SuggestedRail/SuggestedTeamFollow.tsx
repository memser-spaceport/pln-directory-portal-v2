'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { useFollowAnalytics } from '@/analytics/follow.analytics';
import { FollowButton } from '@/components/ui/FollowButton';
import { useCurrentUserStore } from '@/services/auth/store';
import { useFollowedTeamUids, useRememberTeamFollowed } from '@/services/follow/hooks/useFollowedTeamUids';
import { useFollowTeam } from '@/services/follow/hooks/useFollowTeam';

const SOURCE = 'profile-suggestions';

interface Props {
  teamUid: string;
  teamName: string;
  position: number;
}

/**
 * Follow on a suggested team: one-way, as on Home's Teams to follow. Signed out, a press opens login. The button keeps
 * its width between Follow and Following, so nothing moves when the member's follows arrive.
 */
export function SuggestedTeamFollow({ teamUid, teamName, position }: Props) {
  const router = useRouter();
  const { currentUser } = useCurrentUserStore();
  /* Every row reads the same query, so this is one request. Asked again on each mount: a follow made on that team's own
     page, on /teams or on Home does not reach this cache, and opening a suggestion and coming back is the usual path. */
  const { followedTeamUids } = useFollowedTeamUids({
    memberUid: currentUser?.uid,
    enabled: !!currentUser?.uid,
    refetchOnMount: 'always',
  });
  const rememberTeamFollowed = useRememberTeamFollowed(currentUser?.uid);
  const { mutate } = useFollowTeam();
  const { onTeamFollowed, onTeamFollowFailed } = useFollowAnalytics();
  const [justFollowed, setJustFollowed] = useState(false);

  const isFollowing = justFollowed || followedTeamUids.has(teamUid);

  const handleClick = () => {
    if (!currentUser) {
      router.push(`${window.location.pathname}${window.location.search}#login`, { scroll: false });
      return;
    }
    if (isFollowing) return;

    setJustFollowed(true);
    mutate(
      { teamUid, action: 'follow' },
      {
        onSuccess: (state) => {
          // followTeam returns null on a non-OK response instead of throwing.
          if (!state) {
            setJustFollowed(false);
            return;
          }
          rememberTeamFollowed(teamUid);
          onTeamFollowed({ teamUid, teamName, source: SOURCE, position });
        },
        onError: () => {
          setJustFollowed(false);
          onTeamFollowFailed({ teamUid, teamName, source: SOURCE, action: 'follow' });
        },
      },
    );
  };

  return (
    <FollowButton following={isFollowing} onClick={handleClick} name={teamName} size="compact" disabled={isFollowing} />
  );
}
