import Link from 'next/link';

import type { MemberMissingField } from '@/services/members/member-viewers.service';
import { PAGE_ROUTES } from '@/utils/constants';

import { MEMBER_MISSING_FIELD_LABELS } from './copy';

import s from '@/components/page/team-details/TeamViewers/TeamViewers.module.scss';

interface Props {
  memberUid: string;
  /** Never empty: with nothing missing the page shows no card. */
  missing: MemberMissingField[];
  onUpdateClick: () => void;
}

/**
 * "Missing from your profile": the member's empty fields and the way back to the profile, where each section has its
 * own edit. The F1 card with the member's fields (LAB-3547; no design of its own).
 */
export function MemberMissingFieldsCard({ memberUid, missing, onUpdateClick }: Props) {
  return (
    <section className={s.missingCard} aria-labelledby="member-viewers-missing-title">
      <div className={s.missingHeading}>
        <h2 id="member-viewers-missing-title" className={s.missingTitle}>
          Missing from your profile
        </h2>
        <p className={s.missingText}>This is what viewers saw as empty on your profile.</p>
      </div>
      <ul className={s.missingList}>
        {missing.map((field) => (
          <li key={field} className={s.missingItem}>
            <img src="/icons/team-viewers/missing.svg" alt="" width={20} height={20} />
            {MEMBER_MISSING_FIELD_LABELS[field]}
          </li>
        ))}
      </ul>
      <Link href={`${PAGE_ROUTES.MEMBERS}/${memberUid}`} className={s.primaryButton} onClick={onUpdateClick}>
        Keep your profile up to date
      </Link>
    </section>
  );
}
