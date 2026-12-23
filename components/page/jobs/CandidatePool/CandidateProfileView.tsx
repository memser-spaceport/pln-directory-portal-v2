'use client';

import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';

import { useJobsAnalytics } from '@/analytics/jobs.analytics';
import { Button } from '@/components/common/Button';
import btn from '@/components/common/Button/Button.module.scss';
import {
  DetailsSection,
  DetailsSectionGreyContentContainer,
  DetailsSectionHeader,
} from '@/components/common/profile/DetailsSection';
import { CvFileCard } from '@/components/common/profile/StoredCv';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';
import { CaretRightIcon } from '@/components/icons/CaretRightIcon';
import { EnvelopeIcon } from '@/components/icons/EnvelopeIcon';
import { MemberProfilePane } from '@/components/page/team-details/TeamApplicants/components/ApplicantPane';
import back from '@/components/ui/BackButton/BackButton.module.scss';
import { toast } from '@/components/core/ToastContainer';
import type { CandidatePoolItem } from '@/schema/candidate-pool';
import { jobSearchStatusDisplayLabel } from '@/services/jobs/job-board-viewer';
import { useReachOutToCandidate } from '@/services/jobs/hooks/useCandidatePool';
import { useStoredCv } from '@/services/members/hooks/useStoredCv';
import { formatRelativeDays } from '@/utils/jobs.utils';

import { AskCandidateAgent } from './AskCandidateAgent';
import { CandidateCvModal } from './CandidateCvModal';
import { CvSummarySection } from './CvSummary';
import { ReachOutModal } from './ReachOutModal';
import s from './CandidateProfileView.module.scss';

export function CandidateProfileView({
  shown,
  candidate,
  onOpen,
  onBack,
}: {
  shown: CandidatePoolItem[];
  candidate: CandidatePoolItem;
  onOpen: (uid: string) => void;
  onBack: () => void;
}) {
  const position = shown.findIndex((item) => item.uid === candidate.uid);
  const prev = position > 0 ? shown[position - 1] : null;
  const next = position >= 0 && position < shown.length - 1 ? shown[position + 1] : null;
  const [reachOut, setReachOut] = useState(false);
  const [cvOpen, setCvOpen] = useState(false);
  // A new key drops the CV window with no fade, so it does not show over the agent panel that opens.
  const [cvWindowKey, setCvWindowKey] = useState(0);
  const reachOutMutation = useReachOutToCandidate();
  const analytics = useJobsAnalytics();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [candidate.uid]);

  // Stepping in the CV window changes the profile under it, which nobody sees until the window closes.
  const reportedUid = useRef<string | null>(null);
  useEffect(() => {
    if (cvOpen || reportedUid.current === candidate.uid) return;
    reportedUid.current = candidate.uid;
    analytics.onJobCandidatesPoolProfileOpened({ member_uid: candidate.uid });
    // `useJobsAnalytics` returns a new object each render. The event is once per person.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidate.uid, cvOpen]);

  const send = (_person: CandidatePoolItem, message: string) => {
    reachOutMutation.mutate(
      { memberUid: candidate.uid, message },
      {
        onSuccess: () => {
          analytics.onJobCandidatesPoolReachOutSent({ member_uid: candidate.uid });
          setReachOut(false);
          toast.success(`Message sent to ${candidate.name.split(' ')[0]}.`);
        },
        onError: () => toast.error('The message could not be sent.'),
      },
    );
  };

  return (
    <div className={s.page}>
      <button type="button" className={clsx(back.backBtn, s.back)} onClick={onBack}>
        <BackIcon /> Back to candidates
      </button>
      <div className={s.paneBar}>
        <div className={s.paneNav}>
          <button
            type="button"
            className={clsx(btn.root, btn.small, btn.border, btn.neutral, s.stepBtn)}
            onClick={() => prev && onOpen(prev.uid)}
            disabled={!prev}
            aria-label="Previous candidate"
          >
            <CaretLeftIcon width={16} height={16} />
          </button>
          <button
            type="button"
            className={clsx(btn.root, btn.small, btn.border, btn.neutral, s.stepBtn)}
            onClick={() => next && onOpen(next.uid)}
            disabled={!next}
            aria-label="Next candidate"
          >
            <CaretRightIcon width={16} height={16} />
          </button>
          <span className={s.position}>
            {Math.max(position, 0) + 1} of {shown.length}
          </span>
        </div>
        <div className={s.paneActions}>
          <AskCandidateAgent candidate={candidate} entryPoint="candidate-page" />
          <Button style="fill" variant="primary" size="xs" className={s.reachOut} onClick={() => setReachOut(true)}>
            <EnvelopeIcon size={16} /> Reach out
          </Button>
        </div>
      </div>
      <MemberProfilePane
        memberUid={candidate.uid}
        isLoggedIn
        officeHours={false}
        requestIntro={false}
        section={
          <>
            <JobSearchSection candidate={candidate} />
            <CvSummarySection
              candidate={candidate}
              onOpenCv={() => {
                analytics.onJobCandidatesPoolCvOpened({ member_uid: candidate.uid });
                setCvOpen(true);
              }}
            />
          </>
        }
      />
      {/* Stepping in the window steps the page under it too, so closing it shows the person last read. */}
      <CandidateCvModal
        key={cvWindowKey}
        people={shown.filter((item) => item.hasCv)}
        openId={cvOpen ? candidate.uid : null}
        onOpen={onOpen}
        onClose={() => setCvOpen(false)}
        onReachOut={() => {
          setCvOpen(false);
          setReachOut(true);
        }}
        onAskAgent={() => {
          setCvOpen(false);
          setCvWindowKey((key) => key + 1);
        }}
      />
      <ReachOutModal
        candidate={reachOut ? candidate : null}
        pending={reachOutMutation.isPending}
        onClose={() => setReachOut(false)}
        onSend={send}
      />
    </div>
  );
}

function JobSearchSection({ candidate }: { candidate: CandidatePoolItem }) {
  const stored = useStoredCv(candidate.hasCv ? candidate.uid : undefined);
  const joined = formatRelativeDays(candidate.joinedAt);

  return (
    <DetailsSection>
      <DetailsSectionHeader title="Job search">
        {joined && <span>Joined {joined}</span>}
      </DetailsSectionHeader>
      <DetailsSectionGreyContentContainer>
        {candidate.jobSearchStatus && (
          <p className={s.searchFacts}>
            <span className={s.status}>{jobSearchStatusDisplayLabel(candidate.jobSearchStatus)}</span>
          </p>
        )}
        {stored.data?.url && (
          <div className={s.cv}>
            <CvFileCard cv={stored.data} />
          </div>
        )}
      </DetailsSectionGreyContentContainer>
    </DetailsSection>
  );
}

function BackIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M11 14L5 8L11 2" stroke="#5E718D" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
