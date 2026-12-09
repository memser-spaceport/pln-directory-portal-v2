import { MembersStats, SummaryStat } from '../types';
import { STAT_LABELS, STAT_ORDER } from '../constants';

/** A zero says nothing about a collection, so it is left out. */
export function getVisibleStats(stats: MembersStats): SummaryStat[] {
  return STAT_ORDER.filter((key) => stats[key] > 0).map((key) => ({
    key,
    value: stats[key],
    label: stats[key] === 1 ? STAT_LABELS[key].one : STAT_LABELS[key].other,
  }));
}
