import { PillParams, QuickFilterPill } from '../types';
import { ALL_PILL } from '../constants';

type AllPill = typeof ALL_PILL;

interface Input<K extends string> {
  order: (K | AllPill)[];
  labels: Record<K | AllPill, string>;
  activePill: K | AllPill | null;
  pillParamsByKey: Partial<Record<K, PillParams>>;
  previews: Partial<Record<K, { total: number }>>;
  hiddenKeys?: K[];
}

/** A pill without params yet is disabled; All has no count. */
export function buildPills<K extends string>(input: Input<K>): QuickFilterPill<K | AllPill>[] {
  const { order, labels, activePill, pillParamsByKey, previews, hiddenKeys = [] } = input;

  return order
    .filter((key) => key === ALL_PILL || !hiddenKeys.includes(key))
    .map((key) => ({
      key,
      label: labels[key],
      count: key === ALL_PILL ? undefined : previews[key as K]?.total,
      isActive: key === activePill,
      isDisabled: key !== ALL_PILL && !pillParamsByKey[key],
    }));
}
