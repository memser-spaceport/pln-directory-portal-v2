import { PillSwitch } from '@/components/ui/PillSwitch';

import s from './AllEventsPage.module.scss';

export type EventsWhen = 'upcoming' | 'past';

const WHEN_LABEL: Record<EventsWhen, string> = { upcoming: 'Live & upcoming', past: 'Past' };
const WHENS: EventsWhen[] = ['upcoming', 'past'];

/** LAB-3649: the underline slides to the tab pressed in 200ms, ease-in-out (it moves within the row it already is). */
const UNDERLINE_SLIDE = { duration: 0.2, ease: 'easeInOut' } as const;

/**
 * "Live & upcoming | Past" (LAB-3418, the prototype's When switch): the design system's line tabs (LAB-3576, the
 * prototype's redo of 2026-12-07), each with its count in a badge. They pick which events show, so they no longer
 * wear the view switch's enclosed look, which picks how they show. Past's count comes after the page has loaded, so its tab holds the badge's room while there is none, also
 * when it fails to load: the switch keeps its width.
 *
 * The active tab's 2px underline is one line that slides from tab to tab (LAB-3649): PillSwitch's pill, drawn as the
 * line, so it has its own `layoutId` per switch and jumps under reduced motion.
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
    <PillSwitch
      kind="tabs"
      label="When"
      options={WHENS.map((value) => {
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
      value={when}
      onChange={onChange}
      className={s.whenSwitch}
      optionClassName={s.scopeBtn}
      activeOptionClassName={s.scopeBtnActive}
      pillClassName={s.scopeLine}
      transition={UNDERLINE_SLIDE}
    />
  );
}
