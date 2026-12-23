'use client';

import { useEffect } from 'react';

import { useLabosAgentStore } from '../store';

/**
 * LAB-3783: the Candidates page tells the agent which person is open (a query param, so `useLabosAgentFollowPage` does
 * not see it). Another person, or leaving the page, drops the chat about the last one and stops its answer.
 */
export function useLabosAgentPageCandidate(candidate: { uid: string; name: string; hasCv: boolean }) {
  const { uid, name, hasCv } = candidate;
  const setPageCandidate = useLabosAgentStore((s) => s.actions.setPageCandidate);

  useEffect(() => {
    setPageCandidate({ page: 'candidate', memberUid: uid, label: name, hasCv });
  }, [uid, name, hasCv, setPageCandidate]);

  // Its own effect: a step goes from one person to the next, with no moment in between on the member's normal chat.
  useEffect(() => () => setPageCandidate(null), [setPageCandidate]);
}
