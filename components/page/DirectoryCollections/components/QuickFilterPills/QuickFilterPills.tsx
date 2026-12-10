import { clsx } from 'clsx';

import { QuickFilterPill } from '../../types';

import s from './QuickFilterPills.module.scss';

interface Props<K extends string> {
  pills: QuickFilterPill<K>[];
  onChoose: (key: K) => void;
}

export function QuickFilterPills<K extends string>(props: Props<K>) {
  const { pills, onChoose } = props;

  return (
    <div className={s.row} role="group" aria-label="Quick filters">
      {pills.map((pill) => (
        <button
          key={pill.key}
          type="button"
          aria-pressed={pill.isActive}
          disabled={pill.isDisabled}
          className={clsx(s.pill, pill.isActive && s.active)}
          onClick={() => onChoose(pill.key)}
        >
          {pill.label}
          {pill.count !== undefined && <span className={s.count}>{pill.count}</span>}
        </button>
      ))}
    </div>
  );
}
