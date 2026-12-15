'use client';

import Link from 'next/link';
import clsx from 'clsx';

// The job board's compact strip (standup 2026-12-14), so the two doors into the
// candidate pool look like one object.
import strip from '../job-board/SignInBanner.module.scss';
import { CANDIDATE_POOL } from '../job-board/candidatePool';
import s from './TeamsPrototype.module.scss';

/**
 * A door into the job board's Candidates tab from the Teams listing (standup
 * 2026-12-14: candidates "must not be only a small sub-tab"). Teams is where a
 * founder already is when they think about their own team, so it is one of the
 * places hiring comes to mind. One line and one link; it says who the people
 * are so nobody mistakes them for network members.
 */
export function HiringCandidatesCard() {
  const count = CANDIDATE_POOL.length;
  return (
    <section className={clsx(strip.card, strip.strip, s.hiringCard)}>
      <div className={strip.stripText}>
        <p className={strip.stripTitle}>Hiring? {count} people outside the network are looking for work.</p>
        <p className={strip.stripSub}>They chose to be seen by PL network teams. Browse their profiles and CVs.</p>
      </div>
      <div className={strip.stripActions}>
        <Link
          href="/prototypes/job-board?view=candidates&viewer=team-lead"
          prefetch={false}
          className={s.hiringLink}
        >
          Browse candidates
        </Link>
      </div>
    </section>
  );
}
