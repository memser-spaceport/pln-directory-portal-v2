import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

import s from './loading.module.scss';

const CARDS = Array.from({ length: 8 });

/** The Event contributors page's shape in grey while the list loads (LAB-3646): title, lede, the switch, the cards. */
export default function Loading() {
  return (
    <div className={s.root} aria-busy="true" aria-label="Loading contributors">
      <Skeleton height={40} width={320} />
      <Skeleton count={2} height={20} className={s.lede} />
      <Skeleton height={32} width={180} className={s.tabs} />
      <div className={s.grid}>
        {CARDS.map((_, index) => (
          <Skeleton key={index} height={214} borderRadius={12} />
        ))}
      </div>
    </div>
  );
}
