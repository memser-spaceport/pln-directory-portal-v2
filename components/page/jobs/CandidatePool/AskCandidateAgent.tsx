'use client';

import clsx from 'clsx';

import { Button } from '@/components/common/Button';
import { AiSearchIcon } from '@/components/icons/AiSearchIcon';
import type { CandidatePoolItem } from '@/schema/candidate-pool';
import { useCandidatePoolAccess } from '@/services/jobs/hooks/useCandidatePool';
import { useLabosAgentAccess } from '@/services/labos-agent/hooks/useLabosAgentAccess';
import { useLabosAgentPageCandidate } from '@/services/labos-agent/hooks/useLabosAgentPageCandidate';
import { useOpenAgent } from '@/services/labos-agent/store';

import s from './CandidateProfileView.module.scss';

interface AskCandidateAgentProps {
  candidate: CandidatePoolItem;
  /** `candidate-page` also tells the agent who is open on the page, so the corner and an open panel follow. */
  entryPoint: 'candidate-page' | 'candidate-cv';
  /** Runs before the agent opens. */
  onBeforeOpen?: () => void;
  className?: string;
}

/**
 * "Ask the agent" about a candidate (LAB-3783). It shows only when the backend lets the agent read this person
 * (`agentAvailable`), the viewer can open the Candidates page, and the viewer has the agent. The backend checks all of
 * it again on every message.
 */
export function AskCandidateAgent(props: AskCandidateAgentProps) {
  return props.candidate.agentAvailable === true ? <AskAvailableCandidate {...props} /> : null;
}

function AskAvailableCandidate({ candidate, entryPoint, onBeforeOpen, className }: AskCandidateAgentProps) {
  const poolAccess = useCandidatePoolAccess();
  const hasAgent = useLabosAgentAccess();
  const openAgent = useOpenAgent();

  if (!poolAccess.data?.canAccess || !hasAgent) return null;

  return (
    <>
      <Button
        style="link"
        variant="primary"
        size="s"
        className={clsx(s.askAgent, className)}
        onClick={() => {
          onBeforeOpen?.();
          openAgent({
            context: { page: 'candidate', memberUid: candidate.uid, label: candidate.name, hasCv: candidate.hasCv },
            entryPoint,
            // Empty: it puts nothing in the composer, and moves the focus there when the panel is open already.
            prefill: '',
          });
        }}
      >
        <AiSearchIcon size={16} />
        Ask the agent
      </Button>
      {entryPoint === 'candidate-page' && <PageCandidate candidate={candidate} />}
    </>
  );
}

function PageCandidate({ candidate }: { candidate: CandidatePoolItem }) {
  useLabosAgentPageCandidate(candidate);
  return null;
}
