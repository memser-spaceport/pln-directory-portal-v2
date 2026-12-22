'use client';

import clsx from 'clsx';

import { EnvelopeIcon } from '@/components/icons/EnvelopeIcon';
import { Tag } from '@/components/ui/Tag';
import dd from '@/components/page/demo-day/ActiveView/components/TeamsList/components/TeamProfileCard/TeamProfileCard.module.scss';
import type { CandidatePoolItem } from '@/schema/candidate-pool';
import { jobSearchStatusDisplayLabel } from '@/services/jobs/job-board-viewer';
import { formatRelativeDays } from '@/utils/jobs.utils';

import s from './CandidateRow.module.scss';

const yearsLabel = (years: number | null) => (years === null ? null : `${years} ${years === 1 ? 'yr' : 'yrs'}`);

export function CandidateRow({
  candidate,
  profileHref,
  onCv,
  onReachOut,
}: {
  candidate: CandidatePoolItem;
  /** Opens in a new tab, so the list keeps its place. */
  profileHref: string;
  onCv: (() => void) | null;
  onReachOut: () => void;
}) {
  const head = [candidate.title, candidate.company].filter(Boolean).join(' · ');
  const facts = [yearsLabel(candidate.years), candidate.location].filter(Boolean).join(' · ');
  const topSkills = candidate.skills.slice(0, 3);
  const more = candidate.skills.length - topSkills.length;
  const initial = candidate.name.trim().charAt(0).toUpperCase();

  return (
    <article
      className={clsx(dd.profileCard, s.row)}
      onClick={() => {
        // A drag that selects text to copy ends in a click. It must not open a tab.
        if (window.getSelection()?.toString()) return;
        window.open(profileHref, '_blank', 'noopener,noreferrer');
      }}
    >
      {candidate.imageUrl ? (
        <img className={s.photo} src={candidate.imageUrl} alt="" width={56} height={56} />
      ) : (
        <span className={clsx(s.photo, s.photoFallback)} aria-hidden>
          {initial}
        </span>
      )}
      <div className={s.rowMain}>
        <div className={s.rowHead}>
          <a
            href={profileHref}
            target="_blank"
            rel="noopener noreferrer"
            className={s.name}
            onClick={(event) => event.stopPropagation()}
          >
            {candidate.name}
          </a>
          {candidate.jobSearchStatus && (
            <span className={clsx(s.statusPill, candidate.jobSearchStatus === 'actively-looking' && s.statusActive)}>
              {jobSearchStatusDisplayLabel(candidate.jobSearchStatus)}
            </span>
          )}
        </div>
        {(head || facts) && (
          <p className={s.roleLine}>
            {head}
            {facts && <span className={s.facts}>{head ? ` · ${facts}` : facts}</span>}
          </p>
        )}
        {topSkills.length > 0 && (
          <div className={s.skills}>
            {topSkills.map((skill) => (
              <Tag key={skill} value={skill} variant="secondary" />
            ))}
            {more > 0 && <span className={s.moreSkills}>+{more}</span>}
          </div>
        )}
      </div>
      <div className={s.rowSide}>
        <span className={s.joined}>Joined {formatRelativeDays(candidate.joinedAt)}</span>
        <div className={s.rowActions} onClick={(event) => event.stopPropagation()}>
          {onCv ? (
            <button type="button" className={dd.secondaryButton} onClick={onCv}>
              <DocIcon /> CV
            </button>
          ) : (
            <span className={s.noCv}>No CV</span>
          )}
          <button type="button" className={dd.secondaryButton} onClick={onReachOut}>
            <EnvelopeIcon size={14} /> Reach out
          </button>
        </div>
      </div>
    </article>
  );
}

function DocIcon() {
  return (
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
}
