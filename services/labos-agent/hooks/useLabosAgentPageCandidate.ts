'use client';

import { useEffect } from 'react';

import type { CandidatePoolItem } from '@/schema/candidate-pool';
import type { LabosAgentCandidateContext } from '@/types/labos-agent.types';

import { useLabosAgentStore } from '../store';

type Candidate = Pick<CandidatePoolItem, 'uid' | 'name' | 'hasCv' | 'agentReadsCv'>;

/** What the agent opens on for this person. The button and the page use it, so both show the same new chat. */
export const candidateContext = ({ uid, name, hasCv, agentReadsCv }: Candidate): LabosAgentCandidateContext => ({
  page: 'candidate',
  memberUid: uid,
  label: name,
  hasCv,
  readsCv: agentReadsCv === true,
});

/**
 * LAB-3783: the Candidates page tells the agent which person is open (a query param, so `useLabosAgentFollowPage` does
 * not see it). Another person, or leaving the page, drops the chat about the last one and stops its answer.
 */
export function useLabosAgentPageCandidate(candidate: Candidate) {
  const { uid, name, hasCv, agentReadsCv } = candidate;
  const setPageCandidate = useLabosAgentStore((s) => s.actions.setPageCandidate);

  useEffect(() => {
    setPageCandidate(candidateContext({ uid, name, hasCv, agentReadsCv }));
  }, [uid, name, hasCv, agentReadsCv, setPageCandidate]);

  // Its own effect: a step goes from one person to the next, with no moment in between on the member's normal chat.
  useEffect(() => () => setPageCandidate(null), [setPageCandidate]);
}
