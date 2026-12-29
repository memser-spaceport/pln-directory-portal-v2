'use client';

import { useEffect, useRef, type RefObject } from 'react';
import clsx from 'clsx';

import { Button } from '@/components/common/Button';
import { AiSearchIcon } from '@/components/icons/AiSearchIcon';
import type { CandidatePoolItem } from '@/schema/candidate-pool';
import { useCandidatePoolAccess } from '@/services/jobs/hooks/useCandidatePool';
import { useLabosAgentAccess } from '@/services/labos-agent/hooks/useLabosAgentAccess';
import { candidateContext, useLabosAgentPageCandidate } from '@/services/labos-agent/hooks/useLabosAgentPageCandidate';
import { useLabosAgentStore, useOpenAgent } from '@/services/labos-agent/store';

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
  const buttonRef = useRef<HTMLButtonElement>(null);

  if (!poolAccess.data?.canAccess || !hasAgent) return null;

  return (
    <>
      <Button
        ref={buttonRef}
        style="link"
        variant="primary"
        size="s"
        className={clsx(s.askAgent, className)}
        onClick={() => {
          onBeforeOpen?.();
          openAgent({
            context: candidateContext(candidate),
            entryPoint,
            // Empty: it puts nothing in the composer, and moves the focus there when the panel is open already.
            prefill: '',
          });
        }}
      >
        <AiSearchIcon size={16} />
        Ask the agent
      </Button>
      {entryPoint === 'candidate-page' && <PageCandidate candidate={candidate} buttonRef={buttonRef} />}
    </>
  );
}

function PageCandidate({
  candidate,
  buttonRef,
}: {
  candidate: CandidatePoolItem;
  buttonRef: RefObject<HTMLButtonElement | null>;
}) {
  useLabosAgentPageCandidate(candidate);
  const isOpen = useLabosAgentStore((st) => st.isOpen);
  const wasOpen = useRef(isOpen);

  /* Focus goes back to the page's button when the panel closes and leaves focus nowhere, also for a panel opened from
     the CV window, which is gone by then. The corner does the same for a panel that it opened. */
  useEffect(() => {
    const closed = wasOpen.current && !isOpen;
    wasOpen.current = isOpen;
    if (!closed || !useLabosAgentStore.getState().session?.entryPoint.startsWith('candidate-')) return;
    const active = document.activeElement;
    // The page can be scrolled down to the CV: it stays there.
    if (!active || active === document.body) buttonRef.current?.focus({ preventScroll: true });
  }, [isOpen, buttonRef]);

  return null;
}
