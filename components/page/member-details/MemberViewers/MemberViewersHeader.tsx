import Link from 'next/link';

import { PAGE_ROUTES } from '@/utils/constants';

import s from '@/components/page/team-details/TeamViewers/TeamViewers.module.scss';

interface Props {
  memberUid: string;
  /** "Back to {backLabel}": "your profile" for the member, the member's name for anyone else. */
  backLabel: string;
  title: string;
  /** The line under the title. */
  subtitle: string;
}

/** The back link, the title and the line under it: the same in every state of the page (the F1 header). */
export function MemberViewersHeader({ memberUid, backLabel, title, subtitle }: Props) {
  return (
    <header className={s.header}>
      <Link href={`${PAGE_ROUTES.MEMBERS}/${memberUid}`} className={s.backLink}>
        <img src="/icons/team-viewers/arrow-left.svg" alt="" width={14} height={14} aria-hidden />
        <span>Back to {backLabel}</span>
      </Link>
      <div className={s.titleBlock}>
        <h1 className={s.title}>{title}</h1>
        <p className={s.subtitle}>{subtitle}</p>
      </div>
    </header>
  );
}
