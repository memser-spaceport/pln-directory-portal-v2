import Link from 'next/link';

import type { TeamMissingField } from '@/services/teams/team-viewers.service';
import { PAGE_ROUTES } from '@/utils/constants';
import { EDIT_PROFILE_PARAM } from '@/components/page/team-details/TeamDetails/utils/openEditFromLink';

import { MISSING_FIELD_LABELS } from './copy';

import s from './TeamViewers.module.scss';

interface Props {
  teamUid: string;
  teamName: string;
  /** Never empty: with nothing missing the page shows no card. */
  missing: TeamMissingField[];
  onUpdateClick: () => void;
}

/** "Missing from your team profile": the team's empty fields and the way into the edit form. */
export function MissingFieldsCard({ teamUid, teamName, missing, onUpdateClick }: Props) {
  return (
    <section className={s.missingCard} aria-labelledby="team-viewers-missing-title">
      <div className={s.missingHeading}>
        <h2 id="team-viewers-missing-title" className={s.missingTitle}>
          Missing from your team profile
        </h2>
        <p className={s.missingText}>This is what viewers saw as empty on {teamName}’s page.</p>
      </div>
      <ul className={s.missingList}>
        {missing.map((field) => (
          <li key={field} className={s.missingItem}>
            <img src="/icons/team-viewers/missing.svg" alt="" width={20} height={20} />
            {MISSING_FIELD_LABELS[field]}
          </li>
        ))}
      </ul>
      <Link
        href={`${PAGE_ROUTES.TEAMS}/${teamUid}?edit=${EDIT_PROFILE_PARAM}`}
        className={s.primaryButton}
        onClick={onUpdateClick}
      >
        Keep your team profile up to date
      </Link>
    </section>
  );
}
