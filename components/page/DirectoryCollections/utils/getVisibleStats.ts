import { StatLabel, SummaryStat } from '../types';

interface Input<K extends string> {
  stats: Record<K, number>;
  order: K[];
  labels: Record<K, StatLabel>;
}

/** A zero says nothing about a collection, so it is left out. */
export function getVisibleStats<K extends string>(input: Input<K>): SummaryStat[] {
  const { stats, order, labels } = input;

  return order
    .filter((key) => stats[key] > 0)
    .map((key) => ({
      key,
      value: stats[key],
      label: stats[key] === 1 ? labels[key].one : labels[key].other,
    }));
}
