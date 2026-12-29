import type { ReactNode, Ref } from 'react';

import { PillSwitch } from '@/components/ui/PillSwitch';

import { ViewIcon, type AllEventsView } from './icons';
import s from './AllEventsPage.module.scss';
import { WhenSwitch, type EventsWhen } from './WhenSwitch';

export const VIEW_LABEL: Record<AllEventsView, string> = { list: 'List', calendar: 'Schedule', map: 'Map' };

/** The toolbar's row, which the sticky head slides under the site header below 1024px (LAB-3576). */
export const EVENTS_TOOLBAR_ATTR = 'data-events-toolbar';

/**
 * The When tabs in every view (LAB-3418; in Calendar too since LAB-3460, where their tab follows the month or week on
 * show) and Past's year beside them; from 1024px the view switch and "Submit an event" (LAB-3576). "More filters" is in
 * the filter row under it and Share by the page's title (LAB-3750). The page keeps it in view with the filter row, or
 * the pill rows; under 1024px the Filters bar (MobileFilterWrapper) carries Filters, the view and Submit instead.
 * The view switch only shows when more than one view is available.
 */
export function EventsToolbar({
  ref,
  count,
  when,
  pastCount,
  onWhenChange,
  yearPicker,
  views,
  view,
  onViewChange,
  share,
  submit,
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
  views: AllEventsView[];
  view: AllEventsView;
  onViewChange: (view: AllEventsView) => void;
  /** The Share menu, below 1024px only: from there it is by the title (LAB-3750). */
  share?: ReactNode;
  /** "Submit an event", last, for a signed-in member. */
  submit?: ReactNode;
}) {
  return (
    <div ref={ref} className={s.toolbar} {...{ [EVENTS_TOOLBAR_ATTR]: '' }}>
      <div className={s.toolbarStart}>
        <WhenSwitch when={when} counts={{ upcoming: count, past: pastCount }} onChange={onWhenChange} />
        {yearPicker}
      </div>
      <div className={s.toolbarActions}>
        <div className={s.toolbarEnd}>
          {views.length > 1 && (
            <PillSwitch
              kind="tabs"
              label="View"
              options={views.map((v) => ({
                value: v,
                label: (
                  <>
                    <ViewIcon view={v} />
                    {VIEW_LABEL[v]}
                  </>
                ),
              }))}
              value={view}
              onChange={onViewChange}
              className={s.viewSwitch}
              optionClassName={s.viewBtn}
              activeOptionClassName={s.viewBtnActive}
              pillClassName={s.viewPill}
            />
          )}
        </div>
        {share && <div className={s.toolbarShare}>{share}</div>}
        {submit}
      </div>
    </div>
  );
}
