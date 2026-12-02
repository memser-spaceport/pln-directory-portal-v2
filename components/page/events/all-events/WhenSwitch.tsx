import clsx from 'clsx';

import { Tabs } from '@/components/common/Tabs';

import s from './AllEventsPage.module.scss';

export type EventsWhen = 'upcoming' | 'past';

const WHEN_LABEL: Record<EventsWhen, string> = { upcoming: 'Live & upcoming', past: 'Past' };

/**
 * "Live & upcoming | Past" (LAB-3418, the prototype's When switch): the view switch's own tabs, each with its count in
 * a badge. Past's count comes after the page has loaded, so its tab holds the badge's room while there is none, also
 * when it fails to load: the switch keeps its width.
 */
export function WhenSwitch({
  when,
  counts,
  onChange,
}: {
  when: EventsWhen;
  /** Null: the count is loading or failed to, so the tab shows no badge. */
  counts: Record<EventsWhen, number | null>;
  onChange: (when: EventsWhen) => void;
}) {
  return (
    <Tabs
      variant="segmented"
      ariaLabel="When"
      activateOnFocus={false}
      classes={{ root: clsx(s.viewSwitch, s.whenSwitch) }}
      value={when}
      onValueChange={(v) => onChange(v as EventsWhen)}
      onReselect={(v) => onChange(v as EventsWhen)}
      tabs={(['upcoming', 'past'] as EventsWhen[]).map((value) => {
        const count = counts[value];
        return {
          value,
          label: (
            <>
              {/* The space is for the tab's name: "Past 12". */}
              {WHEN_LABEL[value]}{' '}
              {count === null ? (
                <span className={s.scopeSlot} aria-hidden />
              ) : (
                <span className={s.scopeCount}>{count}</span>
              )}
            </>
          ),
        };
      })}
    />
  );
}
