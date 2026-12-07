import type { OutsideNetworkViewers } from '@/services/members/member-viewers.service';

import { OUTSIDE_NETWORK_LINE, lastVisitLine, outsideNetworkTitle } from './copy';

import s from '@/components/page/team-details/TeamViewers/TeamViewers.module.scss';

interface Props {
  outsideNetwork: OutsideNetworkViewers;
}

/**
 * One row for every signed-out visitor (LAB-3555), after the member rows. Styled as a viewer row with a neutral
 * avatar; it names nobody and opens nothing.
 */
export function OutsideNetworkRow({ outsideNetwork }: Props) {
  const lastVisit = lastVisitLine(outsideNetwork.lastViewedAt);

  return (
    <li className={s.rowItem}>
      <div className={s.row}>
        <span className={`${s.avatar} ${s.avatarNeutral}`} aria-hidden>
          <img src="/icons/profile.svg" alt="" width={20} height={20} />
        </span>
        <span className={s.rowText}>
          <span className={s.name}>{outsideNetworkTitle(outsideNetwork.count)}</span>
          <span className={s.roleLine}>{OUTSIDE_NETWORK_LINE}</span>
          {lastVisit && (
            /* Relative to "now", which the server and the browser read a moment apart. */
            <span className={s.viewedLine} suppressHydrationWarning>
              {lastVisit}
            </span>
          )}
        </span>
      </div>
    </li>
  );
}
