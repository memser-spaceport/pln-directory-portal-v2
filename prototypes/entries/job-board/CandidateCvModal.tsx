'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import clsx from 'clsx';

import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { CloseIcon } from '@/components/icons';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';
import { CaretRightIcon } from '@/components/icons/CaretRightIcon';
import btn from '@/components/common/Button/Button.module.scss';

// The stored-CV preview's card and reader (refer-modal chrome, grey ground, the
// page drawn by react-pdf), so a CV reads the same here as on a profile.
import cv from '../profile-shared/StoredCv/CvPreviewModal.module.scss';
import page from '../team-profile/TeamCandidatesPage.module.scss';

import { AgentMark } from '../agent/AgentMark';
import { candidateCvUrl } from './candidateCv';
import { CvSummaryCard } from './CvSummary';
import type { PoolCandidate } from './candidatePool';
import s from './CandidatePoolPage.module.scss';

const CvPdfPage = dynamic(() => import('../profile-shared/StoredCv/CvPdfPage'), { ssr: false });

const PAGE_WIDTH = 640;

/**
 * **Quick CV** (standup 2026-12-14): the CV on top of the list, with previous
 * and next, so a recruiter can skim one, move on, and only open a profile or
 * reach out when someone is worth it. Demo Day's one-page pitch viewer is the
 * model for the skim; the card is the stored-CV preview the product already
 * has. Steps only through people in the current list who have a CV, in the
 * list's order. ← and → keys step too.
 */
export function CandidateCvModal({
  people,
  openId,
  onOpen,
  onClose,
  onReachOut,
  onAskAgent,
}: {
  /** The current list, filtered to people with a CV. */
  people: PoolCandidate[];
  openId: string | null;
  onOpen: (id: string) => void;
  onClose: () => void;
  onReachOut: (c: PoolCandidate) => void;
  /** Opens the candidate's page with the agent reading it (a dialog blocks the agent, so the CV closes). */
  onAskAgent: (c: PoolCandidate) => void;
}) {
  const position = people.findIndex((p) => p.id === openId);
  const c = position >= 0 ? people[position] : null;
  const prev = position > 0 ? people[position - 1] : null;
  const next = position >= 0 && position < people.length - 1 ? people[position + 1] : null;

  useEffect(() => {
    if (!c) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && prev) onOpen(prev.id);
      if (e.key === 'ArrowRight' && next) onOpen(next.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [c, prev, next, onOpen]);

  const url = c ? candidateCvUrl(c) : undefined;

  return (
    <Modal isOpen={!!c} onClose={onClose} ariaLabelledBy="candidate-cv-title" lockScroll>
      {c && (
        <div className={cv.modal}>
          <Button style="link" variant="neutral" className={cv.closeButton} onClick={onClose} aria-label="Close CV">
            <CloseIcon />
          </Button>
          <div className={cv.head}>
            <h2 id="candidate-cv-title" className={cv.title}>
              {c.name}
            </h2>
            <p className={cv.meta}>
              {c.title} · {c.location}
            </p>
          </div>
          <div className={s.cvBar}>
            <div className={page.paneNav}>
              <button
                type="button"
                className={clsx(btn.root, btn.small, btn.border, btn.neutral, page.stepBtn)}
                onClick={() => prev && onOpen(prev.id)}
                disabled={!prev}
                aria-label="Previous CV"
              >
                <CaretLeftIcon width={16} height={16} />
              </button>
              <button
                type="button"
                className={clsx(btn.root, btn.small, btn.border, btn.neutral, page.stepBtn)}
                onClick={() => next && onOpen(next.id)}
                disabled={!next}
                aria-label="Next CV"
              >
                <CaretRightIcon width={16} height={16} />
              </button>
              <span className={page.position}>
                {position + 1} of {people.length}
              </span>
            </div>
            <div className={s.cvBarActions}>
              <Button style="link" variant="primary" size="s" className={s.askAgent} onClick={() => onAskAgent(c)}>
                <AgentMark size={16} />
                Ask the agent
              </Button>
              <Button style="border" variant="primary" size="s" onClick={() => onReachOut(c)}>
                Reach out
              </Button>
            </div>
          </div>
          <CvSummaryCard key={c.id} candidate={c} className={s.cvSummary} />
          <div className={cv.page}>
            {url && (
              <CvPdfPage
                key={c.id}
                url={url}
                width={PAGE_WIDTH}
                pages="all"
                fallback={<p className={cv.loading}>Loading…</p>}
              />
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
