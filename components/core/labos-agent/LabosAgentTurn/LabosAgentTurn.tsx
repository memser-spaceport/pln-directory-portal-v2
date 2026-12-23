'use client';

import clsx from 'clsx';
import { type ReactNode, useMemo, useRef, useState } from 'react';

import { Button } from '@/components/common/Button';
import { Markdown } from '@/components/common/Markdown';
import { LABOS_AGENT_CANDIDATE_TEXT } from '@/services/labos-agent/constants';
import type { LabosAgentTurn as Turn } from '@/services/labos-agent/hooks/useLabosAgentChat';
import { isDailyLimit } from '@/services/labos-agent/labos-agent.rate-limit';
import { visibleWebSources } from '@/services/labos-agent/labos-agent.source-dedupe';
import type { LabosAgentDecision } from '@/types/labos-agent.types';

import { LabosAgentActionCard } from '../LabosAgentActionCard/LabosAgentActionCard';
import { LabosAgentDraftCard } from '../LabosAgentDraftCard/LabosAgentDraftCard';
import { LabosAgentSources } from '../LabosAgentSources/LabosAgentSources';

import s from './LabosAgentTurn.module.scss';

interface LabosAgentTurnProps {
  turn: Turn;
  /** True while any turn is working: follow-ups and Retry wait. */
  busy: boolean;
  onFollowUp: (text: string) => void;
  onRetry: (turnId: string) => void;
  /** Confirm or Cancel on one of the turn's action cards (C2). */
  onDecide: (turnId: string, proposalId: string, decision: LabosAgentDecision) => void;
  /** S3 intro draft cards. Absent: the turn shows no draft cards. */
  onDraftEdit?: (turnId: string, draftId: string, text: string) => void;
  onDraftSend?: (turnId: string, draftId: string) => void;
  onDraftCancel?: (turnId: string, draftId: string) => void;
  /** LAB-3362: the draft cards that a newer draft replaced (`replacedDraftIds`). */
  replacedDrafts?: ReadonlySet<string>;
  /** LAB-3297: the member opened a source. `position` 1 is the first source in the list. */
  onSourceClick?: (sourceType: 'labos' | 'web', position: number) => void;
  /** LAB-3485: the member opened the sources list. `sourceCount` is the number on the pill (the rows of the list). */
  onSourcesOpen?: (sourceCount: number) => void;
  /** LAB-3457: AI agent chat's block under the answer (an old AI search turn's directory results). */
  afterAnswer?: ReactNode;
  /**
   * LAB-3783: an answer about a candidate. It comes from a CV that a stranger wrote, so it is text only: no links,
   * images or sources. It has Copy, for the drafted message. Never add thumbs or other feedback here: the feedback
   * API stores the question and the answer, and a candidate chat must not be stored.
   */
  aboutCandidate?: boolean;
}

/** Copy, under a finished answer about a candidate (prototype `poolAgent.tsx` `MessageDraft`). */
function CopyAnswer({ getText }: { getText: () => string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className={s.actions}>
      <Button
        size="xs"
        style="border"
        variant="neutral"
        onClick={() => {
          navigator.clipboard?.writeText(getText()).then(
            () => setCopied(true),
            () => undefined,
          );
        }}
      >
        {copied ? LABOS_AGENT_CANDIDATE_TEXT.copied : LABOS_AGENT_CANDIDATE_TEXT.copy}
      </Button>
    </div>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden className={s.stepCheck}>
      <path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * One answer from the agent (from home-v2-b's AgentPanel turn): the steps while it works, then the streamed Markdown
 * answer, a pill with the LabOS items and web pages it used (LAB-3485), and its follow-up questions. A hard error or
 * a stall shows a message and Retry (not the daily limit, LAB-3358). A finished answer shows one action card per proposed edit (S2) and one draft
 * card per intro draft (S3).
 */
export function LabosAgentTurn({
  turn,
  busy,
  onFollowUp,
  onRetry,
  onDecide,
  onDraftEdit,
  onDraftSend,
  onDraftCancel,
  replacedDrafts,
  onSourceClick,
  onSourcesOpen,
  afterAnswer,
  aboutCandidate = false,
}: LabosAgentTurnProps) {
  const answerRef = useRef<HTMLDivElement>(null);
  const [showSteps, setShowSteps] = useState(false);
  // The service drops a web page that a ref already links to; this guard keeps a turn from any other path (a restored
  // or older turn) to the same rule, so the pill counts exactly the rows it lists.
  const webSources = useMemo(() => visibleWebSources(turn.sources, turn.sourceRefs), [turn.sources, turn.sourceRefs]);
  const working = turn.status === 'working';
  const thinking = working && !turn.content;
  const seconds = turn.endedAt ? Math.max(1, Math.round((turn.endedAt - turn.startedAt) / 1000)) : 0;
  const stepsOpen = thinking || showSteps;
  // LAB-3358: a retry after the daily limit fails the same way, so that turn has no Retry.
  const canRetry = turn.status === 'stalled' || (turn.status === 'error' && !isDailyLimit(turn.error));

  return (
    <div className={s.agentTurn} aria-busy={working}>
      {thinking ? (
        <div className={s.workingLine} role="status">
          <span className={s.spinner} aria-hidden />
          Working
        </div>
      ) : (
        turn.steps.length > 0 && (
          <button
            type="button"
            className={s.workedToggle}
            aria-expanded={showSteps}
            onClick={() => setShowSteps((v) => !v)}
          >
            {working ? 'Working' : turn.restored ? 'Worked' : `Worked for ${seconds}s`} · {turn.steps.length}{' '}
            {turn.steps.length === 1 ? 'step' : 'steps'}
            <svg viewBox="0 0 16 16" fill="none" aria-hidden className={s.caret}>
              <path
                d={showSteps ? 'M4 10l4-4 4 4' : 'M4 6l4 4 4-4'}
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )
      )}

      {stepsOpen && turn.steps.length > 0 && (
        <ol className={s.steps}>
          {turn.steps.map((label, i) => {
            const active = thinking && i === turn.steps.length - 1;
            return (
              <li key={`${i}-${label}`} className={clsx(s.step, active && s.stepActive)}>
                {active ? <span className={s.stepSpinner} aria-hidden /> : <Check />}
                {label}
              </li>
            );
          })}
        </ol>
      )}

      {turn.content && !aboutCandidate && <Markdown className={s.text}>{turn.content}</Markdown>}
      {turn.content && aboutCandidate && (
        <div ref={answerRef}>
          <Markdown className={s.text} textOnly>
            {turn.content}
          </Markdown>
        </div>
      )}
      {turn.status === 'done' && turn.content && aboutCandidate && (
        // The words on the screen, without the Markdown marks.
        <CopyAnswer getText={() => answerRef.current?.innerText?.trim() || turn.content} />
      )}

      {afterAnswer}

      {turn.status === 'done' &&
        turn.proposals.map((p) => (
          <LabosAgentActionCard
            key={p.proposalId}
            proposal={p}
            card={turn.cards[p.proposalId]}
            onDecide={(proposalId, decision) => onDecide(turn.id, proposalId, decision)}
          />
        ))}

      {turn.status === 'done' &&
        onDraftEdit &&
        onDraftSend &&
        onDraftCancel &&
        (turn.drafts ?? []).map((d) => (
          <LabosAgentDraftCard
            key={d.draftId}
            draft={d}
            card={turn.draftCards?.[d.draftId]}
            replaced={!!replacedDrafts?.has(d.draftId)}
            onEdit={(draftId, text) => onDraftEdit(turn.id, draftId, text)}
            onSend={(draftId) => onDraftSend(turn.id, draftId)}
            onCancel={(draftId) => onDraftCancel(turn.id, draftId)}
          />
        ))}

      {/* LAB-3485: the sources as one pill under the answer and its cards, above the follow-ups. */}
      {!working && !aboutCandidate && (
        <LabosAgentSources
          sourceRefs={turn.sourceRefs}
          webSources={webSources}
          onSourceClick={onSourceClick}
          onOpen={onSourcesOpen}
        />
      )}

      {turn.status === 'error' && turn.error && (
        <p className={s.errorText} role="alert">
          {turn.error.message}
        </p>
      )}

      {canRetry && (
        <div className={s.actions}>
          <Button size="xs" style="border" variant="neutral" disabled={busy} onClick={() => onRetry(turn.id)}>
            Retry
          </Button>
        </div>
      )}

      {turn.status === 'stopped' && <p className={s.stopped}>Stopped</p>}

      {turn.status === 'done' && turn.followUpQuestions.length > 0 && (
        <div className={s.followUps}>
          {turn.followUpQuestions.map((q) => (
            <button key={q} type="button" className={s.followUp} disabled={busy} onClick={() => onFollowUp(q)}>
              {q}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
