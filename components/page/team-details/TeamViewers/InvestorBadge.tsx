import s from './TeamViewers.module.scss';

/** The Investor tag on a viewer row (Figma "Badge / Investor", 13349:2100). */
export function InvestorBadge() {
  return (
    <span className={s.investorBadge}>
      <span className={s.investorBadgeDisc} aria-hidden>
        <img src="/icons/team-viewers/trending-up.svg" alt="" width={10} height={10} />
      </span>
      Investor
    </span>
  );
}
