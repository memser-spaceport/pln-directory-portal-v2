import Link from 'next/link';
import Skeleton from 'react-loading-skeleton';

import { ArrowUpRightIcon } from '@/components/icons';

import { SummaryStat } from '../../../../types';
import { STAT_PLACEHOLDERS } from '../../../../constants';

import s from './SummaryStats.module.scss';

interface Props {
  stats: SummaryStat[] | undefined;
  isLoading: boolean;
}

/** The row keeps one height while loading, loaded with zeros left out, and on error, so the list never jumps. */
export function SummaryStats(props: Props) {
  const { stats, isLoading } = props;

  if (isLoading) {
    return (
      <div className={s.row} aria-hidden="true">
        <div className={s.stats}>
          {STAT_PLACEHOLDERS.map((index) => (
            <div key={index} className={s.stat}>
              <Skeleton width={40} height={24} containerClassName={s.figureSkeleton} />
              <Skeleton width={72} height={12} containerClassName={s.labelSkeleton} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={s.row}>
      {!!stats?.length && (
        <dl className={s.stats}>
          {stats.map((stat) => (
            <div key={stat.key} className={s.stat}>
              {stat.href ? (
                <Link href={stat.href} className={s.statLink} aria-label={`${stat.value} ${stat.label}`}>
                  <dt className={s.statLabel}>
                    <span>{stat.label}</span>
                    <ArrowUpRightIcon className={s.openIcon} width={12} height={12} aria-hidden="true" />
                  </dt>
                  <dd className={s.figure}>{stat.value}</dd>
                </Link>
              ) : (
                <>
                  <dt className={s.statLabel}>{stat.label}</dt>
                  <dd className={s.figure}>{stat.value}</dd>
                </>
              )}
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
