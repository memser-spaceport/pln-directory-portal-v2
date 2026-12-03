import clsx from 'clsx';
import type { ReactNode, Ref } from 'react';

import { Tabs } from '@/components/common/Tabs';
import FilterCount from '@/components/ui/filter-count';

import { EmbedIcon, SlidersIcon, ViewIcon, type AllEventsView } from './icons';
import s from './AllEventsPage.module.scss';
import { WhenSwitch, type EventsWhen } from './WhenSwitch';

export const VIEW_LABEL: Record<AllEventsView, string> = { list: 'List', calendar: 'Calendar', map: 'Map' };

/**
 * The When switch in every view (LAB-3418; in Calendar too since LAB-3460, where its tab follows the month or week on
 * show) and Past's year beside it, the rail's door with the applied count, and the view switch. Sticky under the site header on desktop; under 1024px the
 * phone bar (MobileFilterWrapper) carries Filters and the view instead. The view switch only shows when more than one
 * view is available. Embed (LAB-3352) shows at every width, when `onShare` is given.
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
  onShare,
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
  /** Opens the Embed dialog for this view and its filters (LAB-3365); absent in the embed itself. */
  onShare?: () => void;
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
            <Tabs
              variant="segmented"
              ariaLabel="View"
              activateOnFocus={false}
              classes={{ root: s.viewSwitch }}
              value={view}
              onValueChange={(v) => onViewChange(v as AllEventsView)}
              tabs={views.map((v) => ({
                value: v,
                label: (
                  <>
                    <ViewIcon view={v} />
                    {VIEW_LABEL[v]}
                  </>
                ),
              }))}
            />
          )}
        </div>
        {/* After the view switch, as in Polina's design: it embeds what the view and filters show. */}
        {onShare && (
          <button type="button" className={clsx(s.filtersBtn, s.shareBtn)} onClick={onShare}>
            <EmbedIcon />
            Embed
          </button>
        )}
      </div>
    </div>
  );
}
