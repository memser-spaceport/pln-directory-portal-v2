import { SortDropdown } from '@/components/common/filters/SortDropdown';
import { YEAR_ALL, YEAR_RECENT } from '@/services/events/all-events.filters';

import s from './AllEventsPage.module.scss';

const LABELS: Record<string, string> = { [YEAR_RECENT]: 'Most recent', [YEAR_ALL]: 'All years' };

/**
 * Past's year (LAB-3418, the prototype's year pill beside the When switch): "Most recent", the default (LAB-3540
 * section 8), "All years", then each year with a past event, newest first. Only when there is a year to choose. A year
 * in the address that has no past event is listed too, so the control never reads another choice over an empty list.
 */
export function YearPicker({
  years,
  year,
  onChange,
}: {
  /** Every year with a past event, whatever the filters, newest first. */
  years: string[];
  /** `recent`, `all` or a year. */
  year: string;
  onChange: (year: string) => void;
}) {
  const picked = year in LABELS ? null : year;
  const listed = picked && !years.includes(picked) ? [...years, picked].sort().reverse() : years;
  if (listed.length < 2) return null;
  return (
    <SortDropdown
      options={[
        { value: YEAR_RECENT, label: LABELS[YEAR_RECENT] },
        { value: YEAR_ALL, label: LABELS[YEAR_ALL] },
        ...listed.map((y) => ({ value: y, label: y })),
      ]}
      currentSort={year}
      onSortChange={onChange}
      className={s.yearPicker}
      // Lined up with the year's left edge, so it doesn't open over the When switch.
      align="start"
      ariaLabel={`Year: ${LABELS[year] ?? year}`}
    />
  );
}
