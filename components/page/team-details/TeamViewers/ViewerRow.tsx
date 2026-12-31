import Link from 'next/link';

import { SmallPhoto } from '@/components/ui/SmallPhoto/SmallPhoto';
import type { TeamViewer } from '@/services/teams/team-viewers.service';
import { PAGE_ROUTES } from '@/utils/constants';

import { InvestorBadge } from './InvestorBadge';
import { avatarTint, initials, roleAndTeam, viewedLine } from './copy';

import s from './TeamViewers.module.scss';

interface Props {
  viewer: TeamViewer;
  onClick: () => void;
}

/** One member who viewed the team page. The whole row opens their profile. */
export function ViewerRow({ viewer, onClick }: Props) {
  const subline = roleAndTeam(viewer.roleTitle, viewer.teamName);

  return (
    <li className={s.rowItem}>
      <Link href={`${PAGE_ROUTES.MEMBERS}/${viewer.memberUid}`} className={s.row} onClick={onClick}>
        {viewer.imageUrl ? (
          <SmallPhoto
            size={40}
            loading="lazy"
            className={s.avatar}
            src={viewer.imageUrl}
            alt=""
            width={40}
            height={40}
          />
        ) : (
          <span className={s.avatar} style={{ backgroundColor: avatarTint(viewer.memberUid) }} aria-hidden>
            {initials(viewer.name)}
          </span>
        )}
        <span className={s.rowText}>
          <span className={s.nameRow}>
            <span className={s.name}>{viewer.name}</span>
            {viewer.isInvestor && <InvestorBadge />}
          </span>
          {subline && <span className={s.roleLine}>{subline}</span>}
          {/* Relative to "now", which the server and the browser read a moment apart. */}
          <span className={s.viewedLine} suppressHydrationWarning>
            {viewedLine(viewer.views, viewer.lastViewedAt)}
          </span>
        </span>
        <img className={s.chevron} src="/icons/team-viewers/chevron-right.svg" alt="" width={16} height={16} />
      </Link>
    </li>
  );
}
