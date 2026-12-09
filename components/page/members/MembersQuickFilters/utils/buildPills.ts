import { PillKey, PillParamsByKey, PreviewsByKey, QuickFilterKey, QuickFilterPill } from '../types';
import { ALL_PILL, PILL_LABELS, PILL_ORDER } from '../constants';

interface Input {
  activePill: QuickFilterKey | null;
  pillParamsByKey: PillParamsByKey;
  previews: PreviewsByKey;
  hiddenKeys: PillKey[];
}

/** A role pill is disabled while its roles load; All has no count. */
export function buildPills(input: Input): QuickFilterPill[] {
  const { activePill, pillParamsByKey, previews, hiddenKeys } = input;

  return PILL_ORDER.filter((key) => key === ALL_PILL || !hiddenKeys.includes(key)).map((key) => ({
    key,
    label: PILL_LABELS[key],
    count: key === ALL_PILL ? undefined : previews[key]?.total,
    isActive: key === activePill,
    isDisabled: key !== ALL_PILL && !pillParamsByKey[key],
  }));
}
