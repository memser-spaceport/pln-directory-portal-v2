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
import cv from '@/components/common/profile/StoredCv/CvPreviewModal.module.scss';
import { useStoredCv } from '@/services/members/hooks/useStoredCv';
import type { CandidatePoolItem } from '@/schema/candidate-pool';

import pane from './CandidateProfileView.module.scss';
import s from './CandidateCvModal.module.scss';

const CvPdfPage = dynamic(() => import('@/components/common/profile/StoredCv/CvPdfPage'), { ssr: false });

const PAGE_WIDTH = 640;

export function CandidateCvModal({
  people,
  openId,
  onOpen,
  onClose,
  onReachOut,
  steppingEnabled = true,
}: {
  people: CandidatePoolItem[];
  openId: string | null;
  onOpen: (uid: string) => void;
  onClose: () => void;
  onReachOut: (candidate: CandidatePoolItem) => void;
  steppingEnabled?: boolean;
}) {
  const position = people.findIndex((person) => person.uid === openId);
  const candidate = position >= 0 ? people[position] : null;
  const prev = position > 0 ? people[position - 1] : null;
  const next = position >= 0 && position < people.length - 1 ? people[position + 1] : null;
  const stored = useStoredCv(candidate?.uid);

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

  return (
    <Modal isOpen={!!candidate} onClose={onClose} ariaLabelledBy="candidate-cv-title" lockScroll>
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
            <Button style="border" variant="primary" size="s" onClick={() => onReachOut(candidate)}>
              Reach out
            </Button>
          </div>
          <div className={cv.page}>
            {stored.data?.url ? (
              <CvPdfPage
                key={candidate.uid}
                url={stored.data.url}
                width={PAGE_WIDTH}
                pages="all"
                fallback={<p className={cv.loading}>Loading…</p>}
              />
            ) : (
              <p className={cv.loading}>{stored.isLoading ? 'Loading…' : 'This CV could not be loaded.'}</p>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
