'use client';

import clsx from 'clsx';

import {
  DetailsSection,
  DetailsSectionGreyContentContainer,
  DetailsSectionHeader,
} from '@/components/common/profile/DetailsSection';

import { aiSummaryFor, cvSummaryFor } from './cvSummaries';
import type { PoolCandidate } from './candidatePool';
import s from './CvSummary.module.scss';
import dd from '@/components/page/demo-day/ActiveView/components/TeamsList/components/TeamProfileCard/TeamProfileCard.module.scss';

/** The three points, the same list in both hosts. */
function Points({ points }: { points: string[] }) {
  return (
    <ul className={s.points}>
      {points.map((p) => (
        <li key={p}>{p}</li>
      ))}
    </ul>
  );
}

/**
 * **The row's brief** (LAB-3740, 2026-12-21 standup): one sentence of key skills and experience under the
 * role line, so a lead scanning Candidates reads what each person does before opening anyone. Two lines at
 * most. Nothing when there is no source.
 * 2026-12-22 (Polina): no "AI summary · From CV" label on the row, just the sentence. The candidate's page
 * still titles its section "AI summary".
 */
export function AiBrief({ candidate }: { candidate: PoolCandidate }) {
  const summary = aiSummaryFor(candidate.id);
  if (!summary) return null;
  return <p className={s.brief}>{summary.brief}</p>;
}

/**
 * **AI summary as a profile section** (2026-12-21): under Job search on a candidate's page, where a lead
 * decides whether to read the whole CV. The title says AI (design-thinking lesson 38) and where it came
 * from; the header's action opens the full CV. The row also shows a profile summary when there is no CV;
 * the page does not, because the Bio right above already says it.
 */
export function CvSummarySection({ candidate, onOpenCv }: { candidate: PoolCandidate; onOpenCv?: () => void }) {
  const summary = aiSummaryFor(candidate.id);
  // From the profile it would repeat the Bio section right above it, so the page shows only a CV summary.
  if (!summary || summary.source !== 'cv') return null;
  return (
    <DetailsSection>
      <DetailsSectionHeader title="AI summary">
        {/* 2026-12-22 ("CV button is not visible enough"): the rows' own outlined CV button (Demo Day's
            secondaryButton) with the document icon, not a header text link. */}
        {onOpenCv && (
          <button type="button" className={dd.secondaryButton} onClick={onOpenCv}>
            <DocIcon /> Read the full CV
          </button>
        )}
      </DetailsSectionHeader>
      <DetailsSectionGreyContentContainer>
        <p className={s.sectionSource}>
          Key skills and experience, written by AI from the CV
        </p>
        <Points points={summary.points} />
      </DetailsSectionGreyContentContainer>
    </DetailsSection>
  );
}

/**
 * **The same summary in the CV viewer**, above the page: a lead skimming CVs with previous/next reads the
 * three points first and scrolls into the document only when they want the detail.
 */
export function CvSummaryCard({ candidate, className }: { candidate: PoolCandidate; className?: string }) {
  const summary = cvSummaryFor(candidate.id);
  if (!summary) return null;
  return (
    <section className={clsx(s.card, className)} aria-labelledby={`cv-summary-${candidate.id}`}>
      <h3 id={`cv-summary-${candidate.id}`} className={s.cardTitle}>
        AI summary of the CV
      </h3>
      <Points points={summary.points} />
    </section>
  );
}

/** The rows' document icon, so "Read the full CV" looks like the CV button on the Candidates list. */
const DocIcon = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path
      d="M9.5 1.75H4.25A1.5 1.5 0 0 0 2.75 3.25v9.5a1.5 1.5 0 0 0 1.5 1.5h7.5a1.5 1.5 0 0 0 1.5-1.5V5L9.5 1.75Z"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M9.5 1.75V5h3.25M5.5 8.5h5M5.5 11h3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);
