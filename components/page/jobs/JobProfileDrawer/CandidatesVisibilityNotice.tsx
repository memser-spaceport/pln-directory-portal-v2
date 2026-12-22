'use client';

import clsx from 'clsx';

import { Tag } from '@/components/ui/Tag';
import type { IMember } from '@/types/members.types';

import { candidateRowPreview, candidatesVisibilityTip } from './candidatesVisibility';
import s from './CandidatesVisibilityNotice.module.scss';

/**
 * Tells a Job Aspirant that founders can find them on `/jobs/candidates`, with a preview of their row (LAB-3747).
 * Promoted from `prototypes/entries/job-board/CandidatesVisibilityNotice.tsx`.
 *
 * The host shows it only to people the page lists (`isListedOnCandidates`). It has no AI summary line until LAB-3740
 * ships, and no opt-out link: there is no such control.
 */
export function CandidatesVisibilityNotice({
  member,
  hasCv,
}: {
  member: IMember;
  /** `undefined` while the stored CV is not known: the preview then claims neither. */
  hasCv: boolean | undefined;
}) {
  const { name, imageUrl, role, location, skills } = candidateRowPreview(member);
  const roleLine = [role, location].filter(Boolean).join(' · ');
  const tip = candidatesVisibilityTip({ hasCv, hasSkills: skills.length > 0 });

  return (
    <section className={s.card} aria-labelledby="candidates-visibility-title">
      <div className={s.head}>
        <span className={s.icon} aria-hidden>
          <EyeIcon />
        </span>
        <div className={s.headText}>
          <h3 id="candidates-visibility-title" className={s.title}>
            Founders can find you on Candidates
          </h3>
          <p className={s.text}>
            Eligible founders and hiring leads of PL network teams browse job seekers on the Candidates page and reach
            out directly. This is how you show up there:
          </p>
        </div>
      </div>

      {/* A picture of the row, so nothing in it can be pressed. */}
      <div className={s.preview} role="group" aria-label="Preview of your row on Candidates">
        {imageUrl ? (
          <img className={s.photo} src={imageUrl} alt="" width={40} height={40} />
        ) : (
          <span className={clsx(s.photo, s.photoFallback)} aria-hidden>
            {name.trim().charAt(0).toUpperCase()}
          </span>
        )}
        <div className={s.previewMain}>
          <span className={s.name}>{name}</span>
          {roleLine && <span className={s.role}>{roleLine}</span>}
          {skills.length > 0 && (
            <span className={s.skills}>
              {skills.slice(0, 3).map((skill) => (
                <Tag key={skill} value={skill} variant="secondary" />
              ))}
              {skills.length > 3 && <span className={s.more}>+{skills.length - 3}</span>}
            </span>
          )}
        </div>
        {hasCv !== undefined && <span className={clsx(s.cvPill, !hasCv && s.cvPillOff)}>{hasCv ? 'CV' : 'No CV'}</span>}
      </div>

      {tip && <p className={s.tip}>{tip}</p>}
    </section>
  );
}

function EyeIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}
