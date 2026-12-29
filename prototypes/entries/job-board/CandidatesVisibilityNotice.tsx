'use client';

/**
 * **Candidates visibility notice** (LAB-3748, parent LAB-3747; 2026-12-21 standup, Anuj: "as they're starting to
 * fill or create the profile … there is actually a candidates page where their details are visible to
 * founders … the more information there is, the more their chances to stand out", and "even a screenshot of
 * something like this").
 *
 * Where: first card of a Job Aspirant's "Review your profile" step, above the header card, so it is read
 * before the CV and the sections it is about. Desktop and mobile are the same card; on a phone the preview
 * row stacks its CV pill under the text.
 *
 * What: who sees the profile (founders and hiring leads of network teams), where (Candidates), and a live
 * preview of their own row built from the draft, so "how founders see you" is shown, not described. The
 * last line names the one thing that adds the most: a CV (it feeds the row's AI summary, LAB-3740), else
 * skills, else nothing.
 *
 * No opt-out link: production has no "hide me from Candidates" control, and being seen is what the aspirant
 * signed up for. If one is added, it goes on this card's last line ("Hide my profile from Candidates").
 */

import clsx from 'clsx';

import { Tag } from '@/components/ui/Tag';
import { getDefaultAvatar } from '@/hooks/useDefaultAvatar';

import s from './CandidatesVisibilityNotice.module.scss';

export function CandidatesVisibilityNotice({
  name,
  role,
  location,
  skills,
  hasCv,
}: {
  name: string;
  role: string;
  location: string;
  skills: string[];
  hasCv: boolean;
}) {
  const roleLine = [role, location].filter(Boolean).join(' · ');
  const tip = hasCv
    ? 'Founders see an AI summary of your CV on your row.'
    : skills.length
      ? 'Add your CV below: founders see an AI summary of it on your row, which gives them the most to go on.'
      : 'Add your CV and skills below: founders filter by skills and read an AI summary of your CV.';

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
            Founders and hiring leads of PL network teams browse job seekers on the Candidates page and reach out
            directly. This is how you show up there:
          </p>
        </div>
      </div>

      {/* The preview: the Candidates row, small, from this draft. Inert: it is a picture of the row. */}
      <div className={s.preview} aria-label="Preview of your row on Candidates">
        <img className={s.photo} src={getDefaultAvatar(undefined)} alt="" width={40} height={40} />
        <div className={s.previewMain}>
          <span className={s.name}>{name}</span>
          {roleLine && <span className={s.role}>{roleLine}</span>}
          {hasCv ? (
            <span className={s.brief}>
              AI summary of your CV
            </span>
          ) : (
            <span className={clsx(s.brief, s.briefEmpty)}>No CV yet, so no summary</span>
          )}
          {skills.length > 0 && (
            <span className={s.skills}>
              {skills.slice(0, 3).map((sk) => (
                <Tag key={sk} value={sk} variant="secondary" />
              ))}
              {skills.length > 3 && <span className={s.more}>+{skills.length - 3}</span>}
            </span>
          )}
        </div>
        <span className={clsx(s.cvPill, !hasCv && s.cvPillOff)}>{hasCv ? 'CV' : 'No CV'}</span>
      </div>

      <p className={s.tip}>{tip}</p>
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
