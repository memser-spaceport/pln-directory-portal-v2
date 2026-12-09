import 'react-loading-skeleton/dist/skeleton.css';
import Skeleton from 'react-loading-skeleton';

import { CollectionSummaryData } from '../../types';
import { STAT_ORDER } from '../../constants';

import s from './CollectionSummary.module.scss';

interface Props {
  summary: CollectionSummaryData;
}

/** A chosen pill's header in place of the cards: what the collection is, then its totals as figures. */
export function CollectionSummary(props: Props) {
  const { summary } = props;

  return (
    <section className={s.summary} aria-label={`About ${summary.title}`}>
      <div className={s.heading}>
        <h2 className={s.title}>{summary.title}</h2>
        <p className={s.description}>{summary.description}</p>
      </div>
      {summary.isLoading && (
        <div className={s.stats} aria-hidden="true">
          {STAT_ORDER.map((key) => (
            <div key={key} className={s.stat}>
              <Skeleton width={40} height={28} />
              <Skeleton width={72} height={16} />
            </div>
          ))}
        </div>
      )}
      {!!summary.stats?.length && (
        <dl className={s.stats}>
          {summary.stats.map((stat) => (
            <div key={stat.key} className={s.stat}>
              <dt className={s.statLabel}>{stat.label}</dt>
              <dd className={s.figure}>{stat.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
