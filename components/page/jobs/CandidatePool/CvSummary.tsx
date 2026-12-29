'use client';

import {
  DetailsSection,
  DetailsSectionGreyContentContainer,
  DetailsSectionHeader,
} from '@/components/common/profile/DetailsSection';
import dd from '@/components/page/demo-day/ActiveView/components/TeamsList/components/TeamProfileCard/TeamProfileCard.module.scss';
import type { CandidatePoolItem } from '@/schema/candidate-pool';

import { DocIcon } from './DocIcon';
import s from './CvSummary.module.scss';

/** Only a CV summary has points. One written from the bio shows on the row alone: the page already has the Bio. */
function cvPoints(candidate: CandidatePoolItem): string[] {
  return candidate.aiSummary?.source === 'cv' ? candidate.aiSummary.points : [];
}

function Points({ points }: { points: string[] }) {
  return (
    <ul className={s.points}>
      {points.map((point, index) => (
        <li key={index}>{point}</li>
      ))}
    </ul>
  );
}

/** The summary as a profile section, under Job search. */
export function CvSummarySection({ candidate, onOpenCv }: { candidate: CandidatePoolItem; onOpenCv: () => void }) {
  const points = cvPoints(candidate);
  if (points.length === 0) return null;

  return (
    <DetailsSection>
      <DetailsSectionHeader title="AI summary of the CV" className={s.header}>
        {candidate.hasCv && (
          <button type="button" className={dd.secondaryButton} onClick={onOpenCv}>
            <DocIcon /> Read the full CV
          </button>
        )}
      </DetailsSectionHeader>
      <DetailsSectionGreyContentContainer>
        <p className={s.sectionSource}>Key skills and experience, written by AI from the CV</p>
        <Points points={points} />
      </DetailsSectionGreyContentContainer>
    </DetailsSection>
  );
}

/** The same summary above the document in the CV window. */
export function CvSummaryCard({ candidate }: { candidate: CandidatePoolItem }) {
  const points = cvPoints(candidate);
  if (points.length === 0) return null;

  return (
    <section className={s.card} aria-labelledby="candidate-cv-summary-title">
      <h3 id="candidate-cv-summary-title" className={s.cardTitle}>
        AI summary of the CV
      </h3>
      <Points points={points} />
    </section>
  );
}
