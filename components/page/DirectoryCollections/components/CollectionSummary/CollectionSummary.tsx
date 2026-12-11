import 'react-loading-skeleton/dist/skeleton.css';
import Skeleton from 'react-loading-skeleton';

import { CollectionSummaryData } from '../../types';
import { SummaryStats } from './components/SummaryStats';

import s from './CollectionSummary.module.scss';

interface Props {
  summary: CollectionSummaryData;
}

export function CollectionSummary(props: Props) {
  const { summary } = props;

  const { heading } = summary;

  return (
    <section
      className={s.summary}
      aria-label={heading ? `About ${heading.title}` : 'Loading collection'}
      aria-busy={summary.isLoading}
    >
      <div className={s.heading}>
        <h2 className={s.title}>{heading ? heading.title : <Skeleton width={120} />}</h2>
        <p className={s.description}>{heading ? heading.description : <Skeleton width={240} />}</p>
      </div>
      <SummaryStats stats={summary.stats} isLoading={summary.isLoading} />
    </section>
  );
}
