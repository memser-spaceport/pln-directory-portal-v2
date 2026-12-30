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
      {pills.map((pill) =>
        pill.isHeld ? (
          <span key={pill.key} aria-hidden="true" className={clsx(s.pill, s.held)}>
            {pill.label}
            <span className={clsx(s.count, s.countLoading)} />
          </span>
        ) : (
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
            {pill.isCountLoading && <span className={clsx(s.count, s.countLoading)} />}
          </button>
        ),
      )}
    </div>
  );
}
