'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import clsx from 'clsx';
import { useMeasure } from 'react-use';

import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { CloseIcon } from '@/components/icons';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';
import { CaretRightIcon } from '@/components/icons/CaretRightIcon';
import btn from '@/components/common/Button/Button.module.scss';
import cv from '@/components/common/profile/StoredCv/CvPreviewModal.module.scss';
import { useStoredCv } from '@/services/members/hooks/useStoredCv';
import type { CandidatePoolItem } from '@/schema/candidate-pool';

import { AskCandidateAgent } from './AskCandidateAgent';
import { CvSummaryCard } from './CvSummary';
import pane from './CandidateProfileView.module.scss';
import s from './CandidateCvModal.module.scss';

const CvPdfPage = dynamic(() => import('@/components/common/profile/StoredCv/CvPdfPage'), { ssr: false });

async function downloadCv(url: string, fileName: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('download failed');
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}

export function CandidateCvModal({
  people,
  openId,
  onOpen,
  onClose,
  onReachOut,
  onAskAgent,
  steppingEnabled = true,
}: {
  people: CandidatePoolItem[];
  openId: string | null;
  onOpen: (uid: string) => void;
  onClose: () => void;
  onReachOut: (candidate: CandidatePoolItem) => void;
  /** Closes the window and shows the candidate's page, just before the agent opens: a dialog blocks the agent. */
  onAskAgent: (candidate: CandidatePoolItem) => void;
  steppingEnabled?: boolean;
}) {
  const position = people.findIndex((person) => person.uid === openId);
  const candidate = position >= 0 ? people[position] : null;
  const prev = position > 0 ? people[position - 1] : null;
  const next = position >= 0 && position < people.length - 1 ? people[position + 1] : null;
  const stored = useStoredCv(candidate?.uid);
  const [readerRef, { width: readerWidth }] = useMeasure<HTMLDivElement>();
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!candidate || !steppingEnabled) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
      if (event.key === 'ArrowLeft' && prev) onOpen(prev.uid);
      if (event.key === 'ArrowRight' && next) onOpen(next.uid);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [candidate, prev, next, onOpen, steppingEnabled]);

  const meta = [candidate?.title, candidate?.location].filter(Boolean).join(' · ');
  const fileName = stored.data?.fileName || candidate?.cvFileName || 'cv.pdf';

  const onDownload = () => {
    const url = stored.data?.url;
    if (!url || downloading) return;
    setDownloading(true);
    downloadCv(url, fileName)
      .catch(() => window.open(url, '_blank', 'noopener'))
      .finally(() => setDownloading(false));
  };

  return (
    <Modal isOpen={!!candidate} onClose={onClose} ariaLabelledBy="candidate-cv-title" lockScroll className={s.container}>
      {candidate && (
        <div className={cv.modal}>
          <Button style="link" variant="neutral" className={cv.closeButton} onClick={onClose} aria-label="Close CV">
            <CloseIcon />
          </Button>
          <div className={cv.head}>
            <h2 id="candidate-cv-title" className={cv.title}>
              {candidate.name}
            </h2>
            {meta && <p className={cv.meta}>{meta}</p>}
          </div>
          <div className={s.cvBar}>
            <div className={pane.paneNav}>
              <button
                type="button"
                className={clsx(btn.root, btn.small, btn.border, btn.neutral, pane.stepBtn)}
                onClick={() => prev && onOpen(prev.uid)}
                disabled={!prev}
                aria-label="Previous CV"
              >
                <CaretLeftIcon width={16} height={16} />
              </button>
              <button
                type="button"
                className={clsx(btn.root, btn.small, btn.border, btn.neutral, pane.stepBtn)}
                onClick={() => next && onOpen(next.uid)}
                disabled={!next}
                aria-label="Next CV"
              >
                <CaretRightIcon width={16} height={16} />
              </button>
              <span className={pane.position}>
                {position + 1} of {people.length}
              </span>
            </div>
            <div className={s.actions}>
              <AskCandidateAgent
                candidate={candidate}
                entryPoint="candidate-cv"
                className={s.askAgent}
                onBeforeOpen={() => onAskAgent(candidate)}
              />
              <Button
                style="border"
                variant="neutral"
                size="s"
                onClick={onDownload}
                disabled={!stored.data?.url || downloading}
              >
                Download CV
              </Button>
              <Button style="border" variant="primary" size="s" onClick={() => onReachOut(candidate)}>
                Reach out
              </Button>
            </div>
          </div>
          {/* The summary scrolls away with the document, so a phone keeps room for the CV. The key starts each person at the top. */}
          <div key={candidate.uid} className={cv.page}>
            <CvSummaryCard candidate={candidate} />
            <div ref={readerRef} className={cv.pageInner}>
              {stored.data?.url && readerWidth > 0 ? (
                <CvPdfPage
                  url={stored.data.url}
                  width={readerWidth}
                  pages="all"
                  fallback={<p className={cv.loading}>Loading…</p>}
                />
              ) : (
                <p className={cv.loading}>{stored.isLoading || stored.data?.url ? 'Loading…' : 'This CV could not be loaded.'}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
