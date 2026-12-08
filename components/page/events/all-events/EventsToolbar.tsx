import clsx from 'clsx';
import type { ReactNode, Ref } from 'react';

import FilterCount from '@/components/ui/filter-count';

import { SlidersIcon, ViewIcon, type AllEventsView } from './icons';
import s from './AllEventsPage.module.scss';
import { WhenSwitch, type EventsWhen } from './WhenSwitch';

export const VIEW_LABEL: Record<AllEventsView, string> = { list: 'List', calendar: 'Calendar', map: 'Map' };

/**
 * The When switch in every view (LAB-3418; in Calendar too since LAB-3460, where its tab follows the month or week on
 * show) and Past's year beside it, the rail's door with the applied count, and the view switch. The page keeps it in view with the focus area pills (LAB-3550); under 1024px the
 * phone bar (MobileFilterWrapper) carries Filters and the view instead. The view switch only shows when more than one
 * view is available. Share (LAB-3540) comes after it, from 1024px.
 */
export function EventsToolbar({
  ref,
  count,
  when,
  pastCount,
  onWhenChange,
  yearPicker,
  filterCount,
  railOpen,
  onToggleRail,
  views,
  view,
  onViewChange,
  share,
}: {
  ref?: Ref<HTMLDivElement>;
  /** The live and upcoming events under the filters. */
  count: number;
  when: EventsWhen;
  /** The past events under the filters; null while they load, or when they failed to. */
  pastCount: number | null;
  onWhenChange: (when: EventsWhen) => void;
  /** Past's year, beside the switch; none in Calendar, whose month picker jumps years. */
  yearPicker?: ReactNode;
  filterCount: number;
  railOpen: boolean;
  onToggleRail: () => void;
  views: AllEventsView[];
  view: AllEventsView;
  onViewChange: (view: AllEventsView) => void;
  /** The Share menu for this view and its filters (LAB-3540): Copy link and Embed on a website. */
  share?: ReactNode;
}) {
  return (
    <div ref={ref} className={s.toolbar}>
      <div className={s.toolbarStart}>
        <WhenSwitch when={when} counts={{ upcoming: count, past: pastCount }} onChange={onWhenChange} />
        {yearPicker}
      </div>
      <div className={s.toolbarActions}>
        <div className={s.toolbarEnd}>
          <button
            type="button"
            className={clsx(s.filtersBtn, railOpen && s.filtersBtnOpen)}
            aria-pressed={railOpen}
            aria-controls="events-filters"
            onClick={onToggleRail}
          >
            <SlidersIcon />
            Filters
            {filterCount > 0 && <FilterCount count={filterCount} />}
          </button>
          {views.length > 1 && (
            <div className={s.viewSwitch} role="tablist" aria-label="View">
              {views.map((v) => (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  aria-selected={view === v}
                  className={clsx(s.viewBtn, view === v && s.viewBtnActive)}
                  onClick={() => onViewChange(v)}
                >
                  <ViewIcon view={v} />
                  {VIEW_LABEL[v]}
                </button>
              ))}
            </div>
          )}
        </div>
        {/* After the view switch, as in Polina's design: it shares what the view and filters show. */}
        {share}
      </div>
    </div>
  );
}
