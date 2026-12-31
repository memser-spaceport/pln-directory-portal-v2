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
  /** The counts that have not arrived, not the failed ones. */
  loading?: Partial<Record<K, boolean>>;
}

/** A pill without params yet is disabled; All has no count. A hidden pill holds its place while its count loads. */
export function buildPills<K extends string>(input: Input<K>): QuickFilterPill<K | AllPill>[] {
  const { order, labels, activePill, pillParamsByKey, previews, hiddenKeys = [], loading = {} } = input;

  const isHidden = (key: K | AllPill) => key !== ALL_PILL && hiddenKeys.includes(key);
  const isLoading = (key: K | AllPill) => key !== ALL_PILL && !!(loading as Partial<Record<K, boolean>>)[key];

  return order
    .filter((key) => !isHidden(key) || isLoading(key))
    .map((key) => ({
      key,
      label: labels[key],
      count: key === ALL_PILL ? undefined : previews[key as K]?.total,
      isActive: key === activePill,
      isDisabled: key !== ALL_PILL && !pillParamsByKey[key],
      isCountLoading: isLoading(key),
      isHeld: isHidden(key),
    }));
}
