import Link from 'next/link';

import { PAGE_ROUTES } from '@/utils/constants';

import s from './TeamViewers.module.scss';

interface Props {
  teamUid: string;
  teamName: string;
  /** The line under the title. */
  subtitle: string;
}

/** "Back to {Team}", the title and the line under it: the same in every state of the page. */
export function TeamViewersHeader({ teamUid, teamName, subtitle }: Props) {
  return (
    <header className={s.header}>
      <Link href={`${PAGE_ROUTES.TEAMS}/${teamUid}`} className={s.backLink}>
        <img src="/icons/team-viewers/arrow-left.svg" alt="" width={14} height={14} aria-hidden />
        <span>Back to {teamName}</span>
      </Link>
      <div className={s.titleBlock}>
        <h1 className={s.title}>Who viewed {teamName}</h1>
        <p className={s.subtitle}>{subtitle}</p>
      </div>
    </header>
  );
}
