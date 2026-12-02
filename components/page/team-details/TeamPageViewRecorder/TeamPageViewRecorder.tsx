'use client';

import { useEffect, useRef } from 'react';
import { recordTeamView } from '@/services/teams/teamViews.service';

interface Props {
  teamUid: string;
}

/**
 * Records one team view per load of a team's profile page (LAB-3507). Renders nothing. The ref keeps
 * Strict Mode's second effect run from posting again; another team's uid posts for that team.
 * `recordTeamView` sends nothing without a session and swallows every failure.
 */
export function TeamPageViewRecorder({ teamUid }: Props) {
  const recordedFor = useRef<string | null>(null);

  useEffect(() => {
    if (recordedFor.current === teamUid) return;
    recordedFor.current = teamUid;
    void recordTeamView(teamUid);
  }, [teamUid]);

  return null;
}

export default TeamPageViewRecorder;
